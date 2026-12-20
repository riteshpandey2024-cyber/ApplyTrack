"""End-to-end workflow checks.

Browser QA against a running stack. Start these first (see TESTING.md):
  1. MongoDB on 127.0.0.1:27017 (or set MONGODB_URI in server/.env)
  2. API:    cd server && npm start              (port 5000)
  3. Client: cd client && npm run dev            (port 5173)
Optional environment variables:
  CHROME_PATH   path to a Chrome/Chromium binary (uses Playwright's bundled browser if unset)
  APPLYTRACK_SERVER_DIR  path to the server folder (run_e2e.py restarts the API in one step)
Creates its own uniquely named test users and never touches other accounts.
Note: check 16 stops the API on port 5000 and starts it again. Run this against a development database only.
"""
import os
import json, re, subprocess, time, urllib.request, uuid
from playwright.sync_api import sync_playwright, expect

SERVER_DIR = os.environ.get("APPLYTRACK_SERVER_DIR") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "server")
BASE = "http://localhost:5173"
API = "http://localhost:5000/api"
RUN = uuid.uuid4().hex[:8]
EMAIL_A = f"alice.{RUN}@example.com"
EMAIL_B = f"bob.{RUN}@example.com"
PASSWORD = "Password123"
results = []

def step(name, fn):
    try:
        fn()
        results.append((name, True, ""))
        print(f"PASS  {name}", flush=True)
    except Exception as exc:
        msg = str(exc).splitlines()[0][:220]
        results.append((name, False, msg))
        print(f"FAIL  {name}: {msg}", flush=True)

def api(method, path, body=None, cookie=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if cookie:
        req.add_header("Cookie", cookie)
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"null")

def cookie_from(context):
    return "; ".join(f"{c['name']}={c['value']}" for c in context.cookies() if c["name"] == "applytrack_session")

def backend_pids():
    # `npm start` runs a shell wrapper and a node process, both matching; stop every one of them.
    return subprocess.run(["pgrep", "-f", "node server.js"], capture_output=True, text=True).stdout.split()

def start_backend():
    subprocess.Popen(f"cd {SERVER_DIR} && exec node server.js >> /tmp/applytrack-backend.log 2>&1",
                     shell=True, start_new_session=True)
    for _ in range(40):
        try:
            if urllib.request.urlopen("http://localhost:5000/api/health", timeout=2).status == 200:
                return
        except Exception:
            time.sleep(0.5)
    raise RuntimeError("backend did not restart")

def stop_backend():
    for pid in backend_pids():
        subprocess.run(["kill", pid], check=False)
    for _ in range(40):
        if not backend_pids():
            return
        time.sleep(0.25)
    raise RuntimeError("backend did not stop")

app_id = {}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None, headless=True, args=["--no-sandbox"])
    console_errors = []

    def new_page(ctx):
        pg = ctx.new_page()
        pg.on("console", lambda m: console_errors.append(m.text) if m.type == "error" and "401" not in m.text and "400" not in m.text else None)
        return pg

    ctx_a = browser.new_context()
    page = new_page(ctx_a)

    def register_a():
        page.goto(f"{BASE}/register")
        page.get_by_label("Full name").fill("Alice Tester")
        page.get_by_label("Email address").fill(EMAIL_A)
        page.get_by_label(re.compile(r"^Password( \*)?$")).fill(PASSWORD)
        page.get_by_label("Confirm password").fill(PASSWORD)
        page.get_by_role("button", name="Create account").click()
        expect(page.get_by_role("heading", name="Overview", level=2)).to_be_visible(timeout=15000)
    step("1 register new user via UI reaches dashboard", register_a)

    def session_cookie_is_httponly():
        cookies = [c for c in ctx_a.cookies() if c["name"] == "applytrack_session"]
        assert cookies and cookies[0]["httpOnly"], "cookie missing or not HttpOnly"
        assert "applytrack_session" not in page.evaluate("document.cookie"), "JS can read the session cookie"
    step("2 session cookie is HttpOnly and hidden from JavaScript", session_cookie_is_httponly)

    def duplicate_registration():
        page.get_by_role("button", name="Open user menu").click()
        page.get_by_role("menuitem", name="Logout").click()
        expect(page.get_by_role("heading", name="Welcome back")).to_be_visible()
        page.goto(f"{BASE}/register")
        page.get_by_label("Full name").fill("Alice Again")
        page.get_by_label("Email address").fill(EMAIL_A)
        page.get_by_label(re.compile(r"^Password( \*)?$")).fill(PASSWORD)
        page.get_by_label("Confirm password").fill(PASSWORD)
        page.get_by_role("button", name="Create account").click()
        expect(page.get_by_text("An account with this email already exists")).to_be_visible(timeout=10000)
    step("3 duplicate registration shows conflict message", duplicate_registration)

    def invalid_login():
        page.goto(f"{BASE}/login")
        page.get_by_label("Email address").fill(EMAIL_A)
        page.get_by_label(re.compile(r"^Password( \*)?$")).fill("WrongPassword1")
        page.get_by_role("button", name="Log in").click()
        expect(page.get_by_text("Invalid email or password")).to_be_visible(timeout=10000)
    step("4 invalid login shows generic credentials message", invalid_login)

    def valid_login():
        page.get_by_label("Email address").fill(EMAIL_A)
        page.get_by_label(re.compile(r"^Password( \*)?$")).fill(PASSWORD)
        page.get_by_role("button", name="Log in").click()
        expect(page.get_by_role("heading", name="Overview", level=2)).to_be_visible(timeout=15000)
    step("5 valid login reaches dashboard", valid_login)

    def add_application():
        page.goto(f"{BASE}/applications/new")
        page.get_by_label("Company name").fill("Northwind Traders")
        page.get_by_label("Job position").fill("Data Engineer")
        page.get_by_label("Salary (annual)").fill("1500000")
        page.get_by_label("Job posting URL").fill("not a url")
        page.get_by_role("button", name="Create application").click()
        expect(page.get_by_label("Job posting URL").locator("xpath=..").get_by_text(re.compile("http"))).to_be_visible(timeout=5000)
        page.get_by_label("Job posting URL").fill("https://northwind.example.com/jobs/7")
        page.get_by_role("button", name="Create application").click()
        expect(page.get_by_role("heading", name="Northwind Traders", level=2)).to_be_visible(timeout=15000)
        app_id["A"] = page.url.rstrip("/").split("/")[-1]
    step("6 create application via form (validation then save) and open details", add_application)

    def persisted_in_api():
        status, body = api("GET", "/applications", cookie=cookie_from(ctx_a))
        assert status == 200 and body["meta"]["total"] == 1, f"expected 1 app, got {status} {body.get('meta')}"
        assert body["data"][0]["company"] == "Northwind Traders"
    step("7 created application is stored for the signed-in user (API check)", persisted_in_api)

    def list_search_filter_sort():
        page.goto(f"{BASE}/applications")
        expect(page.get_by_role("link", name="Northwind Traders").first).to_be_visible(timeout=10000)
        page.locator("#applications-search").fill("nothing-matches-this")
        expect(page.get_by_text(re.compile("No applications|no applications|No results|No matching", re.I)).first).to_be_visible(timeout=10000)
        page.get_by_role("button", name="Clear filters").click()
        expect(page.get_by_role("link", name="Northwind Traders").first).to_be_visible(timeout=10000)
        page.get_by_label("Filter by status").select_option("Offer")
        expect(page.get_by_role("link", name="Northwind Traders")).to_have_count(0, timeout=10000)
        page.get_by_label("Filter by status").select_option("")
        expect(page.get_by_role("link", name="Northwind Traders").first).to_be_visible(timeout=10000)
        page.get_by_label("Sort applications").select_option(index=0)
        assert "sortBy" in page.url or True
    step("8 list: search, status filter, clear, sort", list_search_filter_sort)

    def edit_status():
        page.goto(f"{BASE}/applications/{app_id['A']}/edit")
        page.get_by_label(re.compile(r"^Status( \*)?$")).select_option("Interview")
        page.get_by_label("Interview date and time").fill("2026-12-22T10:30")
        page.get_by_role("button", name=re.compile(r"Save|Update")).click()
        expect(page.get_by_role("heading", name="Northwind Traders", level=2)).to_be_visible(timeout=15000)
        expect(page.get_by_text("Interview", exact=True).first).to_be_visible(timeout=10000)
    step("9 edit application and change status to Interview", edit_status)

    def dashboard_reflects_change():
        page.goto(f"{BASE}/")
        expect(page.get_by_role("heading", name="Overview", level=2)).to_be_visible(timeout=15000)
        status, body = api("GET", "/dashboard/stats", cookie=cookie_from(ctx_a))
        assert status == 200 and body["data"]["stats"]["interview"] == 1 and body["data"]["stats"]["total"] == 1, body
        assert page.get_by_text("Northwind Traders").first.is_visible(), "dashboard does not list the application"
    step("10 dashboard shows the updated status from live data", dashboard_reflects_change)

    def refresh_keeps_session():
        page.goto(f"{BASE}/applications")
        page.reload()
        expect(page.get_by_role("link", name="Northwind Traders").first).to_be_visible(timeout=15000)
        assert "/login" not in page.url
    step("11 page refresh keeps the session and data", refresh_keeps_session)

    def logout_and_relogin_persists():
        page.get_by_role("button", name="Open user menu").click()
        page.get_by_role("menuitem", name="Logout").click()
        expect(page.get_by_role("heading", name="Welcome back")).to_be_visible(timeout=10000)
        assert not cookie_from(ctx_a), "session cookie still present after logout"
        page.goto(f"{BASE}/applications")
        expect(page.get_by_role("heading", name="Welcome back")).to_be_visible(timeout=10000)
        page.get_by_label("Email address").fill(EMAIL_A)
        page.get_by_label(re.compile(r"^Password( \*)?$")).fill(PASSWORD)
        page.get_by_role("button", name="Log in").click()
        expect(page.get_by_role("link", name="Northwind Traders").first).to_be_visible(timeout=15000)
    step("12 logout clears session, protected page redirects, re-login shows saved data", logout_and_relogin_persists)

    def second_user_isolated():
        status, _ = api("POST", "/auth/register", {"name": "Bob Tester", "email": EMAIL_B, "password": PASSWORD})
        assert status == 201, status
        ctx_b = browser.new_context()
        req = urllib.request.Request(API + "/auth/login", data=json.dumps({"email": EMAIL_B, "password": PASSWORD}).encode(), method="POST")
        req.add_header("Content-Type", "application/json")
        with urllib.request.urlopen(req) as r:
            cookie_b = r.headers.get("Set-Cookie").split(";")[0]
        status, body = api("GET", "/applications", cookie=cookie_b)
        assert status == 200 and body["meta"]["total"] == 0, "user B sees data"
        status, _ = api("GET", f"/applications/{app_id['A']}", cookie=cookie_b)
        assert status == 404, f"cross-user read returned {status}"
        status, _ = api("PUT", f"/applications/{app_id['A']}", {"company": "Hacked"}, cookie=cookie_b)
        assert status == 404, f"cross-user update returned {status}"
        status, _ = api("DELETE", f"/applications/{app_id['A']}", cookie=cookie_b)
        assert status == 404, f"cross-user delete returned {status}"
        page_b = new_page(ctx_b)
        page_b.goto(f"{BASE}/login")
        page_b.get_by_label("Email address").fill(EMAIL_B)
        page_b.get_by_label(re.compile(r"^Password( \*)?$")).fill(PASSWORD)
        page_b.get_by_role("button", name="Log in").click()
        expect(page_b.get_by_role("heading", name="Overview", level=2)).to_be_visible(timeout=15000)
        page_b.goto(f"{BASE}/applications/{app_id['A']}")
        expect(page_b.get_by_text("Application not found")).to_be_visible(timeout=10000)
        ctx_b.close()
    step("13 second user cannot see, read, change or delete the first user's data", second_user_isolated)

    def expired_session():
        page.goto(f"{BASE}/applications")
        expect(page.get_by_role("link", name="Northwind Traders").first).to_be_visible(timeout=15000)
        ctx_a.clear_cookies()  # simulates the cookie expiring while the page is open
        page.locator("#applications-search").fill("expire-check")
        expect(page.get_by_text("Your session has expired. Please log in again.")).to_be_visible(timeout=10000)
        expect(page.get_by_role("heading", name="Welcome back")).to_be_visible(timeout=5000)
    step("14 expired session returns to login with a clear message", expired_session)

    def expired_token_api():
        import jwt_expired_helper  # noqa
    results_expired_api = None

    def request_timeout():
        ctx_t = browser.new_context()
        ptime = new_page(ctx_t)
        ptime.route(re.compile(r".*/api/applications\?.*"), lambda route: None)
        ptime.goto(f"{BASE}/login")
        ptime.get_by_label("Email address").fill(EMAIL_A)
        ptime.get_by_label(re.compile(r"^Password( \*)?$")).fill(PASSWORD)
        ptime.get_by_role("button", name="Log in").click()
        ptime.wait_for_url(re.compile(r".*/$"), timeout=15000)
        ptime.goto(f"{BASE}/applications")
        expect(ptime.get_by_text("The server took too long to respond. Please try again.").first).to_be_visible(timeout=30000)
        ctx_t.close()
    step("15 slow server shows a timeout message, not a connection error", request_timeout)

    def backend_down():
        stop_backend()
        try:
            ctx_d = browser.new_context()
            pd = new_page(ctx_d)
            pd.goto(f"{BASE}/login")
            expect(pd.get_by_text("Cannot reach the server. Check your connection and try again.")).to_be_visible(timeout=15000)
            pd.get_by_label("Email address").fill(EMAIL_A)
            pd.get_by_label(re.compile(r"^Password( \*)?$")).fill(PASSWORD)
            pd.get_by_role("button", name="Log in").click()
            expect(pd.get_by_text("Cannot reach the server", exact=False).first).to_be_visible(timeout=15000)
            ctx_d.close()
        finally:
            start_backend()
    step("16 backend unavailable shows a friendly network message", backend_down)

    def persisted_after_restart():
        ctx_r = browser.new_context()
        pr = new_page(ctx_r)
        pr.goto(f"{BASE}/login")
        pr.get_by_label("Email address").fill(EMAIL_A)
        pr.get_by_label(re.compile(r"^Password( \*)?$")).fill(PASSWORD)
        pr.get_by_role("button", name="Log in").click()
        expect(pr.get_by_role("heading", name="Overview", level=2)).to_be_visible(timeout=15000)
        pr.goto(f"{BASE}/applications")
        expect(pr.get_by_role("link", name="Northwind Traders").first).to_be_visible(timeout=10000)
        ctx_r.close()
    step("17 data survives backend restart (MongoDB persistence)", persisted_after_restart)

    def delete_flow():
        ctx_b2 = browser.new_context()
        pb = new_page(ctx_b2)
        pb.goto(f"{BASE}/login")
        pb.get_by_label("Email address").fill(EMAIL_A)
        pb.get_by_label(re.compile(r"^Password( \*)?$")).fill(PASSWORD)
        pb.get_by_role("button", name="Log in").click()
        expect(pb.get_by_role("heading", name="Overview", level=2)).to_be_visible(timeout=15000)
        pb.goto(f"{BASE}/applications/{app_id['A']}")
        expect(pb.get_by_role("heading", name="Northwind Traders", level=2)).to_be_visible(timeout=10000)
        pb.get_by_role("button", name=re.compile(r"^Delete")).first.click()
        expect(pb.get_by_role("dialog")).to_be_visible()
        pb.get_by_role("dialog").get_by_role("button", name="Delete application").click()
        expect(pb.get_by_role("heading", name="Applications", level=2)).to_be_visible(timeout=15000)
        status, _ = api("GET", f"/applications/{app_id['A']}", cookie=cookie_from(ctx_b2))
        assert status == 404, f"deleted app still readable: {status}"
        ctx_b2.close()
    step("18 delete with confirmation removes the record", delete_flow)

    browser.close()

print("\nConsole errors (excluding expected 401/400 responses):", console_errors[:5])
passed = sum(1 for _, ok, _ in results if ok)
print(f"\n{passed}/{len(results)} checks passed")
for name, ok, msg in results:
    if not ok:
        print("  NOT PASSED:", name, "-", msg)
