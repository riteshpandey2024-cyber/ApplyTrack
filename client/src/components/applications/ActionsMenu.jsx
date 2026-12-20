import { Eye, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useClickOutside } from '../../hooks/useClickOutside';
import { cn } from '../../utils/classNames';

const ITEM =
  'flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none';

export default function ActionsMenu({ application, onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  const handleDelete = () => {
    close();
    onDelete(application);
  };

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${application.position} at ${application.company}`}
        onClick={() => setOpen((current) => !current)}
        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
      >
        <MoreVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1 w-40 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          <Link role="menuitem" to={`/applications/${application._id}`} onClick={close} className={ITEM}>
            <Eye className="h-4 w-4" aria-hidden="true" />
            View
          </Link>
          <Link role="menuitem" to={`/applications/${application._id}/edit`} onClick={close} className={ITEM}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </Link>
          <button role="menuitem" type="button" onClick={handleDelete} className={cn(ITEM, 'text-rose-600 hover:bg-rose-50')}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
