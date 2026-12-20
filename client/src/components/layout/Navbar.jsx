import { Menu, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SearchBar from '../common/SearchBar';
import UserMenu from './UserMenu';

export default function Navbar({ title, onMenuClick }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSearch = (value) => {
    const term = value.trim();
    navigate(term ? `/applications?search=${encodeURIComponent(term)}` : '/applications');
  };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold text-slate-900">{title}</h1>

        <SearchBar
          id="navbar-search"
          label="Search applications"
          value={query}
          onChange={setQuery}
          onSubmit={handleSearch}
          className="hidden w-64 md:block lg:w-80"
        />
        <Link
          to="/applications"
          aria-label="Search applications"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </Link>

        <UserMenu />
      </div>
    </header>
  );
}
