import { getDashboardStats } from '../services/dashboardService';
import { toActivityBuckets } from '../utils/activity';
import { useFetch } from './useFetch';

// One request. The stats response already includes every application's weekly count and the
// recent and upcoming lists, so nothing is sampled on the client.
const loadDashboard = async () => {
  const stats = await getDashboardStats();
  return {
    stats,
    activity: toActivityBuckets(stats.weeklyActivity),
  };
};

export const useDashboard = () => useFetch(loadDashboard, 'dashboard');
