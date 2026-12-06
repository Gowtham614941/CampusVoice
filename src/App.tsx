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
    <div className="relative min-h-screen">
      {currentPage === 'landing' && <LandingPage />}
      {currentPage === 'auth' && <AuthPage />}
      {currentPage === 'student-dashboard' && <StudentDashboardPage />}
      {currentPage === 'submit-complaint' && <SubmitComplaintPage />}
      {currentPage === 'my-complaints' && <MyComplaintsPage />}
      {currentPage === 'feedback' && <FeedbackPage />}
      {currentPage === 'admin-dashboard' && <AdminDashboardPage />}
      {currentPage === 'complaint-management' && <ComplaintManagementPage />}
      {currentPage === 'profile' && <UserProfilePage />}

      {/* Swiss Editorial Flat Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-6 right-4 lg:right-6 z-50 bg-[#09070F] dark:bg-white text-white dark:text-[#09070F] border border-[#262236] dark:border-[#E4E2EC] px-4 py-3 flex items-center gap-2.5 text-[12px] font-medium max-w-md"
        >
          <CheckCircle2 className="w-4 h-4 text-[#7C3AED] shrink-0" strokeWidth={1.5} />
          <span>{toastMessage}</span>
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
