import React, { useState } from 'react';
import { authService, USE_MOCK } from '../services/api';
import { ui } from '../styles/ui';

export default function AuthScreen({ onLoginSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register' && password.length < 8) {
      setError('Parola en az 8 karakter olmalıdır.');
      return;
    }

    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await authService.login(email, password)
          : await authService.register(name, email, password);

      onLoginSuccess(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={ui.card}>
      <div style={ui.tabBar}>
        <button
          type="button"
          onClick={() => { setMode('login'); setError(''); }}
          style={ui.tab(mode === 'login')}
        >
          Giriş Yap
        </button>
        <button
          type="button"
          onClick={() => { setMode('register'); setError(''); }}
          style={ui.tab(mode === 'register')}
        >
          Öğrenci Kaydı
        </button>
      </div>

      {mode === 'register' && (
        <p style={{ ...ui.subtitle, marginBottom: '14px' }}>
          Kayıt formundan yalnızca öğrenci hesabı açılabilir. Öğretim üyesi hesapları sistemde önceden tanımlıdır.
        </p>
      )}

      <form onSubmit={handleSubmit}>
        {mode === 'register' && (
          <div style={ui.inputGroup}>
            <label style={ui.label}>Ad Soyad</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              style={ui.input}
              placeholder="Örnek Öğrenci"
            />
          </div>
        )}

        <div style={ui.inputGroup}>
          <label style={ui.label}>E-posta</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={ui.input}
            placeholder="ornek@medeniyet.edu.tr"
          />
        </div>

        <div style={ui.inputGroup}>
          <label style={ui.label}>
            Parola {mode === 'register' ? '(En az 8 karakter)' : ''}
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={ui.input}
          />
        </div>

        {error && <div style={ui.error}>{error}</div>}

        <button type="submit" style={ui.btnPrimary} disabled={loading}>
          {loading ? 'İşleniyor...' : mode === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}
        </button>
      </form>

      {USE_MOCK && mode === 'login' && (
        <div style={{ ...ui.sectionBox, fontSize: '12px', color: '#475569' }}>
          <strong>Test Hesapları (Mock Modu):</strong>
          <div style={{ marginTop: '6px' }}>
            Öğretim Üyesi: <code>ahmet@medeniyet.edu.tr</code> / <code>password123</code>
          </div>
          <div style={{ marginTop: '4px' }}>
            Öğrenci: <code>ogrenci@medeniyet.edu.tr</code> / <code>password123</code>
          </div>
        </div>
      )}
    </div>
  );
}