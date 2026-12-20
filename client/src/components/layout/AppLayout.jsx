import { useCallback, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { getPageTitle } from '../../utils/pageTitles';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { pathname } = useLocation();

  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar open={mobileNavOpen} onClose={closeMobileNav} />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <Navbar title={getPageTitle(pathname)} onMenuClick={() => setMobileNavOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
