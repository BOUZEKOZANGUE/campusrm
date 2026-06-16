import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { Icon, type IconName } from './Icon';

type Accent = 'primary' | 'green' | 'yellow' | 'red' | 'gray';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: IconName;
  accent?: Accent;
  hint?: string;
}

const ACCENTS: Record<Accent, string> = {
  primary: 'bg-primary-50 text-primary-700',
  green: 'bg-green-50 text-green-700',
  yellow: 'bg-yellow-50 text-yellow-700',
  red: 'bg-red-50 text-red-700',
  gray: 'bg-gray-100 text-gray-700',
};

/** Compact metric card used across role dashboards. */
export function StatCard({ label, value, icon, accent = 'primary', hint }: StatCardProps) {
  return (
    <div className="flex items-center gap-4 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200">
      <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', ACCENTS[accent])}>
        <Icon name={icon} className="h-6 w-6" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-semibold text-gray-900">{value}</p>
        {hint && <p className="text-xs text-gray-400">{hint}</p>}
      </div>
    </div>
  );
}
