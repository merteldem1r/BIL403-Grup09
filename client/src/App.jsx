import React, { useState } from 'react';
import AuthScreen from './components/AuthScreen';
import TeacherDashboard from './components/TeacherDashboard';
import StudentDashboard from './components/StudentDashboard';
import { Topbar } from './components/common';
import { authService } from './services/api';

export default function App() {
  const [user, setUser] = useState(null);

  const handleLogout = () => {
    authService.logout();
    setUser(null);
  };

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
