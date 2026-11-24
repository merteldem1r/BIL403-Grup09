import React, { useState } from 'react';
import { authService, USE_MOCK } from '../services/api';
import { Alert, Brand, Spinner } from './common';
import {
  IconCalendar,
  IconEye,
  IconEyeOff,
  IconGrid,
  IconLock,
  IconMail,
  IconShield,
  IconUser,
} from './icons';

const FEATURES = [
  {
    icon: IconGrid,
    title: '15 dakikalık dilimler',
    text: 'Öğretim üyesinin haftalık ofis saatleri otomatik olarak dilimlere bölünür.',
  },
  {
    icon: IconCalendar,
    title: 'Önümüzdeki 2 hafta',
    text: 'Yalnız boş ve ileri tarihli dilimler listelenir.',
  },
  {
    icon: IconShield,
    title: 'Çakışma yok',
    text: 'Alınan dilim başka bir öğrenciye boş görünmez.',
  },
];

// Sol paneldeki dekoratif önizleme (gerçek veri değildir).
const PREVIEW_SLOTS = [
  { time: '10:00', state: 'taken' },
  { time: '10:15', state: 'free' },
  { time: '10:30', state: 'selected' },
  { time: '10:45', state: 'free' },
];

export default function AuthScreen({ onLoginSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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

  const isLogin = mode === 'login';

  return (
    <div className="auth">
      <aside className="auth-hero">
        <div className="hero-bg" aria-hidden="true">
          <span className="hero-blob hero-blob--a" />
          <span className="hero-blob hero-blob--b" />
          <span className="hero-blob hero-blob--c" />
          <span className="hero-grid" />
        </div>

        <Brand light />

        <div className="hero-main">
          <h1 className="hero-title">
            Ofis saatine <span className="accent">sıra beklemeden</span> gelin.
          </h1>
          <p className="hero-text">
            Öğrenciler öğretim üyelerinin boş ofis saatlerinden randevu alır; öğretim üyeleri de bu
            randevuları yönetir.
          </p>

          <ul className="feature-list hero-extra">
            {FEATURES.map(({ icon: FeatureIcon, title, text }, i) => (
              <li key={title} style={{ '--i': i }}>
                <span className="feature-icon">
                  <FeatureIcon size={18} />
                </span>
                <span>
                  <strong>{title}</strong>
                  {text}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="hero-preview hero-extra" aria-hidden="true">
          <div className="preview-head">
            <span className="preview-live" />
            Çarşamba · Ofis saati
          </div>
          <div className="preview-slots">
            {PREVIEW_SLOTS.map((s) => (
              <span key={s.time} className={`preview-slot preview-slot--${s.state}`}>
                {s.time}
              </span>
            ))}
          </div>
          <div className="preview-foot">
            <span>Konu: Vize konuları</span>
            <span className="badge tone-pending">
              <span className="badge-dot" />
              Beklemede
            </span>
          </div>
        </div>

        <p className="hero-foot hero-extra">BIL403 · Grup 09</p>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">
          <h2 className="auth-title">{isLogin ? 'Tekrar hoş geldiniz' : 'Öğrenci hesabı oluşturun'}</h2>
          <p className="auth-sub">
            {isLogin
              ? 'Randevularınızı görmek ve yönetmek için giriş yapın.'
              : 'Birkaç saniyede kaydolun ve ilk randevunuzu alın.'}
          </p>

          <div className="segmented" data-active={isLogin ? 0 : 1} role="group" aria-label="Giriş ya da kayıt">
            <span className="segmented-indicator" aria-hidden="true" />
            <button
              type="button"
              aria-pressed={isLogin}
              onClick={() => { setMode('login'); setError(''); }}
            >
              Giriş Yap
            </button>
            <button
              type="button"
              aria-pressed={!isLogin}
              onClick={() => { setMode('register'); setError(''); }}
            >
              Öğrenci Kaydı
            </button>
          </div>

          {!isLogin && (
            <Alert type="info">
              Kayıt formundan yalnızca öğrenci hesabı açılabilir. Öğretim üyesi hesapları sistemde önceden tanımlıdır.
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="auth-form" key={mode}>
            {!isLogin && (
              <div className="field field-expand">
                <label className="field-label" htmlFor="auth-name">Ad Soyad</label>
                <div className="input-wrap">
                  <span className="input-icon"><IconUser size={17} /></span>
                  <input
                    id="auth-name"
                    className="input"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    autoComplete="name"
                    placeholder="Örnek Öğrenci"
                  />
                </div>
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="auth-email">E-posta</label>
              <div className="input-wrap">
                <span className="input-icon"><IconMail size={17} /></span>
                <input
                  id="auth-email"
                  className="input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="ornek@medeniyet.edu.tr"
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="auth-password">
                Parola
                {!isLogin && <span className="field-hint">En az 8 karakter</span>}
              </label>
              <div className="input-wrap">
                <span className="input-icon"><IconLock size={17} /></span>
                <input
                  id="auth-password"
                  className="input input--action"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Parolayı gizle' : 'Parolayı göster'}
                >
                  {showPassword ? <IconEyeOff size={17} /> : <IconEye size={17} />}
                </button>
              </div>
            </div>

            {error && <Alert type="error">{error}</Alert>}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <Spinner /> İşleniyor...
                </>
              ) : isLogin ? (
                'Giriş Yap'
              ) : (
                'Kayıt Ol'
              )}
            </button>
          </form>

          {USE_MOCK && isLogin && (
            <div className="demo-box">
              <strong>Test Hesapları (Mock Modu):</strong>
              <div>
                Öğretim Üyesi: <code>ahmet@medeniyet.edu.tr</code> / <code>password123</code>
              </div>
              <div>
                Öğrenci: <code>ogrenci@medeniyet.edu.tr</code> / <code>password123</code>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
