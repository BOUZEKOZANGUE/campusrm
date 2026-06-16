import { Icon, type IconName } from '@/components/ui';

interface FeaturePlaceholderProps {
  title: string;
  description?: string;
  icon?: IconName;
}

/** Placeholder for modules that are scoped for a later iteration. */
export function FeaturePlaceholder({ title, description, icon = 'clipboard' }: FeaturePlaceholderProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-600">
        <Icon name={icon} className="h-6 w-6" />
      </div>
      <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
      <p className="max-w-sm text-sm text-gray-500">
        {description ?? 'This module is coming in a future update.'}
      </p>
    </div>
  );
}
