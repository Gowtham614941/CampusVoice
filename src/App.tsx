/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2 } from 'lucide-react';
import { LayoutGroup } from 'motion/react';
import {
  CampusVoiceProvider,
  useCampusVoice,
} from './context/CampusVoiceContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { SubmitComplaintPage } from './pages/SubmitComplaintPage';
import { CampusBoardPage } from './pages/CampusBoardPage';
import { MyComplaintsPage } from './pages/MyComplaintsPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ComplaintManagementPage } from './pages/ComplaintManagementPage';
import { AdminFeedbackPage } from './pages/AdminFeedbackPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { UserProfilePage } from './pages/UserProfilePage';

const CampusVoiceRouter: React.FC = () => {
  const { currentPage, toastMessage } = useCampusVoice();

  return (
    <LayoutGroup>
      <div className="relative min-h-screen bg-white dark:bg-[#09070F] transition-colors duration-200">
        {/* Non-interactive Backdrop Refraction Layer */}
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-10 pointer-events-none overflow-hidden"
        >
          <div
            className="absolute -top-32 left-1/2 -translate-x-1/2 w-[920px] h-[420px] rounded-full blur-[110px] opacity-[0.16] dark:opacity-[0.26]"
            style={{
              background:
                'radial-gradient(circle at 40% 50%, #7C3AED 0%, #818CF8 45%, transparent 75%)',
            }}
          />
          <div
            className="absolute top-[38%] -right-24 w-[520px] h-[520px] rounded-full blur-[110px] opacity-[0.12] dark:opacity-[0.20]"
            style={{
              background:
                'radial-gradient(circle, #A78BFA 0%, #6366F1 45%, transparent 75%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.03] dark:opacity-[0.04]"
            style={{
              backgroundImage:
                'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
        </div>
      {currentPage === 'landing' && <LandingPage />}
      {currentPage === 'auth' && <AuthPage />}

      {currentPage === 'student-dashboard' && (
        <ProtectedRoute allowedRoles={['student', 'faculty_staff']}>
          <StudentDashboardPage />
        </ProtectedRoute>
      )}
      {currentPage === 'submit-complaint' && (
        <ProtectedRoute allowedRoles={['student', 'faculty_staff']}>
          <SubmitComplaintPage />
        </ProtectedRoute>
      )}
      {currentPage === 'campus-board' && (
        <ProtectedRoute allowedRoles={['student', 'faculty_staff']}>
          <CampusBoardPage />
        </ProtectedRoute>
      )}
      {currentPage === 'my-complaints' && (
        <ProtectedRoute allowedRoles={['student', 'faculty_staff']}>
          <MyComplaintsPage />
        </ProtectedRoute>
      )}
      {currentPage === 'feedback' && (
        <ProtectedRoute
          allowedRoles={['student', 'faculty_staff', 'department_coordinator', 'admin']}
        >
          <FeedbackPage />
        </ProtectedRoute>
      )}
      {currentPage === 'admin-dashboard' && (
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminDashboardPage />
        </ProtectedRoute>
      )}
      {currentPage === 'complaint-management' && (
        <ProtectedRoute allowedRoles={['department_coordinator', 'admin']}>
          <ComplaintManagementPage />
        </ProtectedRoute>
      )}
      {currentPage === 'admin-feedback' && (
        <ProtectedRoute allowedRoles={['department_coordinator', 'admin']}>
          <AdminFeedbackPage />
        </ProtectedRoute>
      )}
      {currentPage === 'admin-users' && (
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminUsersPage />
        </ProtectedRoute>
      )}
      {currentPage === 'profile' && (
        <ProtectedRoute
          allowedRoles={['student', 'faculty_staff', 'department_coordinator', 'admin']}
        >
          <UserProfilePage />
        </ProtectedRoute>
      )}

      {/* Toast Notification via Portal */}
      {toastMessage &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed top-4 left-1/2 -translate-x-1/2 sm:top-auto sm:left-auto sm:translate-x-0 sm:bottom-6 sm:right-6 z-[80] bg-[#09070F] dark:bg-white text-white dark:text-[#09070F] border border-[#262236] dark:border-[#E4E2EC] px-4 py-3 rounded-xl flex items-center gap-2.5 text-[12px] font-medium max-w-md overflow-hidden animate-fadeIn"
          >
            <CheckCircle2 className="w-4 h-4 text-[#7C3AED] shrink-0" strokeWidth={1.5} />
            <span>{toastMessage}</span>
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#7C3AED] animate-toastProgress"
            />
          </div>,
          document.body
        )}
    </div>
    </LayoutGroup>
  );
};

export default function App() {
  return (
    <CampusVoiceProvider>
      <CampusVoiceRouter />
    </CampusVoiceProvider>
  );
}
