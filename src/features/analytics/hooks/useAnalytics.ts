import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '../analytics.api';
import { useLanguageStore } from '../../../store/useLanguageStore';
import type { AnalyticsDateRange } from '../analytics.types';

/** Query keys for all analytics tabs and date ranges (1-minute staleTime). */
export const ANALYTICS_QUERY_KEYS = {
  overview: (range: AnalyticsDateRange) => ['analytics', 'overview', range] as const,
  userGrowth: (range: AnalyticsDateRange) => ['analytics', 'user-growth', range] as const,
  bookingTrends: (range: AnalyticsDateRange) => ['analytics', 'booking-trends', range] as const,
  revenue: (range: AnalyticsDateRange) => ['analytics', 'revenue', range] as const,
  providerPerformance: () => ['analytics', 'provider-performance'] as const,
  engagement: (range: AnalyticsDateRange) => ['analytics', 'engagement', range] as const,
};

export const useAnalyticsOverviewQuery = (range: AnalyticsDateRange = '30d') => {
  const lang = useLanguageStore((s) => s.lang);
  return useQuery({
    queryKey: [...ANALYTICS_QUERY_KEYS.overview(range), lang],
    queryFn: () => analyticsApi.getOverview(range),
    staleTime: 60000,
  });
};

export const useUserGrowthQuery = (range: AnalyticsDateRange = '30d') => {
  const lang = useLanguageStore((s) => s.lang);
  return useQuery({
    queryKey: [...ANALYTICS_QUERY_KEYS.userGrowth(range), lang],
    queryFn: () => analyticsApi.getUserGrowth(range),
    staleTime: 60000,
  });
};

export const useBookingTrendsQuery = (range: AnalyticsDateRange = '30d') => {
  const lang = useLanguageStore((s) => s.lang);
  return useQuery({
    queryKey: [...ANALYTICS_QUERY_KEYS.bookingTrends(range), lang],
    queryFn: () => analyticsApi.getBookingTrends(range),
    staleTime: 60000,
  });
};

export const useRevenuePerformanceQuery = (range: AnalyticsDateRange = '30d') => {
  const lang = useLanguageStore((s) => s.lang);
  return useQuery({
    queryKey: [...ANALYTICS_QUERY_KEYS.revenue(range), lang],
    queryFn: () => analyticsApi.getRevenuePerformance(range),
    staleTime: 60000,
  });
};

export const useProviderPerformanceQuery = () => {
  const lang = useLanguageStore((s) => s.lang);
  return useQuery({
    queryKey: [...ANALYTICS_QUERY_KEYS.providerPerformance(), lang],
    queryFn: () => analyticsApi.getProviderPerformance(),
    staleTime: 60000,
  });
};

export const usePlatformEngagementQuery = (range: AnalyticsDateRange = '30d') => {
  const lang = useLanguageStore((s) => s.lang);
  return useQuery({
    queryKey: [...ANALYTICS_QUERY_KEYS.engagement(range), lang],
    queryFn: () => analyticsApi.getPlatformEngagement(range),
    staleTime: 60000,
  });
};
