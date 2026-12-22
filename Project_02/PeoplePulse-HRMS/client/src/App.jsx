import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';
import { PageSkeleton } from './components/ui';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import { ForgotPassword, ResetPassword } from './pages/auth/Recovery';
import DashboardRouter from './pages/dashboards/DashboardRouter';
import EmployeeList from './pages/employees/EmployeeList';
import EmployeeForm from './pages/employees/EmployeeForm';
import EmployeeProfile from './pages/employees/EmployeeProfile';
import Departments from './pages/employees/Departments';
import MyAttendance from './pages/attendance/MyAttendance';
import AttendanceManagement from './pages/attendance/AttendanceManagement';
import AttendanceReports from './pages/attendance/AttendanceReports';
import { ApplyLeave, LeaveHistory, LeaveBalance } from './pages/leaves/MyLeaves';
import LeaveManagement from './pages/leaves/LeaveManagement';
import PayrollManagement from './pages/payroll/PayrollManagement';
import MyPayroll from './pages/payroll/MyPayroll';
import SalarySlip from './pages/payroll/SalarySlip';
import Analytics from './pages/misc/Analytics';
import Notifications from './pages/misc/Notifications';
import Settings from './pages/misc/Settings';
import NotFound from './pages/misc/NotFound';

function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8"><PageSkeleton /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}
function Public({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

const A = ['ADMIN']; const M = ['MANAGER']; const EM = ['EMPLOYEE', 'MANAGER'];
const guard = (roles, el) => <Protected roles={roles}>{el}</Protected>;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Public><Login /></Public>} />
      <Route path="/register" element={<Public><Register /></Public>} />
      <Route path="/forgot-password" element={<Public><ForgotPassword /></Public>} />
      <Route path="/reset-password/:token" element={<Public><ResetPassword /></Public>} />

      <Route element={<Protected><AppLayout /></Protected>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardRouter />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/profile" element={<EmployeeProfile me />} />

        {/* Admin / HR */}
        <Route path="/employees" element={guard(A, <EmployeeList />)} />
        <Route path="/employees/new" element={guard(A, <EmployeeForm />)} />
        <Route path="/employees/:id" element={guard(A, <EmployeeProfile />)} />
        <Route path="/employees/:id/edit" element={guard(A, <EmployeeForm />)} />
        <Route path="/departments" element={guard(A, <Departments />)} />
        <Route path="/attendance" element={guard(A, <AttendanceManagement />)} />
        <Route path="/attendance/reports" element={guard(A, <AttendanceReports />)} />
        <Route path="/leaves" element={guard(A, <LeaveManagement />)} />
        <Route path="/payroll" element={guard(A, <PayrollManagement />)} />
        <Route path="/analytics" element={guard(A, <Analytics />)} />

        {/* Manager */}
        <Route path="/team" element={guard(M, <EmployeeList team />)} />
        <Route path="/team/:id" element={guard(M, <EmployeeProfile team />)} />
        <Route path="/team-attendance" element={guard(M, <AttendanceManagement team />)} />
        <Route path="/team-reports" element={guard(M, <AttendanceReports team />)} />
        <Route path="/leave-approvals" element={guard(M, <LeaveManagement team />)} />

        {/* Personal (employees and managers) */}
        <Route path="/my-attendance" element={guard(EM, <MyAttendance />)} />
        <Route path="/leave/apply" element={guard(EM, <ApplyLeave />)} />
        <Route path="/leave/history" element={guard(EM, <LeaveHistory />)} />
        <Route path="/leave/balance" element={guard(EM, <LeaveBalance />)} />
        <Route path="/my-payroll" element={guard(EM, <MyPayroll />)} />
        <Route path="/salary-slip/:id" element={<SalarySlip />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
