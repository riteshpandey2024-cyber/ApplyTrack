import { listApplications } from '../services/applicationService';
import { useFetch } from './useFetch';

// `params` are the list query parameters. Their JSON form is the cache key.
export const useApplications = (params) =>
  useFetch(() => listApplications(params), JSON.stringify(params));
