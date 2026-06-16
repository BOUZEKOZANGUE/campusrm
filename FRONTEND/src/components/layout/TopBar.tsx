import { Icon } from '@/components/ui';
import { NotificationsBell } from './NotificationsBell';
import { ProfileMenu } from './ProfileMenu';

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-gray-200 bg-white px-4 sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        className="rounded-md p-2 text-gray-500 hover:bg-gray-100 lg:hidden"
        aria-label="Open navigation"
      >
        <Icon name="menu" />
      </button>

      <div className="relative max-w-md flex-1">
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
        />
        <input
          type="search"
          placeholder="Search (coming soon)"
          disabled
          title="Search is not available yet"
          className="block w-full rounded-md border-0 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-500 ring-1 ring-inset ring-gray-200 placeholder:text-gray-400"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <NotificationsBell />
        <ProfileMenu />
      </div>
    </header>
  );
}
