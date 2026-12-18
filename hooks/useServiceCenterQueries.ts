import { useMemo } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { serviceCenterService, ServiceCenterDTO } from '../services/serviceCenterService';
import { queryKeys } from '../services/queryKeys';
import { useAuth } from '../context/auth_context';

/** Service centers change rarely; keep them fresh for longer than the default. */
const CENTERS_STALE_TIME_MS = 5 * 60_000;

/** A single page of service centers. */
export function useServiceCenters(page = 0, size = 10) {
  return useQuery({
    queryKey: queryKeys.serviceCenters.list(page, size),
    queryFn: () => serviceCenterService.getAllServiceCenters(page, size),
    select: res => res.content ?? [],
    staleTime: CENTERS_STALE_TIME_MS,
  });
}

/** All service centers, loaded page by page (call `fetchNextPage` for more). */
export function useInfiniteServiceCenters(pageSize: number) {
  const query = useInfiniteQuery({
    queryKey: [...queryKeys.serviceCenters.all, 'infinite', pageSize] as const,
    queryFn: ({ pageParam }) => serviceCenterService.getAllServiceCenters(pageParam, pageSize),
    initialPageParam: 0,
    getNextPageParam: lastPage =>
      lastPage.last || !lastPage.content?.length ? undefined : lastPage.pageNo + 1,
    staleTime: CENTERS_STALE_TIME_MS,
  });

  // Flatten pages, de-duplicating by centerId.
  const centers = useMemo(() => {
    const seen = new Set<string>();
    const list: ServiceCenterDTO[] = [];
    query.data?.pages.forEach(page => {
      (page.content ?? []).forEach(c => {
        if (!seen.has(c.centerId)) {
          seen.add(c.centerId);
          list.push(c);
        }
      });
    });
    return list;
  }, [query.data]);

  return { ...query, centers };
}

export function useNearbyServiceCenters(lat: number | undefined, lng: number | undefined, radius = 15) {
  return useQuery({
    queryKey: queryKeys.serviceCenters.nearby(lat ?? 0, lng ?? 0, radius),
    queryFn: () => serviceCenterService.getNearbyServiceCenters(lat!, lng!, radius, 0, 10),
    select: res => res.content ?? [],
    enabled: lat !== undefined && lng !== undefined,
  });
}

export function useServiceCenter(centerId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.serviceCenters.detail(centerId ?? ''),
    queryFn: () => serviceCenterService.getServiceCenterById(centerId!),
    enabled: !!centerId,
  });
}

/** Centers the signed-in customer has used before. */
export function useTrustedCenters() {
  const { user } = useAuth();
  const userId = user?.userId;
  return useQuery({
    queryKey: queryKeys.serviceCenters.trusted(userId ?? ''),
    queryFn: () => serviceCenterService.getTrustedCenters(userId!),
    enabled: !!userId,
  });
}
