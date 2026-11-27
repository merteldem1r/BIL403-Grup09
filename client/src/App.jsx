import React, { useEffect, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import TeacherDashboard from './components/TeacherDashboard';
import StudentDashboard from './components/StudentDashboard';
import { Spinner, Topbar } from './components/common';
import { authService } from './services/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(() => authService.hasSession());

  useEffect(() => {
    return authService.onUnauthorized(() => {
      setUser(null);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    authService
      .me()
      .then((currentUser) => {
        if (!cancelled) setUser(currentUser);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = () => {
    authService.logout();
    setUser(null);
  };

  if (checkingSession) {
    return (
      <div className="shell">
        <main className="dash">
          <div className="placeholder" role="status">
            <Spinner /> Oturum kontrol ediliyor…
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onLoginSuccess={setUser} />;
  }

  return (
    <div className="shell">
      <Topbar user={user} onLogout={handleLogout} />
      <main className="dash">
        {user.role === 'teacher' && <TeacherDashboard user={user} />}
        {user.role === 'student' && <StudentDashboard user={user} />}
      </main>
    </div>
  );
}