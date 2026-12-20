import { CalendarClock } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../common/EmptyState';
import { formatDateTime, formatRelativeDay } from '../../utils/formatters';

export default function UpcomingInterviews({ interviews }) {
  return (
    <section className="card" aria-labelledby="upcoming-interviews-title">
      <div className="border-b border-slate-100 px-5 py-4">
        <h3 id="upcoming-interviews-title" className="text-base font-semibold text-slate-900">
          Upcoming interviews
        </h3>
        <p className="text-xs text-slate-500">Scheduled within the next 7 days</p>
      </div>

      {interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews this week"
          description="Interviews scheduled in the next 7 days will show here."
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {interviews.map((interview) => (
            <li key={interview._id}>
              <Link
                to={`/applications/${interview._id}`}
                className="flex items-start gap-4 px-5 py-3 transition-colors hover:bg-slate-50"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <CalendarClock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {interview.company} · {interview.position}
                  </p>
                  <p className="text-sm text-slate-500">{formatDateTime(interview.interviewDate)}</p>
                  <p className="text-xs font-medium text-amber-700">{formatRelativeDay(interview.interviewDate)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
