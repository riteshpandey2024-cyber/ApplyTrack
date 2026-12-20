import { LogOut, Mail, CalendarDays, UserRound } from 'lucide-react';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import { useAuth } from '../hooks/useAuth';
import { useLogout } from '../hooks/useLogout';
import { cn } from '../utils/classNames';
import { formatDate, getInitials } from '../utils/formatters';

export default function ProfilePage() {
  const { user } = useAuth();
  const handleLogout = useLogout();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Profile" description="Your account details." />

      <section className="card p-6" aria-labelledby="account-title">
        <div className="mb-6 flex items-center gap-4">
          <span
            aria-hidden="true"
            className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-xl font-semibold text-white"
          >
            {getInitials(user?.name)}
          </span>
          <div className="min-w-0">
            <h3 id="account-title" className="truncate text-lg font-semibold text-slate-900">
              {user?.name}
            </h3>
            <p className="truncate text-sm text-slate-500">{user?.email}</p>
          </div>
        </div>

        <dl className="grid gap-5 sm:grid-cols-2">
          <div className="flex gap-3">
            <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Full name</dt>
              <dd className="mt-1 text-sm text-slate-900">{user?.name}</dd>
            </div>
          </div>
          <div className="flex gap-3">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Email address</dt>
              <dd className="mt-1 break-all text-sm text-slate-900">{user?.email}</dd>
            </div>
          </div>
          <div className="flex gap-3">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Member since</dt>
              <dd className="mt-1 text-sm text-slate-900">{formatDate(user?.createdAt)}</dd>
            </div>
          </div>
        </dl>
      </section>

      <section className={cn('card p-6')} aria-labelledby="session-title">
        <h3 id="session-title" className="text-base font-semibold text-slate-900">
          Session
        </h3>
        <p className="mt-1 text-sm text-slate-500">Log out of ApplyTrack on this device.</p>
        <div className="mt-5">
          <Button variant="danger" icon={LogOut} onClick={handleLogout}>
            Logout
          </Button>
        </div>
      </section>
    </div>
  );
}
