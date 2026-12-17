import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { AiAssistantPage } from '@/features/ai-assistant/AiAssistantPage';
import { AttendancePage } from '@/features/attendance/AttendancePage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { SignUpPage } from '@/features/auth/SignUpPage';
import { CalendarPage } from '@/features/calendar/CalendarPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LogbookPage } from '@/features/logbook/LogbookPage';
import { MoreMenuPage } from '@/features/more/MoreMenuPage';
import { DocumentsPage } from '@/features/more/documents/DocumentsPage';
import { SupervisorsPage } from '@/features/more/supervisors/SupervisorsPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { WelcomePage } from '@/features/onboarding/WelcomePage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { TasksPage } from '@/features/tasks/TasksPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Onboarding & Auth Routes */}
      <Route path="/" element={<WelcomePage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Protected Authenticated Student Routes */}
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/logbook" element={<LogbookPage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/more" element={<MoreMenuPage />} />
        <Route path="/supervisors" element={<SupervisorsPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/ai-assistant" element={<AiAssistantPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}