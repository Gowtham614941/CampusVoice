/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  CampusVoiceProvider,
  useCampusVoice,
} from './context/CampusVoiceContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { SubmitComplaintPage } from './pages/SubmitComplaintPage';
import { MyComplaintsPage } from './pages/MyComplaintsPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ComplaintManagementPage } from './pages/ComplaintManagementPage';
import { UserProfilePage } from './pages/UserProfilePage';

const CampusVoiceRouter: React.FC = () => {
  const { currentPage, toastMessage } = useCampusVoice();

  return (
    <div key={currentPage} className="relative min-h-screen animate-pageEnter">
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
        <ProtectedRoute allowedRoles={['department_coordinator', 'admin']}>
          <AdminDashboardPage />
        </ProtectedRoute>
      )}
      {currentPage === 'complaint-management' && (
        <ProtectedRoute allowedRoles={['department_coordinator', 'admin']}>
          <ComplaintManagementPage />
        </ProtectedRoute>
      )}
      {currentPage === 'profile' && (
        <ProtectedRoute
          allowedRoles={['student', 'faculty_staff', 'department_coordinator', 'admin']}
        >
          <UserProfilePage />
        </ProtectedRoute>
      )}

      {/* Swiss Editorial Flat Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 sm:top-auto sm:left-auto sm:translate-x-0 sm:bottom-6 sm:right-6 z-50 bg-[#09070F] dark:bg-white text-white dark:text-[#09070F] border border-[#262236] dark:border-[#E4E2EC] px-4 py-3 flex items-center gap-2.5 text-[12px] font-medium max-w-md overflow-hidden animate-fadeIn"
        >
          <CheckCircle2 className="w-4 h-4 text-[#7C3AED] shrink-0" strokeWidth={1.5} />
          <span>{toastMessage}</span>
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#7C3AED] animate-toastProgress"
          />
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <CampusVoiceProvider>
      <CampusVoiceRouter />
    </CampusVoiceProvider>
  );
}
