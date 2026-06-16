import { NavLink } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { NAV_CONFIG } from '@/config/navigation';
import { Icon } from '@/components/ui';
import { cn } from '@/utils/cn';
import { useBadgeCounts } from '@/hooks/useBadgeCounts';
import type { BadgeCounts } from '@/api/admin';

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

function NavBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold leading-none text-white">
      {count > 99 ? '99+' : count}
    </span>
  );
}

export function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const role = useAuthStore((state) => state.user?.role);
  const items = role ? NAV_CONFIG[role] : [];
  const counts: BadgeCounts = useBadgeCounts();

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-white shadow-sm ring-1 ring-gray-200 transition-transform duration-200 ease-in-out',
          'lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center gap-2 px-6">
          <span className="text-lg font-bold text-primary-700">CampusRM</span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {items.map((item) => {
            const badgeCount = item.badgeKey ? ((counts as Record<string, number>)[item.badgeKey] ?? 0) : 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  )
                }
              >
                <Icon name={item.icon} className="h-5 w-5 shrink-0" />
                <span className="flex-1">{item.label}</span>
                <NavBadge count={badgeCount} />
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
