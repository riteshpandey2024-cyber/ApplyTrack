"""UI quality checks: pagination, states, validation, layout, navigation.

Browser QA against a running stack. Start these first (see TESTING.md):
  1. MongoDB on 127.0.0.1:27017 (or set MONGODB_URI in server/.env)
  2. API:    cd server && npm start              (port 5000)
  3. Client: cd client && npm run dev            (port 5173)
Optional environment variables:
  CHROME_PATH   path to a Chrome/Chromium binary (uses Playwright's bundled browser if unset)
  APPLYTRACK_SERVER_DIR  path to the server folder (run_e2e.py restarts the API in one step)
Creates its own uniquely named test users. It never touches other accounts.
"""
import os
import json, re, time, uuid, urllib.request
from playwright.sync_api import sync_playwright, expect

SERVER_DIR = os.environ.get("APPLYTRACK_SERVER_DIR") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "server")
BASE = "http://localhost:5173"
API = "http://localhost:5000/api"
RUN = uuid.uuid4().hex[:6]
PW = "Password123"
results = []
page_errors = []

def step(name, fn):
    try:
        out = fn()
        results.append((name, True, out or ""))
        print(f"PASS  {name} {out or ''}", flush=True)
    except Exception as exc:
        msg = str(exc).splitlines()[0][:260]
        results.append((name, False, msg))
        print(f"FAIL  {name}: {msg}", flush=True)

def api(method, path, body=None, cookie=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body is not None else None, method=method,
                                 headers={"Content-Type": "application/json", **({"Cookie": cookie} if cookie else {})})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.status, json.loads(r.read() or b"null"), r.headers.get("Set-Cookie")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"null"), None

email_main = f"qa.main.{RUN}@example.com"
email_empty = f"qa.empty.{RUN}@example.com"
api("POST", "/auth/register", {"name": "QA Main", "email": email_main, "password": PW})
api("POST", "/auth/register", {"name": "QA Empty", "email": email_empty, "password": PW})
_, _, sc = api("POST", "/auth/login", {"email": email_main, "password": PW})
cookie_main = sc.split(";")[0]
for i in range(55):
    api("POST", "/applications", {"company": f"QA Co {i:02d}", "position": "Engineer",
                                   "status": ["Applied", "Assessment", "Interview"][i % 3],
                                   "applicationDate": time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime())}, cookie_main)
_, listed, _ = api("GET", "/applications?limit=50", cookie=cookie_main)
first_id = listed["data"][0]["_id"]

def login(page, email):
    page.goto(f"{BASE}/login")
    page.get_by_label(re.compile(r"^Email address")).fill(email)
    page.get_by_label(re.compile(r"^Password")).fill(PW)
    page.get_by_role("button", name="Log in").click()
    page.wait_for_url(re.compile(r".*/$"), timeout=15000)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None, headless=True, args=["--no-sandbox"])
    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    page = ctx.new_page()
    page.on("pageerror", lambda e: page_errors.append(str(e)))

    def anon_guard():
        page.goto(f"{BASE}/applications")
        page.wait_for_url(re.compile(r".*/login.*"), timeout=10000)
        expect(page.get_by_role("heading", name="Welcome back")).to_be_visible()
        return "redirected to /login"
    step("Q1 anonymous visit to protected page redirects to login", anon_guard)

    def unknown_route():
        page.goto(f"{BASE}/no-such-page")
        body = page.inner_text("body").lower()
        assert "not found" in body or "404" in body, "no not-found content"
    step("Q2 unknown route shows a not-found page", unknown_route)

    step("Q3 login as main user", lambda: login(page, email_main))

    def dashboard_counts():
        img = page.get_by_role("img", name=re.compile(r"applications across the last 8 weeks"))
        expect(img).to_be_visible(timeout=15000)
        label = img.get_attribute("aria-label")
        assert "55 applications" in label, f"activity label was: {label}"
        return f"[{label}]"
    step("Q4 dashboard activity counts all 55 applications (not a sample of 50)", dashboard_counts)

    def list_pagination():
        page.goto(f"{BASE}/applications")
        nav = page.get_by_role("navigation", name="Pagination")
        expect(nav).to_be_visible(timeout=15000)
        expect(nav).to_contain_text("Page 1 of 6")
        expect(nav.get_by_role("button", name="Previous")).to_be_disabled()
        nav.get_by_role("button", name="Next").click()
        expect(nav).to_contain_text("Page 2 of 6")
        assert "page=2" in page.url, page.url
        expect(page.get_by_role("link", name=re.compile("QA Co"))).to_have_count(10, timeout=10000)
        nav.get_by_role("button", name="Previous").click()
        expect(nav).to_contain_text("Page 1 of 6")
        return "6 pages, Next/Previous work, URL page param updates"
    step("Q5 list pagination across 55 applications", list_pagination)

    def no_match():
        page.goto(f"{BASE}/applications")
        page.locator("#applications-search").fill("zzz-no-such-company")
        expect(page.get_by_text("No applications match these filters")).to_be_visible(timeout=10000)
        page.get_by_role("button", name="Clear filters").click()
        expect(page.get_by_role("link", name=re.compile("QA Co")).first).to_be_visible(timeout=10000)
    step("Q6 search with no results shows a no-match state, then clears", no_match)

    def search_length_cap():
        page.goto(f"{BASE}/applications")
        box = page.locator("#applications-search")
        box.fill("a" * 150)
        assert len(box.input_value()) == 100, f"search length {len(box.input_value())}"
    step("Q7 search input stops at 100 characters", search_length_cap)

    def edit_validation():
        page.goto(f"{BASE}/applications/{first_id}/edit")
        expect(page.get_by_label(re.compile(r"^Company name"))).to_have_value(re.compile(".+"), timeout=10000)
        page.get_by_label("Interview date and time").fill("2020-01-01T10:00")
        page.get_by_role("button", name=re.compile(r"Save|Update")).click()
        expect(page.get_by_text("Interview cannot be before the application date")).to_be_visible(timeout=5000)
        assert "/edit" in page.url, "form navigated away despite validation error"
    step("Q8 edit form blocks an interview date before the application date", edit_validation)

    def add_required():
        page.goto(f"{BASE}/applications/new")
        page.get_by_role("button", name="Create application").click()
        expect(page.get_by_text("Company name is required")).to_be_visible(timeout=5000)
        expect(page.get_by_text("Job position is required")).to_be_visible()
        assert "/applications/new" in page.url
    step("Q9 add form shows required-field errors and does not submit", add_required)

    def responsive():
        pages = ["/", "/applications", "/applications/new", f"/applications/{first_id}"]
        report = []
        for width, height in [(375, 812), (1280, 900)]:
            vp = ctx.new_page()
            vp.set_viewport_size({"width": width, "height": height})
            vp.goto(f"{BASE}/")
            for path in pages:
                vp.goto(f"{BASE}{path}")
                vp.wait_for_load_state("networkidle")
                overflow = vp.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                report.append((width, path, overflow))
            vp.close()
        bad = [r for r in report if r[2] > 1]
        assert not bad, f"horizontal overflow: {bad}"
        return f"checked {len(report)} layouts at 375px and 1280px, no horizontal overflow"
    step("Q10 responsive layouts have no horizontal scrolling (375px and 1280px)", responsive)

    def mobile_nav():
        vp = ctx.new_page()
        vp.set_viewport_size({"width": 375, "height": 812})
        vp.goto(f"{BASE}/applications")
        vp.get_by_role("button", name="Open navigation").click()
        expect(vp.get_by_role("navigation", name="Main")).to_be_visible()
        vp.get_by_role("navigation", name="Main").get_by_role("link", name=re.compile("Profile")).click()
        vp.wait_for_url(re.compile(r".*/profile$"), timeout=5000)
        vp.close()
    step("Q11 mobile drawer navigates to Profile", mobile_nav)

    def profile_and_logout():
        page.goto(f"{BASE}/profile")
        expect(page.get_by_text(email_main).last).to_be_visible(timeout=10000)
        page.get_by_role("button", name="Open user menu").click()
        page.get_by_role("menuitem", name="Logout").click()
        page.wait_for_url(re.compile(r".*/login.*"), timeout=10000)
    step("Q12 profile shows account email and logout returns to login", profile_and_logout)

    def empty_state():
        ctx2 = browser.new_context()
        p2 = ctx2.new_page()
        login(p2, email_empty)
        p2.goto(f"{BASE}/applications")
        expect(p2.get_by_text("No applications yet")).to_be_visible(timeout=10000)
        ctx2.close()
    step("Q13 brand-new user sees the empty state", empty_state)

    def no_protected_content_after_logout():
        page.goto(f"{BASE}/profile")
        page.wait_for_url(re.compile(r".*/login.*"), timeout=10000)
        page.goto(f"{BASE}/applications/{first_id}")
        page.wait_for_url(re.compile(r".*/login.*"), timeout=10000)
    step("Q14 after logout, deep links to protected pages redirect to login", no_protected_content_after_logout)

    browser.close()

print("\nUncaught page errors:", page_errors[:5] or "none")
passed = sum(1 for _, ok, _ in results if ok)
print(f"{passed}/{len(results)} UI checks passed")
