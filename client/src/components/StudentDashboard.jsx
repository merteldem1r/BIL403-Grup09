import React, { useEffect, useState } from 'react';
import { appointmentService } from '../services/api';
import { groupSlotsByDate, splitSlotLabel, statusTone } from '../lib/format';
import { Alert, Avatar, CardHead, EmptyState, Stat, StatusBadge } from './common';
import { IconCalendar, IconCheck, IconCheckCircle, IconClock, IconInbox } from './icons';

function Step({ number, done, title, hint, children }) {
  return (
    <div className={`step${done ? ' step--done' : ''}`}>
      <div className="step-head">
        <span className="step-num">{done ? <IconCheck size={13} /> : number}</span>
        <span className="step-title" id={`step-${number}`}>
          {title}
          {hint && <span className="field-hint">{hint}</span>}
        </span>
      </div>
      {children}
    </div>
  );
}

export default function StudentDashboard({ user }) {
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

  // Yalnız görünüm için türetilen değerler
  const selectedTeacher = teachers.find((t) => String(t.id) === String(selectedTeacherId));
  const selectedSlot = availableSlots.find((s) => s.id === selectedSlotId);
  const slotGroups = groupSlotsByDate(availableSlots);
  const pendingCount = appointments.filter((a) => a.status === 'Beklemede').length;

  return (
    <>
      <section className="dash-head">
        <div>
          <p className="eyebrow">Öğrenci Paneli</p>
          <h1 className="dash-title">Merhaba, {user.name}</h1>
          <p className="dash-sub">
            Öğretim üyesini seçin, boş bir dilimi işaretleyin ve görüşme konunuzu yazın.
          </p>
        </div>
        <div className="stats">
          <Stat value={appointments.length} label="Randevu talebi" />
          <Stat value={pendingCount} label="Beklemede" />
          <Stat value={teachers.length} label="Öğretim üyesi" />
        </div>
      </section>

      <div className="dash-grid">
        <section className="card" style={{ '--i': 0 }}>
          <CardHead icon={IconCalendar} title="Randevu Al" subtitle="Üç adımda randevu talebi oluşturun." />

          <form onSubmit={handleBooking}>
            <Step number={1} done={Boolean(selectedTeacherId)} title="Öğretim Üyesi">
              {teachers.length === 0 ? (
                <div className="placeholder">Öğretim üyesi bulunamadı.</div>
              ) : (
                <div className="teacher-list" role="group" aria-labelledby="step-1">
                  {teachers.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="teacher-option"
                      aria-pressed={String(t.id) === String(selectedTeacherId)}
                      onClick={() => setSelectedTeacherId(String(t.id))}
                    >
                      <Avatar name={t.name} large />
                      <span className="teacher-text">
                        <span className="teacher-name">{t.name}</span>
                        <span className="teacher-mail">{t.email}</span>
                      </span>
                      <IconCheckCircle size={20} className="teacher-check" />
                    </button>
                  ))}
                </div>
              )}
            </Step>

            <Step number={2} done={Boolean(selectedSlotId)} title="Boş Dilimler" hint="(Önümüzdeki 2 Hafta)">
              {!selectedTeacherId ? (
                <div className="placeholder">Önce öğretim üyesi seçiniz</div>
              ) : availableSlots.length === 0 ? (
                <div className="placeholder">Uygun boş dilim bulunmuyor</div>
              ) : (
                <div className="slot-panel" key={selectedTeacherId}>
                  {slotGroups.map((group) => (
                    <div key={group.key}>
                      <div className="slot-day-label">
                        <IconCalendar size={13} />
                        {group.key}
                      </div>
                      <div className="slot-grid" role="group" aria-label={group.key}>
                        {group.items.map((slot) => (
                          <button
                            key={slot.id}
                            type="button"
                            className="slot"
                            aria-pressed={slot.id === selectedSlotId}
                            aria-label={slot.label}
                            onClick={() => setSelectedSlotId(slot.id)}
                          >
                            {slot.time}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Step>

            <Step number={3} done={Boolean(topic.trim())} title="Görüşme Konusu" hint="(Zorunlu, en fazla 200 karakter)">
              <div className="field">
                <textarea
                  className="input"
                  aria-labelledby="step-3"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  maxLength={200}
                  required
                  rows={3}
                  placeholder="Görüşmek istediğiniz konuyu kısaca yazın..."
                />
                <div className={`counter${topic.length === 200 ? ' counter--max' : ''}`}>
                  <div className="counter-bar">
                    <div className="counter-fill" style={{ width: `${topic.length / 2}%` }} />
                  </div>
                  <span>{topic.length}/200 karakter</span>
                </div>
              </div>
            </Step>

            {selectedTeacher && selectedSlot && (
              <div className="summary">
                <IconCheckCircle size={18} />
                <span>
                  <strong>{selectedTeacher.name}</strong> · {selectedSlot.label}
                </span>
              </div>
            )}

            {error && <Alert type="error">{error}</Alert>}
            {success && <Alert type="success">{success}</Alert>}

            <button type="submit" className="btn btn-primary" disabled={!selectedSlotId || !topic.trim()}>
              Randevu Al
            </button>
          </form>
        </section>

        <section className="card" style={{ '--i': 1 }}>
          <CardHead
            icon={IconInbox}
            accent
            title="Randevu Taleplerim"
            subtitle="Taleplerinizin durumunu buradan izleyin."
          >
            {appointments.length > 0 && <span className="count-pill">{appointments.length}</span>}
          </CardHead>

          {appointments.length === 0 ? (
            <EmptyState icon={IconInbox}>Henüz bir randevunuz bulunmuyor.</EmptyState>
          ) : (
            <div className="appt-list">
              {appointments.map((apt, i) => {
                const label = splitSlotLabel(apt.slotLabel);
                return (
                  <article key={apt.id} className={`appt tone-${statusTone(apt.status)}`} style={{ '--i': i }}>
                    <div className="date-tile" aria-hidden="true">
                      {label.ok ? (
                        <>
                          <div className="date-tile-day">{label.day}</div>
                          <div className="date-tile-month">{label.month.slice(0, 3)}</div>
                        </>
                      ) : (
                        <IconCalendar size={20} />
                      )}
                    </div>
                    <div className="appt-body">
                      <div className="appt-top">
                        <div className="appt-teacher">{apt.teacherName}</div>
                        <StatusBadge status={apt.status} />
                      </div>
                      <div className="appt-time">
                        <IconClock size={13} />
                        {label.ok ? `${label.datePart} · ${label.timePart}` : apt.slotLabel}
                      </div>
                      <div className="appt-topic">Konu: {apt.topic}</div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
