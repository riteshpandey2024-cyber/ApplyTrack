import { getApplication } from '../services/applicationService';
import { useFetch } from './useFetch';

export const useApplication = (id) => useFetch(() => getApplication(id), `application:${id}`);
