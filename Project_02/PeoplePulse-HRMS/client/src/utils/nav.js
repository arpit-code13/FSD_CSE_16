import { LayoutDashboard, Users, Building2, Clock, CalendarDays, Wallet, Bell, Settings, BarChart3, FileBarChart, UserCircle, CalendarPlus, History, PieChart, CheckSquare, ClipboardList } from 'lucide-react';

const personal = [
  { label: 'My Attendance', to: '/my-attendance', icon: Clock },
  { label: 'Apply for Leave', to: '/leave/apply', icon: CalendarPlus },
  { label: 'My Leave History', to: '/leave/history', icon: History },
  { label: 'My Leave Balance', to: '/leave/balance', icon: PieChart },
  { label: 'My Payroll', to: '/my-payroll', icon: Wallet },
];

export const NAV = {
  ADMIN: [
    { title: 'Overview', items: [{ label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard }, { label: 'Analytics', to: '/analytics', icon: BarChart3 }] },
    { title: 'People', items: [
      { label: 'Employees', to: '/employees', icon: Users }, { label: 'Departments', to: '/departments', icon: Building2 },
      { label: 'Attendance', to: '/attendance', icon: Clock }, { label: 'Attendance Reports', to: '/attendance/reports', icon: FileBarChart },
      { label: 'Leave Management', to: '/leaves', icon: CalendarDays }, { label: 'Payroll', to: '/payroll', icon: Wallet },
    ] },
    { title: 'System', items: [{ label: 'Notifications', to: '/notifications', icon: Bell }, { label: 'Settings', to: '/settings', icon: Settings }] },
  ],
  MANAGER: [
    { title: 'Overview', items: [{ label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard }] },
    { title: 'My Team', items: [
      { label: 'Team Members', to: '/team', icon: Users }, { label: 'Team Attendance', to: '/team-attendance', icon: Clock },
      { label: 'Leave Approvals', to: '/leave-approvals', icon: CheckSquare }, { label: 'Team Reports', to: '/team-reports', icon: ClipboardList },
    ] },
    { title: 'Personal', items: personal },
    { title: 'Account', items: [{ label: 'Notifications', to: '/notifications', icon: Bell }, { label: 'Profile', to: '/profile', icon: UserCircle }, { label: 'Settings', to: '/settings', icon: Settings }] },
  ],
  EMPLOYEE: [
    { title: 'Overview', items: [{ label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard }, { label: 'My Profile', to: '/profile', icon: UserCircle }] },
    { title: 'Work', items: personal },
    { title: 'Account', items: [{ label: 'Notifications', to: '/notifications', icon: Bell }, { label: 'Settings', to: '/settings', icon: Settings }] },
  ],
};

export const ROLE_LABEL = { ADMIN: 'HR Admin', MANAGER: 'Manager', EMPLOYEE: 'Employee' };
