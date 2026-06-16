import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface DashboardCardProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Card shell used by dashboard widgets (recent activity, quick actions, etc.). */
export function DashboardCard({ title, action, children, className }: DashboardCardProps) {
  return (
    <div className={cn('rounded-lg bg-white p-5 shadow-sm ring-1 ring-gray-200', className)}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}
