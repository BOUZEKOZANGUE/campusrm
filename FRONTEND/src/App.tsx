import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/layouts/AppShell';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { RoleRoute } from '@/routes/RoleRoute';
import { LandingPage } from '@/pages/marketing/LandingPage';
import { ChangePasswordPage } from '@/pages/account/ChangePasswordPage';
import { NotFoundPage } from '@/pages/errors/NotFoundPage';
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage';
import { StudentDashboard } from '@/pages/dashboard/StudentDashboard';
import { FacultyDashboard } from '@/pages/dashboard/FacultyDashboard';
import { AdminDashboard } from '@/pages/dashboard/AdminDashboard';
import { LibrarianDashboard } from '@/pages/dashboard/LibrarianDashboard';
import { LabManagerDashboard } from '@/pages/dashboard/LabManagerDashboard';
import { EquipmentManagerDashboard } from '@/pages/dashboard/EquipmentManagerDashboard';
import { BusManagerDashboard } from '@/pages/dashboard/BusManagerDashboard';
import { ManageUsersPage } from '@/pages/admin/ManageUsersPage';
import { InstitutionalRegistryPage } from '@/pages/admin/InstitutionalRegistryPage';
import { AuditLogPage } from '@/pages/admin/AuditLogPage';
import { ReportsPage } from '@/pages/admin/ReportsPage';
import { CataloguePage } from '@/pages/library/CataloguePage';
import { BookDetailPage } from '@/pages/library/BookDetailPage';
import { MyBooksPage } from '@/pages/library/MyBooksPage';
import { MyBookRequestsPage } from '@/pages/library/MyBookRequestsPage';
import { LibraryApprovalsPage } from '@/pages/library/LibraryApprovalsPage';
import { LibraryReturnsPage } from '@/pages/library/LibraryReturnsPage';
import { LibraryUsersPage } from '@/pages/library/LibraryUsersPage';
import { ManageBooksPage } from '@/pages/library/ManageBooksPage';
import { CirculationReportPage } from '@/pages/library/CirculationReportPage';
import { LabsListPage } from '@/pages/labs/LabsListPage';
import { LabDetailPage } from '@/pages/labs/LabDetailPage';
import { MyLabBookingsPage } from '@/pages/labs/MyLabBookingsPage';
import { LabApprovalsPage } from '@/pages/labs/LabApprovalsPage';
import { LabUtilizationReportPage } from '@/pages/labs/LabUtilizationReportPage';
import { EquipmentListPage } from '@/pages/equipment/EquipmentListPage';
import { EquipmentDetailPage } from '@/pages/equipment/EquipmentDetailPage';
import { MyEquipmentBookingsPage } from '@/pages/equipment/MyEquipmentBookingsPage';
import { EquipmentApprovalsPage } from '@/pages/equipment/EquipmentApprovalsPage';
import { MyEquipmentPage } from '@/pages/equipment/MyEquipmentPage';
import { EquipmentReturnsPage } from '@/pages/equipment/EquipmentReturnsPage';
import { EquipmentUsersPage } from '@/pages/equipment/EquipmentUsersPage';
import { EquipmentUsageReportPage } from '@/pages/equipment/EquipmentUsageReportPage';
import { SubjectsPage } from '@/pages/academics/SubjectsPage';
import { SubjectDetailPage } from '@/pages/academics/SubjectDetailPage';
import { AttendanceReportPage } from '@/pages/academics/AttendanceReportPage';
import { BusAvailabilityPage } from '@/pages/bus/BusAvailabilityPage';
import { MyBusBookingsPage } from '@/pages/bus/MyBusBookingsPage';
import { BusFleetPage } from '@/pages/bus/BusFleetPage';
import { BusRoutesPage } from '@/pages/bus/BusRoutesPage';
import { BusTripsPage } from '@/pages/bus/BusTripsPage';
import { BusOccupancyReportPage } from '@/pages/bus/BusOccupancyReportPage';
import { BusTripRequestPage } from '@/pages/bus/BusTripRequestPage';
import { BusTripRequestsManagePage } from '@/pages/bus/BusTripRequestsManagePage';
import { useAuthStore } from '@/store/auth';
import { ROLE_HOME } from '@/constants/roles';

function HomeRedirect() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.user?.role);

  if (isAuthenticated && role) {
    return <Navigate to={ROLE_HOME[role]} replace />;
  }
  return <LandingPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/403" element={<ForbiddenPage />} />
      {/* /login and /register no longer exist as standalone pages — sign in/register
          happens via a modal on the landing page. These just route any old links/bookmarks
          back there with the right tab pre-opened. */}
      <Route path="/login" element={<Navigate to="/" state={{ openAuth: 'login' }} replace />} />
      <Route path="/register" element={<Navigate to="/" state={{ openAuth: 'register' }} replace />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/change-password" element={<ChangePasswordPage />} />

          <Route element={<RoleRoute allow={['STUDENT']} />}>
            <Route path="/dashboard/student" element={<StudentDashboard />} />
          </Route>
          <Route element={<RoleRoute allow={['FACULTY', 'STAFF']} />}>
            <Route path="/dashboard/faculty" element={<FacultyDashboard />} />
          </Route>
          <Route element={<RoleRoute allow={['ADMIN']} />}>
            <Route path="/dashboard/admin"  element={<AdminDashboard />} />
            <Route path="/admin/users"      element={<ManageUsersPage />} />
            <Route path="/admin/registry"   element={<InstitutionalRegistryPage />} />
            <Route path="/admin/audit-log"  element={<AuditLogPage />} />
            <Route path="/reports"          element={<ReportsPage />} />
          </Route>
          <Route element={<RoleRoute allow={['LIBRARIAN']} />}>
            <Route path="/dashboard/library" element={<LibrarianDashboard />} />
          </Route>
          <Route element={<RoleRoute allow={['LAB_MANAGER']} />}>
            <Route path="/dashboard/lab-manager" element={<LabManagerDashboard />} />
          </Route>
          <Route element={<RoleRoute allow={['EQUIPMENT_MANAGER']} />}>
            <Route path="/dashboard/equipment-manager" element={<EquipmentManagerDashboard />} />
          </Route>
          <Route element={<RoleRoute allow={['BUS_MANAGER']} />}>
            <Route path="/dashboard/bus-manager" element={<BusManagerDashboard />} />
          </Route>
          <Route path="/library" element={<CataloguePage />} />
          <Route path="/library/my-books" element={<MyBooksPage />} />
          <Route path="/library/requests/me" element={<MyBookRequestsPage />} />
          <Route element={<RoleRoute allow={['LIBRARIAN', 'ADMIN']} />}>
            <Route path="/library/approvals" element={<LibraryApprovalsPage />} />
            <Route path="/library/returns" element={<LibraryReturnsPage />} />
            <Route path="/library/users" element={<LibraryUsersPage />} />
            <Route path="/library/reports" element={<CirculationReportPage />} />
          </Route>
          <Route element={<RoleRoute allow={['LIBRARIAN']} />}>
            <Route path="/library/manage" element={<ManageBooksPage />} />
          </Route>
          <Route path="/library/:id" element={<BookDetailPage />} />

          <Route path="/labs" element={<LabsListPage />} />
          <Route path="/labs/bookings/me" element={<MyLabBookingsPage />} />
          <Route element={<RoleRoute allow={['LAB_MANAGER', 'ADMIN']} />}>
            <Route path="/labs/approvals" element={<LabApprovalsPage />} />
            <Route path="/labs/reports" element={<LabUtilizationReportPage />} />
          </Route>
          <Route path="/labs/:id" element={<LabDetailPage />} />

          <Route path="/equipment" element={<EquipmentListPage />} />
          <Route path="/equipment/bookings/me" element={<MyEquipmentBookingsPage />} />
          <Route path="/equipment/my-checkouts" element={<MyEquipmentPage />} />
          <Route element={<RoleRoute allow={['EQUIPMENT_MANAGER', 'ADMIN']} />}>
            <Route path="/equipment/approvals" element={<EquipmentApprovalsPage />} />
            <Route path="/equipment/returns" element={<EquipmentReturnsPage />} />
            <Route path="/equipment/users" element={<EquipmentUsersPage />} />
            <Route path="/equipment/reports/usage" element={<EquipmentUsageReportPage />} />
          </Route>
          <Route path="/equipment/:id" element={<EquipmentDetailPage />} />

          <Route path="/academics" element={<SubjectsPage />} />
          <Route element={<RoleRoute allow={['FACULTY', 'ADMIN']} />}>
            <Route path="/academics/attendance-report" element={<AttendanceReportPage />} />
          </Route>
          <Route path="/academics/subjects/:id" element={<SubjectDetailPage />} />

          <Route element={<RoleRoute allow={['FACULTY', 'BUS_MANAGER']} />}>
            <Route path="/bus" element={<BusAvailabilityPage />} />
            <Route path="/bus/bookings/me" element={<MyBusBookingsPage />} />
          </Route>
          <Route element={<RoleRoute allow={['FACULTY']} />}>
            <Route path="/bus/requests" element={<BusTripRequestPage />} />
          </Route>
          <Route element={<RoleRoute allow={['BUS_MANAGER', 'ADMIN']} />}>
            <Route path="/bus/fleet" element={<BusFleetPage />} />
            <Route path="/bus/routes" element={<BusRoutesPage />} />
            <Route path="/bus/trips" element={<BusTripsPage />} />
            <Route path="/bus/reports/occupancy" element={<BusOccupancyReportPage />} />
          </Route>
          <Route element={<RoleRoute allow={['BUS_MANAGER']} />}>
            <Route path="/bus/requests/manage" element={<BusTripRequestsManagePage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
