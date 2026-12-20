import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading…', fullPage = false }) {
  const content = (
    <div role="status" className="flex flex-col items-center gap-3 text-slate-500">
      <Loader2 className="h-8 w-8 animate-spin text-indigo-600" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );

  if (fullPage) {
    return <div className="flex min-h-screen items-center justify-center">{content}</div>;
  }

  return <div className="flex justify-center py-16">{content}</div>;
}
