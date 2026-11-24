import React, { useEffect, useState } from 'react';
import { appointmentService } from '../services/api';
import { ui } from '../styles/ui';

export default function StudentDashboard({ user, onLogout }) {
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [topic, setTopic] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    appointmentService.getTeachers().then(setTeachers).catch((e) => setError(e.message));
    appointmentService.getMine(user.id).then(setAppointments).catch((e) => setError(e.message));
  }, [user.id]);

  useEffect(() => {
    setSelectedSlotId('');
    if (!selectedTeacherId) {
      setAvailableSlots([]);
      return;
    }
    appointmentService
      .getAvailableSlots(selectedTeacherId)
      .then(setAvailableSlots)
      .catch((e) => setError(e.message));
  }, [selectedTeacherId]);

  const handleBooking = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const chosenSlot = availableSlots.find((s) => s.id === selectedSlotId);
    if (!chosenSlot) {
      setError('Lütfen boş bir dilim seçin.');
      return;
    }

    try {
      await appointmentService.book(user.id, selectedTeacherId, chosenSlot.id, chosenSlot.label, topic);
      setSuccess('Randevu talebiniz "Beklemede" durumunda oluşturuldu.');
      setTopic('');
      setSelectedSlotId('');

      const [updatedSlots, updatedAppointments] = await Promise.all([
        appointmentService.getAvailableSlots(selectedTeacherId),
        appointmentService.getMine(user.id),
      ]);
      setAvailableSlots(updatedSlots);
      setAppointments(updatedAppointments);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={ui.card}>
      <div style={ui.cardHeader}>
        <div>
          <h2 style={ui.cardTitle}>Randevu Al</h2>
          <p style={ui.subtitle}>{user.name} ({user.email})</p>
        </div>
        <button onClick={onLogout} style={ui.btnDanger}>Çıkış Yap</button>
      </div>

      <form onSubmit={handleBooking}>
        <div style={ui.inputGroup}>
          <label style={ui.label}>Öğretim Üyesi</label>
          <select
            value={selectedTeacherId}
            onChange={(e) => setSelectedTeacherId(e.target.value)}
            required
            style={ui.input}
          >
            <option value="">Seçiniz...</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>

        <div style={ui.inputGroup}>
          <label style={ui.label}>Boş Dilimler (Önümüzdeki 2 Hafta)</label>
          <select
            value={selectedSlotId}
            onChange={(e) => setSelectedSlotId(e.target.value)}
            required
            disabled={!selectedTeacherId || availableSlots.length === 0}
            style={ui.input}
          >
            <option value="">
              {!selectedTeacherId
                ? 'Önce öğretim üyesi seçiniz'
                : availableSlots.length === 0
                  ? 'Uygun boş dilim bulunmuyor'
                  : 'Dilim seçiniz...'}
            </option>
            {availableSlots.map((slot) => (
              <option key={slot.id} value={slot.id}>{slot.label}</option>
            ))}
          </select>
        </div>

        <div style={ui.inputGroup}>
          <label style={ui.label}>Görüşme Konusu (Zorunlu, en fazla 200 karakter)</label>
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={200}
            required
            rows={3}
            style={{ ...ui.input, resize: 'vertical' }}
            placeholder="Görüşmek istediğiniz konuyu kısaca yazın..."
          />
          <small style={{ color: topic.length === 200 ? '#dc2626' : '#64748b', marginTop: '4px', fontSize: '12px' }}>
            {topic.length}/200 karakter
          </small>
        </div>

        {error && <div style={ui.error}>{error}</div>}
        {success && <div style={ui.success}>{success}</div>}

        <button
          type="submit"
          style={{ ...ui.btnPrimary, opacity: !selectedSlotId || !topic.trim() ? 0.6 : 1 }}
          disabled={!selectedSlotId || !topic.trim()}
        >
          Randevu Al
        </button>
      </form>

      <div style={ui.sectionBox}>
        <h3 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#334155' }}>Randevu Taleplerim</h3>
        {appointments.length === 0 ? (
          <p style={ui.subtitle}>Henüz bir randevunuz bulunmuyor.</p>
        ) : (
          appointments.map((apt) => (
            <div key={apt.id} style={ui.listItem}>
              <div style={{ fontWeight: '600', color: '#0f172a' }}>{apt.teacherName}</div>
              <div style={{ margin: '2px 0' }}>{apt.slotLabel}</div>
              <div style={{ color: '#64748b', fontSize: '12px' }}>Konu: {apt.topic}</div>
              <span style={ui.badgePending}>{apt.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}