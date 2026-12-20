// Maps the current path to the title shown in the top navigation bar.
export const getPageTitle = (pathname) => {
  if (pathname === '/') return 'Dashboard';
  if (pathname === '/applications') return 'Applications';
  if (pathname === '/applications/new') return 'Add application';
  if (/^\/applications\/[^/]+\/edit$/.test(pathname)) return 'Edit application';
  if (/^\/applications\/[^/]+$/.test(pathname)) return 'Application details';
  if (pathname === '/profile') return 'Profile';
  return 'ApplyTrack';
};
