import { Link } from 'react-router-dom';
import { Icon, type IconName } from '@/components/ui';

interface ReportCard {
  title: string;
  description: string;
  to: string;
  icon: IconName;
  color: string;
}

const REPORTS: ReportCard[] = [
  {
    title: 'Library Circulation',
    description: 'Borrowing activity, overdue loans, and return rates across the library catalogue.',
    to: '/library/reports',
    icon: 'book',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    title: 'Lab Utilisation',
    description: 'Lab and room booking rates, peak hours, and approval turnaround times.',
    to: '/labs/reports',
    icon: 'beaker',
    color: 'bg-green-50 text-green-600',
  },
  {
    title: 'Equipment Usage',
    description: 'Checkout frequency, overdue returns, and maintenance history per equipment item.',
    to: '/equipment/reports/usage',
    icon: 'cpu',
    color: 'bg-yellow-50 text-yellow-600',
  },
  {
    title: 'Bus Occupancy',
    description: 'Seat utilisation per route and trip, booking trends, and capacity planning data.',
    to: '/bus/reports/occupancy',
    icon: 'bus',
    color: 'bg-purple-50 text-purple-600',
  },
  {
    title: 'Attendance',
    description: 'Student and faculty attendance summaries per subject and academic period.',
    to: '/academics/attendance-report',
    icon: 'clipboard',
    color: 'bg-orange-50 text-orange-600',
  },
  {
    title: 'Audit Log',
    description: 'Full immutable record of every action performed on the platform.',
    to: '/admin/audit-log',
    icon: 'shield',
    color: 'bg-red-50 text-red-600',
  },
];

export function ReportsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Reports</h1>
        <p className="text-sm text-gray-500">
          Platform-wide analytics and operational reports across all modules.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((report) => (
          <Link
            key={report.to}
            to={report.to}
            className="group flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${report.color}`}>
              <Icon name={report.icon} className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900 group-hover:text-primary-700">
                {report.title}
              </h2>
              <p className="mt-1 text-xs text-gray-500 leading-relaxed">{report.description}</p>
            </div>
            <div className="mt-auto flex items-center gap-1 text-xs font-medium text-primary-600">
              View report
              <Icon name="arrow-right" className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
