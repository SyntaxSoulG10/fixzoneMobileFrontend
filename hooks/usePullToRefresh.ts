import { useCallback, useState } from 'react';

/**
 * State for a pull-to-refresh control. `refreshing` is true only while a
 * user-initiated refresh runs, so background refetches don't show the spinner.
 *
 *   const { refreshing, onRefresh } = usePullToRefresh(() => query.refetch());
 *   <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} />
 */
export function usePullToRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  return { refreshing, onRefresh };
}
