import FilterDropdown from '../common/FilterDropdown';
import SearchBar from '../common/SearchBar';
import { APPLICATION_STATUSES, JOB_TYPES, SORT_OPTIONS } from '../../utils/constants';

const toOptions = (values) => values.map((value) => ({ value, label: value }));

export default function ApplicationFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  jobType,
  onJobTypeChange,
  sortValue,
  onSortChange,
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
      <SearchBar id="applications-search" value={search} onChange={onSearchChange} />
      <FilterDropdown
        id="filter-status"
        label="Filter by status"
        value={status}
        onChange={onStatusChange}
        options={toOptions(APPLICATION_STATUSES)}
        placeholder="All statuses"
      />
      <FilterDropdown
        id="filter-job-type"
        label="Filter by job type"
        value={jobType}
        onChange={onJobTypeChange}
        options={toOptions(JOB_TYPES)}
        placeholder="All job types"
      />
      <FilterDropdown
        id="sort-applications"
        label="Sort applications"
        value={sortValue}
        onChange={onSortChange}
        options={SORT_OPTIONS}
      />
    </div>
  );
}
