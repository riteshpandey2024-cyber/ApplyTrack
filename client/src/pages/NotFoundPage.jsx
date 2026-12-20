import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { buttonClass } from '../utils/classNames';

export default function NotFoundPage() {
  const { status } = useAuth();
  const homePath = status === 'authenticated' ? '/' : '/login';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-indigo-600">404</p>
      <h1 className="mt-2 text-3xl font-semibold text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        The page you are looking for does not exist or has moved.
      </p>
      <Link to={homePath} className={buttonClass('primary', 'mt-8')}>
        {status === 'authenticated' ? 'Back to dashboard' : 'Go to login'}
      </Link>
    </div>
  );
}
