import { cn } from '@/utils/cn';

interface ProgressBarProps {
  /** 0-100. Values outside this range are clamped. */
  percent: number;
  color?: 'primary' | 'green' | 'yellow' | 'red';
  label?: string;
  valueLabel?: string;
}

const PROGRESS_COLORS: Record<NonNullable<ProgressBarProps['color']>, string> = {
  primary: 'bg-primary-600',
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
  red: 'bg-red-500',
};

/** A single labeled progress bar (e.g. % syllabus covered). */
export function ProgressBar({ percent, color = 'primary', label, valueLabel }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <div className="flex flex-col gap-1.5">
      {(label || valueLabel) && (
        <div className="flex items-center justify-between text-sm">
          {label && <span className="font-medium text-gray-700">{label}</span>}
          {valueLabel && <span className="text-gray-500">{valueLabel}</span>}
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div className={cn('h-full rounded-full transition-all', PROGRESS_COLORS[color])} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}

export interface HorizontalBarDatum {
  label: string;
  value: number;
  /** Defaults to 100. */
  max?: number;
  color?: ProgressBarProps['color'];
  valueLabel?: string;
}

interface HorizontalBarChartProps {
  data: HorizontalBarDatum[];
}

/** A simple list of labeled horizontal bars, e.g. per-student attendance % or per-component marks. */
export function HorizontalBarChart({ data }: HorizontalBarChartProps) {
  return (
    <div className="flex flex-col gap-3">
      {data.map((d) => {
        const max = d.max ?? 100;
        const percent = max > 0 ? (d.value / max) * 100 : 0;
        return (
          <ProgressBar
            key={d.label}
            percent={percent}
            color={d.color}
            label={d.label}
            valueLabel={d.valueLabel ?? `${Math.round(d.value * 100) / 100}${d.max ? ` / ${d.max}` : '%'}`}
          />
        );
      })}
    </div>
  );
}
