import React, { useEffect, useState } from 'react';
import { appointmentService } from '../services/api';
import { groupSlotsByDate, splitSlotLabel, statusTone } from '../lib/format';
import { Alert, Avatar, CardHead, EmptyState, Stat, StatusBadge } from './common';
import { IconCalendar, IconCheck, IconCheckCircle, IconClock, IconInbox, IconX } from './icons';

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

  const [activeTab, setActiveTab] = useState('upcoming');
  const [apptError, setApptError] = useState('');
  const [apptSuccess, setApptSuccess] = useState('');
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    appointmentService
      .getTeachers()
      .then((data) => {
        if (!cancelled) setTeachers(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });

    appointmentService
      .getMine(user.id)
      .then((data) => {
        if (!cancelled) setAppointments(data);
      })
      .catch((e) => {
        if (!cancelled) setApptError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [user.id]);

  useEffect(() => {
    if (!selectedTeacherId) return;
    let cancelled = false;

    appointmentService
      .getAvailableSlots(selectedTeacherId)
      .then((slots) => {
        if (!cancelled) setAvailableSlots(slots);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTeacherId]);

  const handleSelectTeacher = (teacherId) => {
    setSelectedTeacherId(String(teacherId));
    setSelectedSlotId('');
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setConfirmCancelId(null);
  };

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
      setActiveTab('upcoming');

      const [updatedSlots, updatedAppointments] = await Promise.all([
        appointmentService.getAvailableSlots(selectedTeacherId),
        appointmentService.getMine(user.id),
      ]);
      setAvailableSlots(updatedSlots);
      setAppointments(updatedAppointments);
    } catch (err) {
      setError(err.message);
      setSelectedSlotId('');
      if (selectedTeacherId) {
        try {
          const updatedSlots = await appointmentService.getAvailableSlots(selectedTeacherId);
          setSlots(updatedSlots); // Dosyadaki dilim listesi setter adını koru
        } catch {
          // Dilim listesi yenilenemese bile asıl randevu hatası (409) ekranda kalsın.
        }
      }
    }
  };

  const handleCancelConfirm = async (appointmentId) => {
    setApptError('');
    setApptSuccess('');
    setBusyId(appointmentId);
    try {
      const updated = await appointmentService.cancel(appointmentId);
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setConfirmCancelId(null);
      setApptSuccess('Randevu iptal edildi; dilim yeniden boş olarak açıldı.');

      if (selectedTeacherId) {
        appointmentService
          .getAvailableSlots(selectedTeacherId)
          .then(setAvailableSlots)
          .catch((e) => setApptError(e.message));
      }
    } catch (err) {
      setApptError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  // Yalnız görünüm için türetilen değerler
  const selectedTeacher = teachers.find((t) => String(t.id) === String(selectedTeacherId));
  const selectedSlot = availableSlots.find((s) => s.id === selectedSlotId);
  const slotGroups = groupSlotsByDate(availableSlots);
  const upcomingAppointments = appointments.filter((a) => !a.isPast);
  const pastAppointments = appointments.filter((a) => a.isPast).reverse();
  const visibleAppointments = activeTab === 'upcoming' ? upcomingAppointments : pastAppointments;
  const pendingCount = upcomingAppointments.filter((a) => a.status === 'Beklemede').length;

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
          <Stat value={upcomingAppointments.length} label="Yaklaşan randevu" />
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
                      onClick={() => handleSelectTeacher(t.id)}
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
            subtitle="Yaklaşan ve geçmiş randevularınızı buradan izleyin."
          >
            {appointments.length > 0 && <span className="count-pill">{appointments.length}</span>}
          </CardHead>

          {apptError && <Alert type="error">{apptError}</Alert>}
          {apptSuccess && <Alert type="success">{apptSuccess}</Alert>}

          <div className="appt-tabs" role="tablist" aria-label="Randevu listesi filtresi">
            <button
              id="student-tab-upcoming"
              type="button"
              role="tab"
              className="appt-tab"
              aria-selected={activeTab === 'upcoming'}
              aria-controls="student-appt-panel"
              onClick={() => handleTabChange('upcoming')}
            >
              <span>Yaklaşan</span>
              <span className="appt-tab-count">{upcomingAppointments.length}</span>
            </button>
            <button
              id="student-tab-past"
              type="button"
              role="tab"
              className="appt-tab"
              aria-selected={activeTab === 'past'}
              aria-controls="student-appt-panel"
              onClick={() => handleTabChange('past')}
            >
              <span>Geçmiş</span>
              <span className="appt-tab-count">{pastAppointments.length}</span>
            </button>
          </div>

          <div
            id="student-appt-panel"
            role="tabpanel"
            aria-labelledby={activeTab === 'upcoming' ? 'student-tab-upcoming' : 'student-tab-past'}
          >
            {visibleAppointments.length === 0 ? (
              <EmptyState icon={activeTab === 'upcoming' ? IconInbox : IconCalendar}>
                {activeTab === 'upcoming'
                  ? 'Yaklaşan bir randevunuz bulunmuyor.'
                  : 'Geçmiş bir randevunuz bulunmuyor.'}
              </EmptyState>
            ) : (
              <div className="appt-list" key={activeTab}>
                {visibleAppointments.map((apt, i) => {
                  const label = splitSlotLabel(apt.slotLabel);
                  const isBusy = busyId === apt.id;
                  const isActiveUpcoming = !apt.isPast && (apt.status === 'Beklemede' || apt.status === 'Onaylandı');
                  const isConfirming = apt.canCancel && confirmCancelId === apt.id;
                  const cancelHintId = `cancel-hint-${apt.id}`;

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

                        {apt.rejectReason && (
                          <div className="appt-reason">
                            <strong>Ret gerekçesi:</strong> {apt.rejectReason}
                          </div>
                        )}

                        {apt.cancelReason && (
                          <div className="appt-reason appt-reason--cancelled">
                            <strong>İptal gerekçesi:</strong> {apt.cancelReason}
                          </div>
                        )}

                        {isActiveUpcoming && !isConfirming && (
                          <div className="appt-actions">
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              disabled={isBusy || !apt.canCancel}
                              aria-describedby={!apt.canCancel ? cancelHintId : undefined}
                              onClick={() => {
                                setApptError('');
                                setApptSuccess('');
                                setConfirmCancelId(apt.id);
                              }}
                            >
                              <IconX size={15} />
                              <span>İptal Et</span>
                            </button>
                            {!apt.canCancel && (
                              <span id={cancelHintId} className="appt-cancel-hint">
                                Görüşmeye 30 dakikadan az kaldı
                              </span>
                            )}
                          </div>
                        )}

                        {isActiveUpcoming && isConfirming && (
                          <div className="appt-confirm" role="region" aria-label="İptal onayı">
                            <p className="appt-confirm-text">
                              Bu randevuyu iptal etmek istediğinize emin misiniz?
                            </p>
                            <div className="appt-actions">
                              <button
                                type="button"
                                className="btn btn-sm btn-danger"
                                disabled={isBusy}
                                onClick={() => handleCancelConfirm(apt.id)}
                              >
                                <IconX size={15} />
                                <span>{isBusy ? 'İptal ediliyor...' : 'İptali Onayla'}</span>
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-secondary"
                                disabled={isBusy}
                                onClick={() => setConfirmCancelId(null)}
                              >
                                Vazgeç
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
