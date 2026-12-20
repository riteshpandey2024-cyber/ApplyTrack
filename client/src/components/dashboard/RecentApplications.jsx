import { ArrowRight, Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from '../applications/StatusBadge';
import EmptyState from '../common/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function RecentApplications({ applications }) {
  return (
    <section className="card" aria-labelledby="recent-applications-title">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h3 id="recent-applications-title" className="text-base font-semibold text-slate-900">
          Recent applications
        </h3>
        <Link to="/applications" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
          View all
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {applications.length === 0 ? (
        <EmptyState icon={Inbox} title="No applications yet" description="Applications you add will appear here." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {applications.map((application) => (
            <li key={application._id}>
              <Link
                to={`/applications/${application._id}`}
                className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{application.company}</p>
                  <p className="truncate text-sm text-slate-500">{application.position}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <StatusBadge status={application.status} />
                  <span className="text-xs text-slate-500">{formatDate(application.applicationDate)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
