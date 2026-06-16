import { useQuery } from '@tanstack/react-query';
import { getStudentStats } from '@/api/student';
import { getLabs, getMyLabBookings } from '@/api/labs';
import { getMyEquipmentBookings } from '@/api/equipment';
import { getMyBorrowedBooks } from '@/api/library';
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

export function StudentDashboard() {
  const user = useAuthStore((state) => state.user);

  const statsQuery = useQuery({ queryKey: ['student', 'stats'], queryFn: getStudentStats });
  const bookingsQuery = useQuery({
    queryKey: ['labs', 'bookings', 'me'],
    queryFn: getMyLabBookings,
    refetchInterval: POLL_INTERVAL_MS,
  });
  const equipmentQuery = useQuery({
    queryKey: ['equipment', 'bookings', 'me'],
    queryFn: getMyEquipmentBookings,
    refetchInterval: POLL_INTERVAL_MS,
  });
  const booksQuery = useQuery({
    queryKey: ['library', 'my-books'],
    queryFn: getMyBorrowedBooks,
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
  const upcomingBookings = bookings
    ?.filter((b) => new Date(b.endTime) >= new Date() && b.status !== 'CANCELLED' && b.status !== 'REJECTED')
    .slice(0, 5);
  const todaysBookings = bookings?.filter(
    (b) => isToday(b.startTime) && b.status !== 'CANCELLED' && b.status !== 'REJECTED'
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Student Dashboard</h1>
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
          <StatCard label="Active Bookings" value={stats?.activeBookings ?? 0} icon="beaker" accent="primary" />
          <StatCard label="Borrowed Books" value={stats?.borrowedBooks ?? 0} icon="book" accent="green" />
          <StatCard label="Overdue Items" value={stats?.overdueItems ?? 0} icon="exclamation" accent="red" />
          <StatCard label="Notifications" value={stats?.unreadNotifications ?? 0} icon="bell" accent="gray" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <DashboardCard title="Today's Bookings">
            <QueryList
              isLoading={bookingsQuery.isLoading}
              isError={bookingsQuery.isError}
              error={bookingsQuery.error}
              data={todaysBookings}
              onRetry={() => void bookingsQuery.refetch()}
              emptyTitle="No bookings today"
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

          <DashboardCard title="Borrowed Books">
            <QueryList
              isLoading={booksQuery.isLoading}
              isError={booksQuery.isError}
              error={booksQuery.error}
              data={booksQuery.data?.data}
              onRetry={() => void booksQuery.refetch()}
              emptyTitle="No borrowed books"
              emptyDescription="Books you check out from the library will appear here."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.map((loan) => (
                    <li key={loan.transactionId} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{loan.book?.name ?? 'Unknown title'}</p>
                        <p className="text-gray-500">Due {formatDateTime(loan.dueDate)}</p>
                      </div>
                      <Badge color={loan.isOverdue ? 'red' : 'blue'}>{loan.isOverdue ? 'Overdue' : loan.status}</Badge>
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
              <QuickActionLink to="/library" icon="book" label="Library" />
              <QuickActionLink to="/transport" icon="bus" label="Transport" />
            </div>
          </DashboardCard>

          <DashboardCard title="Equipment Requests">
            <QueryList
              isLoading={equipmentQuery.isLoading}
              isError={equipmentQuery.isError}
              error={equipmentQuery.error}
              data={equipmentQuery.data?.data}
              onRetry={() => void equipmentQuery.refetch()}
              emptyTitle="No equipment requests"
              emptyDescription="Equipment you check out will appear here."
            >
              {(items) => (
                <ul className="divide-y divide-gray-100">
                  {items.slice(0, 5).map((booking) => (
                    <li key={booking._id} className="flex items-center justify-between gap-4 py-2 text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{booking.resource?.name ?? 'Unknown item'}</p>
                        <p className="text-gray-500">{formatDateTime(booking.startTime)}</p>
                      </div>
                      <Badge color={BOOKING_STATUS_COLOR[booking.status]}>{booking.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </QueryList>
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
