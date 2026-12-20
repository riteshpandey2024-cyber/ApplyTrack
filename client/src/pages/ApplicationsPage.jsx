import { Plus, SearchX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ApplicationCardList from '../components/applications/ApplicationCardList';
import ApplicationFilters from '../components/applications/ApplicationFilters';
import ApplicationTable from '../components/applications/ApplicationTable';
import Button from '../components/common/Button';
import ConfirmationModal from '../components/common/ConfirmationModal';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingSpinner from '../components/common/LoadingSpinner';
import PageHeader from '../components/common/PageHeader';
import Pagination from '../components/common/Pagination';
import { useApplications } from '../hooks/useApplications';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { deleteApplication } from '../services/applicationService';
import { toApiError } from '../utils/apiError';
import { buttonClass, cn } from '../utils/classNames';
import { PAGE_SIZE } from '../utils/constants';

// All list state lives in the URL, so filters survive a refresh and can be shared.
export default function ApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';
  const jobType = searchParams.get('jobType') || '';
  const sortBy = searchParams.get('sortBy') || 'applicationDate';
  const order = searchParams.get('order') || 'desc';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const sortValue = `${sortBy}:${order}`;

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  const lastSyncedSearch = useRef(urlSearch);

  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState(null);

  const updateParams = useCallback(
    (changes) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          Object.entries(changes).forEach(([key, value]) => {
            if (value === '' || value === undefined || value === null) next.delete(key);
            else next.set(key, String(value));
          });
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  // A search changed from outside this page (for example the navbar) updates the input.
  useEffect(() => {
    if (urlSearch !== lastSyncedSearch.current) {
      lastSyncedSearch.current = urlSearch;
      setSearchInput(urlSearch);
    }
  }, [urlSearch]);

  // Typing updates the URL after a short pause.
  useEffect(() => {
    const term = debouncedSearch.trim();
    if (term === lastSyncedSearch.current) return;
    lastSyncedSearch.current = term;
    updateParams({ search: term, page: 1 });
  }, [debouncedSearch, updateParams]);

  const params = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: urlSearch || undefined,
      status: status || undefined,
      jobType: jobType || undefined,
      sortBy,
      order,
    }),
    [page, urlSearch, status, jobType, sortBy, order]
  );

  const { data, loading, error, refetch } = useApplications(params);
  const applications = data?.items ?? [];
  const meta = data?.meta;
  const hasFilters = Boolean(urlSearch || status || jobType);

  // If the last item on a page was deleted, step back to the previous page.
  useEffect(() => {
    if (data && applications.length === 0 && page > 1) {
      updateParams({ page: page - 1 });
    }
  }, [data, applications.length, page, updateParams]);

  const clearFilters = () => {
    setSearchInput('');
    updateParams({ search: '', status: '', jobType: '', page: 1 });
  };

  const handleSortChange = (value) => {
    const [nextSortBy, nextOrder] = value.split(':');
    updateParams({ sortBy: nextSortBy, order: nextOrder, page: 1 });
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setActionError(null);
    try {
      await deleteApplication(pendingDelete._id);
      setPendingDelete(null);
      refetch();
    } catch (err) {
      setActionError(toApiError(err).message);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  let content;
  if (loading && !data) {
    content = <LoadingSpinner label="Loading applications…" />;
  } else if (error) {
    content = <ErrorMessage title="Could not load applications" message={error.message} onRetry={refetch} />;
  } else if (applications.length === 0) {
    content = hasFilters ? (
      <EmptyState
        icon={SearchX}
        title="No applications match these filters"
        description="Try a different search, or clear the filters to see everything."
        action={
          <Button variant="secondary" onClick={clearFilters}>
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyState
        title="No applications yet"
        description="Add your first job application to start tracking your progress."
        action={
          <Link to="/applications/new" className={buttonClass('primary')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add application
          </Link>
        }
      />
    );
  } else {
    content = (
      <>
        <ApplicationTable applications={applications} onDelete={setPendingDelete} />
        <ApplicationCardList applications={applications} onDelete={setPendingDelete} />
        <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(next) => updateParams({ page: next })} />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="All applications"
        description={meta ? `${meta.total} ${meta.total === 1 ? 'application' : 'applications'} tracked` : 'Track every role you apply for.'}
        actions={
          <Link to="/applications/new" className={buttonClass('primary')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add application
          </Link>
        }
      />

      <ApplicationFilters
        search={searchInput}
        onSearchChange={setSearchInput}
        status={status}
        onStatusChange={(value) => updateParams({ status: value, page: 1 })}
        jobType={jobType}
        onJobTypeChange={(value) => updateParams({ jobType: value, page: 1 })}
        sortValue={sortValue}
        onSortChange={handleSortChange}
      />

      {actionError && <ErrorMessage title="Could not delete the application" message={actionError} />}

      <section aria-busy={loading} className={cn('card overflow-hidden transition-opacity', loading && data && 'opacity-60')}>
        {content}
      </section>

      <ConfirmationModal
        open={Boolean(pendingDelete)}
        title="Delete this application?"
        message={
          pendingDelete
            ? `"${pendingDelete.position}" at ${pendingDelete.company} will be permanently removed. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete application"
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
