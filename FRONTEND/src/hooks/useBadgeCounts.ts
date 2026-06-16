import { useQuery } from '@tanstack/react-query';
import { getBadgeCounts, type BadgeCounts } from '@/api/admin';
import { useAuthStore } from '@/store/auth';

const BADGE_ROLES = ['ADMIN', 'LAB_MANAGER', 'EQUIPMENT_MANAGER'] as const;

/**
 * Polls the badge-counts endpoint every 30 seconds for roles that have
 * pending-approval workflows. Returns an empty object for all other roles.
 */
export function useBadgeCounts(): BadgeCounts {
  const role = useAuthStore((s) => s.user?.role);
  const enabled = !!role && (BADGE_ROLES as readonly string[]).includes(role);

  const { data } = useQuery({
    queryKey: ['badge-counts', role],
    queryFn: getBadgeCounts,
    enabled,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    staleTime: 20_000,
  });

  return data?.data ?? {};
}
