import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { unwrap } from '@/lib/api';
import { getAnalytics } from '@/modules/insight/api';
import type { DateRangeFilter } from '@/types';

export function useAnalytics(projectId: string, dateRange: DateRangeFilter) {
  const query = useQuery({
    queryKey: ['project', projectId, 'analytics', dateRange],
    queryFn: () => unwrap(getAnalytics(projectId, dateRange)),
    // As before, the last figures stay on screen while a new date range loads.
    placeholderData: keepPreviousData,
  });

  return { data: query.data ?? null, isLoading: query.isFetching };
}
