import { useMutation, useQuery, useQueryClient, QueryClient } from '@tanstack/react-query';
import { notificationService, NotificationDTO } from '../services/notificationService';
import { queryKeys } from '../services/queryKeys';
import { useAuth } from '../context/auth_context';
import { queryClient as sharedQueryClient } from '../services/queryClient';

/** Parses backend timestamps, which may lack a timezone (treated as UTC). */
export function parseNotificationDate(dateStr: string): number {
  if (!dateStr) return 0;
  let isoStr = dateStr.replace(' ', 'T');
  if (!isoStr.endsWith('Z') && !isoStr.includes('+')) {
    isoStr += 'Z';
  }
  const time = new Date(isoStr).getTime();
  if (!isNaN(time)) return time;
  const fallback = new Date(dateStr).getTime();
  return isNaN(fallback) ? 0 : fallback;
}

/** De-duplicates by id and sorts newest first. */
function normalize(list: NotificationDTO[] | undefined): NotificationDTO[] {
  const unique = new Map<string, NotificationDTO>();
  (list || []).forEach(item => {
    if (item && item.id) unique.set(item.id, item);
  });
  return Array.from(unique.values()).sort(
    (a, b) => parseNotificationDate(b.createdAt) - parseNotificationDate(a.createdAt)
  );
}

interface InboxOptions {
  refetchInterval?: number | false;
}

export function useInboxNotifications({ refetchInterval = false }: InboxOptions = {}) {
  const { isAuthenticated, user } = useAuth();
  return useQuery({
    queryKey: queryKeys.notifications.inbox,
    queryFn: async () => normalize(await notificationService.getNotifications({ skipCache: true })),
    enabled: isAuthenticated && !!user?.userId,
    refetchInterval,
  });
}

export function useArchivedNotifications() {
  const { isAuthenticated, user } = useAuth();
  return useQuery({
    queryKey: queryKeys.notifications.archived,
    queryFn: async () => normalize(await notificationService.getArchivedNotifications()),
    enabled: isAuthenticated && !!user?.userId,
  });
}

export function useHasUnreadNotifications(): boolean {
  const { data } = useInboxNotifications();
  return !!data?.some(n => !n.isRead);
}

/** Ask for a fresh notifications fetch now (e.g. right after an action that creates one). */
export function refreshNotifications(client: QueryClient = sharedQueryClient) {
  return client.invalidateQueries({ queryKey: queryKeys.notifications.all });
}

// ---- Mutations (optimistic, rolled back on error) ----

type Lists = { inbox?: NotificationDTO[]; archived?: NotificationDTO[] };

function useOptimisticNotificationMutation<TVars>(
  mutationFn: (vars: TVars) => Promise<unknown>,
  update: (lists: Required<Lists>, vars: TVars) => Lists
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onMutate: async (vars: TVars) => {
      await client.cancelQueries({ queryKey: queryKeys.notifications.all });
      const previous: Lists = {
        inbox: client.getQueryData<NotificationDTO[]>(queryKeys.notifications.inbox),
        archived: client.getQueryData<NotificationDTO[]>(queryKeys.notifications.archived),
      };
      const next = update({ inbox: previous.inbox ?? [], archived: previous.archived ?? [] }, vars);
      if (next.inbox) client.setQueryData(queryKeys.notifications.inbox, next.inbox);
      if (next.archived) client.setQueryData(queryKeys.notifications.archived, next.archived);
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous.inbox) client.setQueryData(queryKeys.notifications.inbox, context.previous.inbox);
      if (context?.previous.archived) client.setQueryData(queryKeys.notifications.archived, context.previous.archived);
    },
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.notifications.all }),
  });
}

export function useMarkNotificationRead() {
  return useOptimisticNotificationMutation(
    (id: string) => notificationService.markAsRead(id),
    ({ inbox }, id) => ({ inbox: inbox.map(n => (n.id === id ? { ...n, isRead: true } : n)) })
  );
}

export function useMarkAllNotificationsRead() {
  return useOptimisticNotificationMutation(
    (_: void) => notificationService.markAllAsRead(),
    ({ inbox }) => ({ inbox: inbox.map(n => ({ ...n, isRead: true })) })
  );
}

export function useArchiveNotification() {
  return useOptimisticNotificationMutation(
    (id: string) => notificationService.archiveNotification(id),
    ({ inbox, archived }, id) => {
      const target = inbox.find(n => n.id === id);
      if (!target) return {};
      return {
        inbox: inbox.filter(n => n.id !== id),
        archived: [{ ...target, isArchived: true }, ...archived.filter(n => n.id !== id)],
      };
    }
  );
}

export function useRestoreNotification() {
  return useOptimisticNotificationMutation(
    (id: string) => notificationService.unarchiveNotification(id),
    ({ inbox, archived }, id) => {
      const target = archived.find(n => n.id === id);
      if (!target) return {};
      return {
        archived: archived.filter(n => n.id !== id),
        inbox: [{ ...target, isArchived: false }, ...inbox.filter(n => n.id !== id)],
      };
    }
  );
}

export function useDeleteNotification() {
  return useOptimisticNotificationMutation(
    (id: string) => notificationService.deleteNotification(id),
    ({ inbox, archived }, id) => ({
      inbox: inbox.filter(n => n.id !== id),
      archived: archived.filter(n => n.id !== id),
    })
  );
}
