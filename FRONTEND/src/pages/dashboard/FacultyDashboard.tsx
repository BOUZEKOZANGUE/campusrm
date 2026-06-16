import { useQuery } from '@tanstack/react-query';
import { getFacultyStats } from '@/api/faculty';
import { getLabs, getMyLabBookings } from '@/api/labs';
import { getNotifications } from '@/api/notifications';
import { POLL_INTERVAL_MS } from '@/lib/queryClient';
import { Badge, Spinner, ErrorState, StatCard } from '@/components/ui';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { QueryList } from '@/components/dashboard/QueryList';
import { QuickActionLink } from '@/components/dashboard/QuickActionLink';
import { useAuthStore } from '@/store/auth';
import { ApiError } from '@/types/api';
import { formatDateTime } from '@/utils/date';
import { BOOKING_STATUS_COLOR, RESOURCE_STATUS_COLOR, isToday } from '@/utils/status';

export function FacultyDashboard() {
  const user = useAuthStore((state) => state.user);

  const statsQuery = useQuery({ queryKey: ['faculty', 'stats'], queryFn: getFacultyStats });
  const bookingsQuery = useQuery({
    queryKey: ['labs', 'bookings', 'me'],
    queryFn: getMyLabBookings,
    refetchInterval: POLL_INTERVAL_MS,
  });
  const labsQuery = useQuery({ queryKey: ['labs'], queryFn: getLabs, refetchInterval: POLL_INTERVAL_MS });
  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: getNotifications,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const stats = statsQuery.data?.data;
  const bookings = bookingsQuery.data?.data;
  const todaysSchedule = bookings?.filter((b) => isToday(b.startTime) && b.status !== 'CANCELLED' && b.status !== 'REJECTED');
  const upcomingBookings = bookings
    ?.filter((b) => !isToday(b.startTime) && new Date(b.startTime) > new Date() && b.status !== 'CANCELLED' && b.status !== 'REJECTED')
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Faculty Dashboard</h1>
        <p className="text-sm text-gray-500">Welcome back, {user?.fullName}.</p>
      </div>

      {statsQuery.isLoading ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : statsQuery.isError ? (
        <ErrorState
          message={statsQuery.error instanceof ApiError ? statsQuery.error.message : 'Unable to load your stats.'}
          onRetry={() => void statsQuery.refetch()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Classes Today" value={stats?.classesToday ?? 0} icon="clipboard" accent="primary" />
          <StatCard label="Pending Grading" value={stats?.pendingGrading ?? 0} icon="chart" accent="yellow" />
          <StatCard label="Upcoming Bookings" value={stats?.upcomingBookings ?? 0} icon="beaker" accent="green" />
          <StatCard label="Notifications" value={stats?.unreadNotifications ?? 0} icon="bell" accent="gray" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <DashboardCard title="Today's Schedule">
            <QueryList
              isLoading={bookingsQuery.isLoading}
              isError={bookingsQuery.isError}
              error={bookingsQuery.error}
              data={todaysSchedule}
              onRetry={() => void bookingsQuery.refetch()}
              emptyTitle="No sessions today"
              emptyDescription="You have no labs or rooms booked for today."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.map((booking) => (
                    <li key={booking._id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{booking.resource?.name ?? 'Unknown resource'}</p>
                        <p className="text-gray-500">
                          {formatDateTime(booking.startTime)} – {formatDateTime(booking.endTime)}
                        </p>
                      </div>
                      <Badge color={BOOKING_STATUS_COLOR[booking.status]}>{booking.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </QueryList>
          </DashboardCard>

          <DashboardCard title="Upcoming Bookings">
            <QueryList
              isLoading={bookingsQuery.isLoading}
              isError={bookingsQuery.isError}
              error={bookingsQuery.error}
              data={upcomingBookings}
              onRetry={() => void bookingsQuery.refetch()}
              emptyTitle="No upcoming bookings"
              emptyDescription="Book a lab or room to see it here."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.map((booking) => (
                    <li key={booking._id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{booking.resource?.name ?? 'Unknown resource'}</p>
                        <p className="text-gray-500">{formatDateTime(booking.startTime)}</p>
                      </div>
                      <Badge color={BOOKING_STATUS_COLOR[booking.status]}>{booking.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </QueryList>
          </DashboardCard>
        </div>

        <div className="flex flex-col gap-6">
          <DashboardCard title="Quick Actions">
            <div className="flex flex-col gap-2">
              <QuickActionLink to="/labs" icon="beaker" label="Book a Lab or Room" />
              <QuickActionLink to="/equipment" icon="cpu" label="Request Equipment" />
              <QuickActionLink to="/academics" icon="clipboard" label="Academics & Attendance" />
              <QuickActionLink to="/library" icon="book" label="Library" />
            </div>
          </DashboardCard>

          <DashboardCard title="Lab & Room Availability">
            <QueryList
              isLoading={labsQuery.isLoading}
              isError={labsQuery.isError}
              error={labsQuery.error}
              data={labsQuery.data?.data}
              onRetry={() => void labsQuery.refetch()}
              emptyTitle="No labs configured"
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.slice(0, 6).map((lab) => (
                    <li key={lab._id} className="flex items-center justify-between gap-4 py-2 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{lab.name}</p>
                        {lab.location && <p className="text-gray-500">{lab.location}</p>}
                      </div>
                      <Badge color={RESOURCE_STATUS_COLOR[lab.status] ?? 'gray'}>{lab.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </QueryList>
          </DashboardCard>

          <DashboardCard title="Notifications">
            <QueryList
              isLoading={notificationsQuery.isLoading}
              isError={notificationsQuery.isError}
              error={notificationsQuery.error}
              data={notificationsQuery.data?.data}
              onRetry={() => void notificationsQuery.refetch()}
              emptyTitle="No notifications"
              emptyDescription="You're all caught up."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.slice(0, 5).map((n) => (
                    <li key={n.id} className="py-2 text-sm">
                      <p className="font-medium text-gray-900">{n.title}</p>
                      <p className="text-gray-500">{n.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </QueryList>
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
