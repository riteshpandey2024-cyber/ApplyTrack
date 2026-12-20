import { escapeRegex } from './escapeRegex.js';

// Case-insensitive collation so company sorting ignores letter case.
export const COLLATION = Object.freeze({ locale: 'en', strength: 2 });

const SORT_FIELD_MAP = Object.freeze({
  applicationDate: 'applicationDate',
  company: 'company',
});

// Builds the Mongo filter, sort and pagination for the list endpoint.
// Every filter starts with userId, which is what isolates users' data.
export const buildApplicationQuery = (userId, { page, limit, search, status, jobType, sortBy, order }) => {
  const filter = { userId };

  if (status) filter.status = status;
  if (jobType) filter.jobType = jobType;

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: pattern }, { position: pattern }];
  }

  const direction = order === 'asc' ? 1 : -1;
  const sort = { [SORT_FIELD_MAP[sortBy]]: direction, _id: direction };

  return {
    filter,
    sort,
    skip: (page - 1) * limit,
    limit,
  };
};
