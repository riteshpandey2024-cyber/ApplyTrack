import { BarChart3, Briefcase, CalendarClock, PieChart, Plus, Send, Trophy, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import ActivityChart from '../components/dashboard/ActivityChart';
import RecentApplications from '../components/dashboard/RecentApplications';
import StatCard from '../components/dashboard/StatCard';
import StatusDistributionChart from '../components/dashboard/StatusDistributionChart';
import UpcomingInterviews from '../components/dashboard/UpcomingInterviews';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingSpinner from '../components/common/LoadingSpinner';
import PageHeader from '../components/common/PageHeader';
import { useDashboard } from '../hooks/useDashboard';
import { buttonClass } from '../utils/classNames';

export default function DashboardPage() {
  const { data, loading, error, refetch } = useDashboard();

  if (loading && !data) return <LoadingSpinner label="Loading your dashboard…" />;
  if (error) return <ErrorMessage title="Could not load the dashboard" message={error.message} onRetry={refetch} />;
  if (!data) return null;

  const { stats, activity } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Your job search at a glance."
        actions={
          <Link to="/applications/new" className={buttonClass('primary')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Quick add application
          </Link>
        }
      />

      <section aria-label="Summary statistics" className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        <StatCard label="Total applications" value={stats.total} icon={Briefcase} tone="indigo" />
        <StatCard label="Applied" value={stats.applied} icon={Send} tone="sky" />
        <StatCard label="Interviews" value={stats.interview} icon={CalendarClock} tone="amber" />
        <StatCard label="Offers" value={stats.offer} icon={Trophy} tone="emerald" />
        <StatCard label="Rejected" value={stats.rejected} icon={XCircle} tone="rose" />
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-1" aria-labelledby="status-distribution-title">
          <h3 id="status-distribution-title" className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
            <PieChart className="h-4 w-4 text-slate-400" aria-hidden="true" />
            Status distribution
          </h3>
          {stats.total > 0 ? (
            <StatusDistributionChart stats={stats} />
          ) : (
            <EmptyState title="No data yet" description="Add applications to see how they break down by status." />
          )}
        </section>

        <section className="card p-5 xl:col-span-2" aria-labelledby="activity-title">
          <h3 id="activity-title" className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
            <BarChart3 className="h-4 w-4 text-slate-400" aria-hidden="true" />
            Application activity
          </h3>
          {stats.total > 0 ? (
            <ActivityChart activity={activity} />
          ) : (
            <EmptyState title="No activity yet" description="Applications submitted over the last eight weeks will appear here." />
          )}
          {stats.total > 0 && (
            <p className="mt-3 text-xs text-slate-500">
              Counts every application from the last eight weeks, grouped by week (UTC).
            </p>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <RecentApplications applications={stats.recentApplications} />
        <UpcomingInterviews interviews={stats.upcomingInterviews} />
      </div>
    </div>
  );
}
