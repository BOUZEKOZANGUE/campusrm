import { Link } from 'react-router-dom';
import { Icon, type IconName } from '@/components/ui';

interface QuickActionLinkProps {
  to: string;
  icon: IconName;
  label: string;
}

/** Sidebar-style link used inside "Quick Actions" dashboard cards. */
export function QuickActionLink({ to, icon, label }: QuickActionLinkProps) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-gray-700 ring-1 ring-inset ring-gray-300 transition-colors hover:bg-gray-50"
    >
      <Icon name={icon} className="h-4 w-4 text-gray-400" />
      {label}
    </Link>
  );
}
