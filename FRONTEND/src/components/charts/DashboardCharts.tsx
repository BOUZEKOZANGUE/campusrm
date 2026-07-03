import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import type {
  BookingsByStatusEntry,
  ResourceStatusEntry,
  ActivityTrendPoint,
  RoleCount,
} from '@/api/admin';
import { ROLE_LABELS } from '@/constants/roles';

const BOOKING_STATUS_COLORS: Record<string, string> = {
  PENDING: '#eab308',
  CONFIRMED: '#2563eb',
  COMPLETED: '#22c55e',
  CANCELLED: '#9ca3af',
  REJECTED: '#ef4444',
  DELAYED: '#f97316',
};

const RESOURCE_STATUS_COLORS: Record<string, string> = {
  AVAILABLE: '#22c55e',
  BOOKED: '#2563eb',
  CHECKED_OUT: '#8b5cf6',
  MAINTENANCE: '#eab308',
  RETIRED: '#9ca3af',
};

const ROLE_PIE_COLORS = ['#2563eb', '#22c55e', '#eab308', '#ef4444', '#8b5cf6', '#f97316', '#06b6d4', '#ec4899'];

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Formats a `YYYY-MM-DD` string as e.g. "Jun 10" without going through Date/timezone conversion. */
function formatDayLabel(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  const monthIndex = Number(month) - 1;
  return `${MONTH_LABELS[monthIndex] ?? month} ${Number(day)}`;
}

function pivotBookingsByStatus(rows: BookingsByStatusEntry[]): Record<string, string | number>[] {
  const grouped = new Map<string, Record<string, string | number>>();
  for (const row of rows) {
    const entry = grouped.get(row.resourceType) ?? { resourceType: row.resourceType };
    entry[row.status] = row.count;
    grouped.set(row.resourceType, entry);
  }
  return Array.from(grouped.values());
}

function pivotResourceStatus(rows: ResourceStatusEntry[]): Record<string, string | number>[] {
  const grouped = new Map<string, Record<string, string | number>>();
  for (const row of rows) {
    const entry = grouped.get(row.type) ?? { type: row.type };
    entry[row.status] = row.count;
    grouped.set(row.type, entry);
  }
  return Array.from(grouped.values());
}

interface ChartEmptyProps {
  message?: string;
}

function ChartEmpty({ message = 'No data yet.' }: ChartEmptyProps) {
  return <p className="py-10 text-center text-sm text-gray-400">{message}</p>;
}

interface BookingsByStatusChartProps {
  data: BookingsByStatusEntry[];
}

/** Stacked bar chart: booking status breakdown per resource type (LAB/EQUIPMENT/BUS/...). */
export function BookingsByStatusChart({ data }: BookingsByStatusChartProps) {
  if (data.length === 0) return <ChartEmpty message="No bookings recorded yet." />;

  const chartData = pivotBookingsByStatus(data);
  const statuses = Array.from(new Set(data.map((row) => row.status)));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
        <XAxis dataKey="resourceType" tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {statuses.map((status) => (
          <Bar
            key={status}
            dataKey={status}
            stackId="bookings"
            fill={BOOKING_STATUS_COLORS[status] ?? '#9ca3af'}
            radius={[2, 2, 0, 0]}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

interface ResourceStatusChartProps {
  data: ResourceStatusEntry[];
}

/** Stacked bar chart: resource availability breakdown per resource type. */
export function ResourceStatusChart({ data }: ResourceStatusChartProps) {
  if (data.length === 0) return <ChartEmpty message="No resources registered yet." />;

  const chartData = pivotResourceStatus(data);
  const statuses = Array.from(new Set(data.map((row) => row.status)));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
        <XAxis dataKey="type" tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {statuses.map((status) => (
          <Bar
            key={status}
            dataKey={status}
            stackId="resources"
            fill={RESOURCE_STATUS_COLORS[status] ?? '#9ca3af'}
            radius={[2, 2, 0, 0]}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

interface ActivityTrendChartProps {
  data: ActivityTrendPoint[];
}

/** Area chart: booking volume per day over the requested trend window. */
export function ActivityTrendChart({ data }: ActivityTrendChartProps) {
  if (data.length === 0) return <ChartEmpty />;

  const chartData = data.map((point) => ({ ...point, label: formatDayLabel(point.date) }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
        <Tooltip />
        <Area type="monotone" dataKey="count" name="Bookings" stroke="#2563eb" strokeWidth={2} fill="url(#activityFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

interface UsersByRolePieChartProps {
  data: RoleCount[];
}

/** Pie chart: active user accounts grouped by role. */
export function UsersByRolePieChart({ data }: UsersByRolePieChartProps) {
  if (data.length === 0) return <ChartEmpty message="No active users yet." />;

  const chartData = data.map((entry) => ({ ...entry, label: ROLE_LABELS[entry.role] ?? entry.role }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="count"
          nameKey="label"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={90}
          paddingAngle={2}
        >
          {chartData.map((entry, index) => (
            <Cell key={entry.role} fill={ROLE_PIE_COLORS[index % ROLE_PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
