import { Link } from 'react-router-dom';
import { formatDate } from '../../utils/formatters';
import ActionsMenu from './ActionsMenu';
import StatusBadge from './StatusBadge';

const HEADERS = ['Company', 'Position', 'Location', 'Applied', 'Status', 'Job type'];

// Desktop and tablet view. Hidden below the md breakpoint, where ApplicationCardList is shown instead.
export default function ApplicationTable({ applications, onDelete }) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <caption className="sr-only">Your job applications</caption>
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            {HEADERS.map((header) => (
              <th key={header} scope="col" className="px-4 py-3">
                {header}
              </th>
            ))}
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {applications.map((application) => (
            <tr key={application._id} className="transition-colors hover:bg-slate-50">
              <td className="px-4 py-3 font-medium text-slate-900">
                <Link to={`/applications/${application._id}`} className="hover:text-indigo-600 hover:underline">
                  {application.company}
                </Link>
              </td>
              <td className="px-4 py-3 text-slate-700">{application.position}</td>
              <td className="px-4 py-3 text-slate-600">{application.location || '—'}</td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(application.applicationDate)}</td>
              <td className="px-4 py-3">
                <StatusBadge status={application.status} />
              </td>
              <td className="px-4 py-3 text-slate-600">{application.jobType}</td>
              <td className="px-4 py-3 text-right">
                <ActionsMenu application={application} onDelete={onDelete} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
