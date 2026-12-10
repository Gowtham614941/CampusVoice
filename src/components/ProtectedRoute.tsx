import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useCampusVoice, DbRole } from '../context/CampusVoiceContext';

interface ProtectedRouteProps {
  allowedRoles: DbRole[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { currentUser, isAuthLoading, navigate } = useCampusVoice();

  useEffect(() => {
    if (isAuthLoading) return;

    if (!currentUser) {
      navigate('auth');
      return;
    }

    if (!allowedRoles.includes(currentUser.dbRole)) {
      if (currentUser.dbRole === 'admin') {
        navigate('admin-dashboard');
      } else if (currentUser.dbRole === 'department_coordinator') {
        navigate('complaint-management');
      } else {
        navigate('student-dashboard');
      }
    }
  }, [isAuthLoading, currentUser, allowedRoles, navigate]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F6F7FB] dark:bg-[#09070F] text-[#09070F] dark:text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED]" strokeWidth={1.5} />
          <span className="text-[12px] font-medium text-[#524F63] dark:text-[#9A96AD]">
            Verifying session...
          </span>
        </div>
      </div>
    );
  }

  if (!currentUser || !allowedRoles.includes(currentUser.dbRole)) {
    return null;
  }

  return <>{children}</>;
};
