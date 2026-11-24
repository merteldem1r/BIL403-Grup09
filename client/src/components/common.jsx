import React from 'react';
import { IconAlert, IconCheckCircle, IconInfo, IconLogout, LogoMark } from './icons';
import { initials, roleLabel, statusTone } from '../lib/format';

export function Brand({ light = false }) {
  return (
    <div className={`brand${light ? ' brand--light' : ''}`}>
      <span className="brand-mark">
        <LogoMark size={20} />
      </span>
      <span>
        Ofis<span className="brand-accent">Saati</span>
      </span>
    </div>
  );
}

export function Avatar({ name, large = false }) {
  return (
    <span className={`avatar${large ? ' avatar--lg' : ''}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

const ALERT_ICONS = { error: IconAlert, success: IconCheckCircle, info: IconInfo };

export function Alert({ type = 'info', children }) {
  const AlertIcon = ALERT_ICONS[type];
  return (
    <div className={`alert alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <AlertIcon size={16} />
      <div>{children}</div>
    </div>
  );
}

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />;
}

export function Topbar({ user, onLogout }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Brand />
        <div className="topbar-right">
          <div className="user-chip">
            <Avatar name={user.name} />
            <div className="user-meta">
              <span className="user-name">{user.name}</span>
              <span className="user-role">
                {roleLabel(user.role)} · {user.email}
              </span>
            </div>
          </div>
          <button type="button" onClick={onLogout} className="btn btn-ghost">
            <IconLogout size={16} />
            <span>Çıkış Yap</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function CardHead({ icon: HeadIcon, accent = false, title, subtitle, children }) {
  return (
    <div className="card-head">
      <span className={`card-icon${accent ? ' card-icon--accent' : ''}`}>
        <HeadIcon size={20} />
      </span>
      <div className="card-head-text">
        <h2 className="card-title">{title}</h2>
        {subtitle && <p className="card-sub">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Stat({ value, label }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export function EmptyState({ icon: EmptyIcon, children }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <EmptyIcon size={22} />
      </span>
      <p>{children}</p>
    </div>
  );
}

export function StatusBadge({ status }) {
  return (
    <span className={`badge tone-${statusTone(status)}`}>
      <span className="badge-dot" />
      {status}
    </span>
  );
}
