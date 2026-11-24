import React, { useState } from 'react';
import AuthScreen from './components/AuthScreen';
import TeacherDashboard from './components/TeacherDashboard';
import StudentDashboard from './components/StudentDashboard';
import { authService } from './services/api';
import { ui } from './styles/ui';

export default function App() {
  const [user, setUser] = useState(null);

  const handleLogout = () => {
    authService.logout();
    setUser(null);
  };

  return (
    <div style={ui.page}>
      <h1 style={ui.header}>OfisSaati</h1>

      {!user && <AuthScreen onLoginSuccess={setUser} />}
      {user?.role === 'teacher' && <TeacherDashboard user={user} onLogout={handleLogout} />}
      {user?.role === 'student' && <StudentDashboard user={user} onLogout={handleLogout} />}
    </div>
  );
}