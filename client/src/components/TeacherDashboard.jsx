import React, { useEffect, useState } from 'react';
import { officeHourService } from '../services/api';
import { ui } from '../styles/ui';

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];

export default function TeacherDashboard({ user, onLogout }) {
  const [day, setDay] = useState('Pazartesi');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [officeHours, setOfficeHours] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadOfficeHours = async () => {
    try {
      const data = await officeHourService.getMine(user.id);
      setOfficeHours(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadOfficeHours();
  }, [user.id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (startTime >= endTime) {
      setError('Bitiş saati başlangıç saatinden sonra olmalıdır.');
      return;
    }

    try {
      await officeHourService.create(user.id, day, startTime, endTime);
      setSuccess(`${day} ${startTime} - ${endTime} aralığı kaydedildi ve 15 dakikalık dilimlere bölündü.`);
      await loadOfficeHours();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={ui.card}>
      <div style={ui.cardHeader}>
        <div>
          <h2 style={ui.cardTitle}>Ofis Saati Tanımla</h2>
          <p style={ui.subtitle}>{user.name} ({user.email})</p>
        </div>
        <button onClick={onLogout} style={ui.btnDanger}>Çıkış Yap</button>
      </div>

      <form onSubmit={handleSave}>
        <div style={ui.inputGroup}>
          <label style={ui.label}>Gün</label>
          <select value={day} onChange={(e) => setDay(e.target.value)} style={ui.input}>
            {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ ...ui.inputGroup, flex: 1 }}>
            <label style={ui.label}>Başlangıç Saati</label>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required style={ui.input} />
          </div>
          <div style={{ ...ui.inputGroup, flex: 1 }}>
            <label style={ui.label}>Bitiş Saati</label>
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required style={ui.input} />
          </div>
        </div>

        {error && <div style={ui.error}>{error}</div>}
        {success && <div style={ui.success}>{success}</div>}

        <button type="submit" style={ui.btnPrimary}>Aralığı Kaydet</button>
      </form>

      <div style={ui.sectionBox}>
        <h3 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#334155' }}>
          Tanımlı Haftalık Ofis Saatlerim (Önümüzdeki 2 hafta öğrencilere görünür)
        </h3>
        {officeHours.length === 0 ? (
          <p style={ui.subtitle}>Henüz tanımlı ofis saatiniz yok.</p>
        ) : (
          officeHours.map((item) => (
            <div key={item.id} style={ui.listItem}>
              <strong>{item.day}: {item.startTime} - {item.endTime}</strong>
              <div style={{ marginTop: '6px', fontSize: '12px', color: '#475569' }}>
                Dilimler: {item.slots.map((s) => `${s.start}-${s.end}`).join(' • ')}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}