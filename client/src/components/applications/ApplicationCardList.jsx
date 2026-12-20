import { Link } from 'react-router-dom';
import { formatDate } from '../../utils/formatters';
import ActionsMenu from './ActionsMenu';
import StatusBadge from './StatusBadge';

// Mobile view. Hidden at the md breakpoint and above, where ApplicationTable is shown instead.
export default function ApplicationCardList({ applications, onDelete }) {
  return (
    <ul className="divide-y divide-slate-100 md:hidden">
      {applications.map((application) => (
        <li key={application._id} className="flex items-start gap-3 px-4 py-4">
          <Link to={`/applications/${application._id}`} className="min-w-0 flex-1 space-y-1.5">
            <p className="truncate font-semibold text-slate-900">{application.company}</p>
            <p className="truncate text-sm text-slate-600">{application.position}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-500">
              <StatusBadge status={application.status} />
              <span>{application.jobType}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDate(application.applicationDate)}</span>
              {application.location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{application.location}</span>
                </>
              )}
            </div>
          </Link>
          <ActionsMenu application={application} onDelete={onDelete} />
        </li>
      ))}
    </ul>
  );
}
