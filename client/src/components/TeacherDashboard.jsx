import React, { useEffect, useState } from 'react';
import { appointmentService, closedDayService, officeHourService } from '../services/api';
import { slotCount, splitSlotLabel, statusTone } from '../lib/format';
import { Alert, CardHead, EmptyState, Stat, StatusBadge } from './common';
import { IconCalendar, IconCheck, IconClock, IconGrid, IconInbox, IconX } from './icons';

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
const getTodayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const getNextWeekdayIso = () => {
  const d = new Date();
  const day = d.getDay();
  if (day === 6) d.setDate(d.getDate() + 2); // Cumartesi -> Pazartesi
  else if (day === 0) d.setDate(d.getDate() + 1); // Pazar -> Pazartesi
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const DAY_SHORT = { Pazartesi: 'Pzt', Salı: 'Sal', Çarşamba: 'Çar', Perşembe: 'Per', Cuma: 'Cum' };

export default function TeacherDashboard({ user }) {
  const [day, setDay] = useState('Pazartesi');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [officeHours, setOfficeHours] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [ohListError, setOhListError] = useState('');
  const [ohListSuccess, setOhListSuccess] = useState('');
  const [deletingOhId, setDeletingOhId] = useState(null);

  const [appointments, setAppointments] = useState([]);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [apptError, setApptError] = useState('');
  const [apptSuccess, setApptSuccess] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [closedDays, setClosedDays] = useState([]);
  const [closeDate, setCloseDate] = useState(getNextWeekdayIso);
  const [closeReason, setCloseReason] = useState('');
  const [closeError, setCloseError] = useState('');
  const [closeSuccess, setCloseSuccess] = useState('');
  const [closeBusy, setCloseBusy] = useState(false);
  const [reopeningId, setReopeningId] = useState(null);
  const [refreshingAppts, setRefreshingAppts] = useState(false);

  useEffect(() => {
    let cancelled = false;

    officeHourService
      .getMine(user.id)
      .then((data) => {
        if (!cancelled) setOfficeHours(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });

    appointmentService
      .getIncoming(user.id)
      .then((data) => {
        if (!cancelled) setAppointments(data);
      })
      .catch((err) => {
        if (!cancelled) setApptError(err.message);
      });

    closedDayService
      .getMine(user.id)
      .then((data) => {
        if (!cancelled) setClosedDays(data);
      })
      .catch((err) => {
        if (!cancelled) setCloseError(err.message);
      });
      

    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setOhListError('');
    setOhListSuccess('');

    if (startTime >= endTime) {
      setError('Bitiş saati başlangıç saatinden sonra olmalıdır.');
      return;
    }

    try {
      await officeHourService.create(user.id, day, startTime, endTime);
      setSuccess(`${day} ${startTime} - ${endTime} aralığı kaydedildi ve 15 dakikalık dilimlere bölündü.`);
      const updated = await officeHourService.getMine(user.id);
      setOfficeHours(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteOfficeHour = async (item) => {
    setOhListError('');
    setOhListSuccess('');
    setDeletingOhId(item.id);
    try {
      await officeHourService.remove(item.id);
      setOfficeHours((prev) => prev.filter((o) => o.id !== item.id));
      setOhListSuccess(`${item.day} ${item.startTime} – ${item.endTime} aralığı silindi.`);
    } catch (err) {
      setOhListError(err.message);
    } finally {
      setDeletingOhId(null);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setRejectingId(null);
    setRejectReason('');
    setEditingNoteId(null);
    setNoteText('');
    setCancellingId(null);
    setCancelReason('');
  };

  const handleRefreshAppointments = async () => {
    setApptError('');
    setApptSuccess('');
    setRefreshingAppts(true);
    try {
      const data = await appointmentService.getIncoming(user.id);
      setAppointments(data);
      setApptSuccess('Randevu listesi yenilendi.');
    } catch (err) {
      setApptError(err.message);
    } finally {
      setRefreshingAppts(false);
    }
  };

  const handleApprove = async (appointmentId) => {
    setApptError('');
    setApptSuccess('');
    setBusyId(appointmentId);
    try {
      const updated = await appointmentService.approve(appointmentId);
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      if (rejectingId === appointmentId) {
        setRejectingId(null);
        setRejectReason('');
      }
      setApptSuccess('Randevu talebi onaylandı.');
    } catch (err) {
      setApptError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const openRejectForm = (appointmentId) => {
    setApptError('');
    setApptSuccess('');
    setRejectingId(appointmentId);
    setRejectReason('');
  };

  const closeRejectForm = () => {
    setRejectingId(null);
    setRejectReason('');
  };

  const handleRejectSubmit = async (e, appointmentId) => {
    e.preventDefault();
    setApptError('');
    setApptSuccess('');

    if (!rejectReason.trim()) {
      setApptError('Ret gerekçesi zorunludur.');
      return;
    }

    setBusyId(appointmentId);
    try {
      const updated = await appointmentService.reject(appointmentId, rejectReason);
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setRejectingId(null);
      setRejectReason('');
      setApptSuccess('Randevu talebi reddedildi; dilim yeniden boş olarak açıldı.');
    } catch (err) {
      setApptError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const openNoteForm = (apt) => {
  setApptError('');
  setApptSuccess('');
  setEditingNoteId(apt.id);
  setNoteText(apt.note || '');
};

const closeNoteForm = () => {
  setEditingNoteId(null);
  setNoteText('');
};

  const handleNoteSubmit = async (e, appointmentId, hadNote) => {
    e.preventDefault();
    setApptError('');
    setApptSuccess('');

    if (!noteText.trim()) {
      setApptError('Görüşme notu boş olamaz.');
      return;
    }

    setBusyId(appointmentId);
    try {
      const updated = await appointmentService.saveNote(appointmentId, noteText);
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setEditingNoteId(null);
      setNoteText('');
      setApptSuccess(hadNote ? 'Görüşme notu güncellendi.' : 'Görüşme notu kaydedildi.');
    } catch (err) {
      setApptError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const openCancelForm = (appointmentId) => {
  setApptError('');
  setApptSuccess('');
  setRejectingId(null);
  setRejectReason('');
  setEditingNoteId(null);
  setNoteText('');
  setCancellingId(appointmentId);
  setCancelReason('');
};

const closeCancelForm = () => {
  setCancellingId(null);
  setCancelReason('');
};

  const handleCancelSubmit = async (e, appointmentId) => {
    e.preventDefault();
    setApptError('');
    setApptSuccess('');

    if (!cancelReason.trim()) {
      setApptError('İptal gerekçesi zorunludur.');
      return;
    }

    setBusyId(appointmentId);
    try {
      const updated = await appointmentService.cancel(appointmentId, cancelReason);
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setCancellingId(null);
      setCancelReason('');
      setApptSuccess('Onaylı randevu iptal edildi; dilim yeniden boş olarak açıldı.');
    } catch (err) {
      setApptError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleCloseDay = async (e) => {
    e.preventDefault();
    setCloseError('');
    setCloseSuccess('');

    if (!closeDate) {
      setCloseError('Lütfen kapatılacak bir tarih seçin.');
      return;
    }
    if (!closeReason.trim()) {
      setCloseError('Kapatma gerekçesi zorunludur.');
      return;
    }

    setCloseBusy(true);
    try {
      const { closedDay, cancelledCount } = await closedDayService.create(
        user.id,
        closeDate,
        closeReason
      );
      setClosedDays((prev) =>
        [...prev, closedDay].sort((a, b) => a.date.localeCompare(b.date))
      );
      setCloseReason('');
      setCloseSuccess(
        cancelledCount > 0
          ? `${closedDay.label} kapatıldı; bu güne ait ${cancelledCount} randevu iptal edildi.`
          : `${closedDay.label} kapatıldı; bu güne ait aktif randevu bulunmuyordu.`
      );

      const updatedAppointments = await appointmentService.getIncoming(user.id);
      setAppointments(updatedAppointments);
    } catch (err) {
      setCloseError(err.message);
    } finally {
      setCloseBusy(false);
    }
  };

  const handleReopenDay = async (item) => {
    setCloseError('');
    setCloseSuccess('');
    setReopeningId(item.id);
    try {
      await closedDayService.remove(item.id);
      setClosedDays((prev) => prev.filter((c) => c.id !== item.id));
      setCloseSuccess(`${item.label} yeniden açıldı; bu günün dilimleri tekrar boş görünür.`);
    } catch (err) {
      setCloseError(err.message);
    } finally {
      setReopeningId(null);
    }
  };

  // Yalnız görünüm için türetilen değerler
  const totalSlots = officeHours.reduce((n, o) => n + o.slots.length, 0);
  const activeDays = new Set(officeHours.map((o) => o.day)).size;
  const previewCount = slotCount(startTime, endTime);
  const week = DAYS.map((d) => ({ day: d, items: officeHours.filter((o) => o.day === d) }));
  const upcomingAppointments = appointments.filter((a) => !a.isPast);
  const pastAppointments = appointments.filter((a) => a.isPast).reverse();
  const visibleAppointments = activeTab === 'upcoming' ? upcomingAppointments : pastAppointments;
  const pendingCount = upcomingAppointments.filter((a) => a.status === 'Beklemede').length;

  return (
    <>
      <section className="dash-head">
        <div>
          <p className="eyebrow">Öğretim Üyesi Paneli</p>
          <h1 className="dash-title">Hoş geldiniz, {user.name}</h1>
          <p className="dash-sub">
            Haftalık ofis saatlerinizi tanımlayın; yaklaşan randevuları yönetin ve geçmiş görüşmeleri
            inceleyin.
          </p>
        </div>
        <div className="stats">
          <Stat value={officeHours.length} label="Tanımlı aralık" />
          <Stat value={totalSlots} label="Haftalık dilim" />
          <Stat value={`${activeDays}/5`} label="Aktif gün" />
          <Stat value={pendingCount} label="Bekleyen talep" />
        </div>
      </section>

      <div className="dash-grid">
        <section className="card" style={{ '--i': 0 }}>
          <CardHead
            icon={IconClock}
            title="Ofis Saati Tanımla"
            subtitle="Gün ve saat aralığı seçin; sistem aralığı 15 dakikalık dilimlere böler."
          />

          <form onSubmit={handleSave}>
            <div className="field">
              <span className="field-label" id="day-label">Gün</span>
              <div className="day-picker" role="group" aria-labelledby="day-label">
                {DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className="day-pill"
                    aria-pressed={day === d}
                    onClick={() => setDay(d)}
                    title={d}
                  >
                    <span className="day-short" aria-hidden="true">{DAY_SHORT[d]}</span>
                    <span className="day-full">{d}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="row-2">
              <div className="field">
                <label className="field-label" htmlFor="oh-start">Başlangıç Saati</label>
                <div className="input-wrap">
                  <span className="input-icon"><IconClock size={16} /></span>
                  <input
                    id="oh-start"
                    className="input"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="oh-end">Bitiş Saati</label>
                <div className="input-wrap">
                  <span className="input-icon"><IconClock size={16} /></span>
                  <input
                    id="oh-end"
                    className="input"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <p className={`hint${previewCount ? '' : ' hint--warn'}`}>
              <IconGrid size={14} />
              {startTime >= endTime ? (
                'Bitiş saati başlangıç saatinden sonra olmalıdır.'
              ) : previewCount ? (
                <span>
                  {day} için bu aralık <strong>{previewCount}</strong> dilime bölünecek.
                </span>
              ) : (
                'Aralık en az 15 dakika olmalıdır.'
              )}
            </p>

            {error && <Alert type="error">{error}</Alert>}
            {success && <Alert type="success">{success}</Alert>}

            <button type="submit" className="btn btn-primary">Aralığı Kaydet</button>
          </form>
        </section>

        <section className="card" style={{ '--i': 1 }}>
          <CardHead
            icon={IconCalendar}
            accent
            title="Haftalık Ofis Saatlerim"
            subtitle="Önümüzdeki 2 hafta öğrencilere görünür."
          />

          {ohListError && <Alert type="error">{ohListError}</Alert>}
          {ohListSuccess && <Alert type="success">{ohListSuccess}</Alert>}

          {officeHours.length === 0 ? (
            <EmptyState icon={IconCalendar}>Henüz tanımlı ofis saatiniz yok.</EmptyState>
          ) : (
            <div className="week">
              {week.map(({ day: d, items }, i) => {
                const daySlots = items.reduce((n, o) => n + o.slots.length, 0);
                return (
                  <div key={d} className={`week-day${items.length ? '' : ' week-day--empty'}`} style={{ '--i': i }}>
                    <div className="week-day-name">
                      {d}
                      <span>{items.length ? `${daySlots} dilim` : 'Boş'}</span>
                    </div>
                    <div>
                      {items.length === 0 ? (
                        <span className="muted-sm">Ofis saati yok</span>
                      ) : (
                        items.map((item) => (
                          <div key={item.id} className="range">
                            <div className="range-head">
                              <div className="range-time">
                                <IconClock size={14} />
                                {item.startTime} – {item.endTime}
                              </div>
                              <button
                                type="button"
                                className="btn btn-sm btn-danger"
                                disabled={deletingOhId === item.id}
                                aria-label={`${d} ${item.startTime} – ${item.endTime} aralığını sil`}
                                onClick={() => handleDeleteOfficeHour(item)}
                              >
                                <IconX size={14} />
                                <span>{deletingOhId === item.id ? 'Siliniyor...' : 'Sil'}</span>
                              </button>
                            </div>
                            <div className="chips">
                              {item.slots.map((s) => (
                                <span key={s.start} className="chip" title={`${s.start} – ${s.end}`}>
                                  {s.start}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card card--full" style={{ '--i': 2 }}>
          <CardHead
            icon={IconInbox}
            accent
            title="Gelen Randevular"
            subtitle="Yaklaşan talepleri onaylayın veya reddedin; geçmiş görüşmelerinizi inceleyin."
          >
            <div className="card-head-actions">
              {appointments.length > 0 && <span className="count-pill">{appointments.length}</span>}
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                disabled={refreshingAppts}
                onClick={handleRefreshAppointments}
              >
                {refreshingAppts ? 'Yenileniyor...' : 'Yenile'}
              </button>
            </div>
          </CardHead>

          {apptError && <Alert type="error">{apptError}</Alert>}
          {apptSuccess && <Alert type="success">{apptSuccess}</Alert>}

          <div className="appt-tabs" role="tablist" aria-label="Gelen randevu filtresi">
            <button
              id="teacher-tab-upcoming"
              type="button"
              role="tab"
              className="appt-tab"
              aria-selected={activeTab === 'upcoming'}
              aria-controls="teacher-appt-panel"
              onClick={() => handleTabChange('upcoming')}
            >
              <span>Yaklaşan</span>
              <span className="appt-tab-count">{upcomingAppointments.length}</span>
            </button>
            <button
              id="teacher-tab-past"
              type="button"
              role="tab"
              className="appt-tab"
              aria-selected={activeTab === 'past'}
              aria-controls="teacher-appt-panel"
              onClick={() => handleTabChange('past')}
            >
              <span>Geçmiş</span>
              <span className="appt-tab-count">{pastAppointments.length}</span>
            </button>
          </div>

          <div
            id="teacher-appt-panel"
            role="tabpanel"
            aria-labelledby={activeTab === 'upcoming' ? 'teacher-tab-upcoming' : 'teacher-tab-past'}
          >
            {visibleAppointments.length === 0 ? (
              <EmptyState icon={activeTab === 'upcoming' ? IconInbox : IconCalendar}>
                {activeTab === 'upcoming'
                  ? 'Yaklaşan bir randevu talebi yok.'
                  : 'Henüz geçmiş bir randevu bulunmuyor.'}
              </EmptyState>
            ) : (
              <div className="appt-list" key={activeTab}>
                {visibleAppointments.map((apt, i) => {
                  const label = splitSlotLabel(apt.slotLabel);
                  const isBusy = busyId === apt.id;
                  const isRejecting = rejectingId === apt.id;
                  const isEditingNote = editingNoteId === apt.id;
                  const isCancelling = cancellingId === apt.id;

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
                          <div className="appt-teacher">{apt.studentName}</div>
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

                        {apt.note && !isEditingNote && (
                       <div className="appt-note">
                         <strong>Görüşme Notu</strong>
                         {apt.note}
                       </div>
                     )}

                     {apt.canAddNote && !isEditingNote && (
                       <div className="appt-actions">
                         <button
                           type="button"
                           className="btn btn-sm btn-secondary"
                           disabled={isBusy}
                           onClick={() => openNoteForm(apt)}
                         >
                           <span>{apt.note ? 'Notu Düzenle' : 'Not Ekle'}</span>
                         </button>
                       </div>
                     )}

                     {apt.canAddNote && isEditingNote && (
                       <form
                         className="appt-form"
                         onSubmit={(e) => handleNoteSubmit(e, apt.id, Boolean(apt.note))}
                       >
                         <div className="field">
                           <label className="field-label" htmlFor={`note-input-${apt.id}`}>
                             Görüşme Notu{' '}
                             <span className="field-hint">(Yalnız size görünür, en fazla 1000 karakter)</span>
                           </label>
                           <textarea
                             id={`note-input-${apt.id}`}
                             className="input input--sm"
                             rows={3}
                             maxLength={1000}
                             required
                             value={noteText}
                             onChange={(e) => setNoteText(e.target.value)}
                             placeholder="Görüşmede konuşulanları veya takip notlarınızı yazın..."
                           />
                           <div className={`counter${noteText.length === 1000 ? ' counter--max' : ''}`}>
                             <div className="counter-bar">
                               <div className="counter-fill" style={{ width: `${noteText.length / 10}%` }} />
                             </div>
                             <span>{noteText.length}/1000 karakter</span>
                           </div>
                         </div>
                         <div className="appt-actions">
                           <button
                             type="submit"
                             className="btn btn-sm btn-primary"
                             disabled={isBusy || !noteText.trim()}
                           >
                             <IconCheck size={15} />
                             <span>{isBusy ? 'Kaydediliyor...' : 'Notu Kaydet'}</span>
                           </button>
                           <button
                             type="button"
                             className="btn btn-sm btn-secondary"
                             disabled={isBusy}
                             onClick={closeNoteForm}
                           >
                             Vazgeç
                           </button>
                         </div>
                       </form>
                     )}


                        {apt.canDecide && !isRejecting && (
                          <div className="appt-actions">
                            <button
                              type="button"
                              className="btn btn-sm btn-success"
                              disabled={isBusy}
                              onClick={() => handleApprove(apt.id)}
                            >
                              <IconCheck size={15} />
                              <span>{isBusy ? 'İşleniyor...' : 'Onayla'}</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              disabled={isBusy}
                              onClick={() => openRejectForm(apt.id)}
                            >
                              <IconX size={15} />
                              <span>Reddet</span>
                            </button>
                          </div>
                        )}

                        {apt.canCancel && !isCancelling && (
                        <div className="appt-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={isBusy}
                            onClick={() => openCancelForm(apt.id)}
                          >
                            <IconX size={15} />
                            <span>İptal Et</span>
                          </button>
                        </div>
                      )}

                      {apt.canCancel && isCancelling && (
                        <form className="appt-form" onSubmit={(e) => handleCancelSubmit(e, apt.id)}>
                          <div className="field">
                            <label className="field-label" htmlFor={`cancel-reason-${apt.id}`}>
                              İptal Gerekçesi <span className="field-hint">(Zorunlu, en fazla 200 karakter)</span>
                            </label>
                            <textarea
                              id={`cancel-reason-${apt.id}`}
                              className="input input--sm"
                              rows={2}
                              maxLength={200}
                              required
                              value={cancelReason}
                              onChange={(e) => setCancelReason(e.target.value)}
                              placeholder="Onaylı randevuyu neden iptal ettiğinizi kısaca yazın..."
                            />
                            <div className={`counter${cancelReason.length === 200 ? ' counter--max' : ''}`}>
                              <div className="counter-bar">
                                <div className="counter-fill" style={{ width: `${cancelReason.length / 2}%` }} />
                              </div>
                              <span>{cancelReason.length}/200 karakter</span>
                            </div>
                          </div>
                          <div className="appt-actions">
                            <button
                              type="submit"
                              className="btn btn-sm btn-danger"
                              disabled={isBusy || !cancelReason.trim()}
                            >
                              <IconX size={15} />
                              <span>{isBusy ? 'İptal ediliyor...' : 'İptali Onayla'}</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              disabled={isBusy}
                              onClick={closeCancelForm}
                            >
                              Vazgeç
                            </button>
                          </div>
                        </form>
                      )}

                        {apt.canDecide && isRejecting && (
                          <form className="appt-form" onSubmit={(e) => handleRejectSubmit(e, apt.id)}>
                            <div className="field">
                              <label className="field-label" htmlFor={`reject-reason-${apt.id}`}>
                                Ret Gerekçesi <span className="field-hint">(Zorunlu, en fazla 200 karakter)</span>
                              </label>
                              <textarea
                                id={`reject-reason-${apt.id}`}
                                className="input input--sm"
                                rows={2}
                                maxLength={200}
                                required
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder="Randevuyu neden reddettiğinizi kısaca yazın..."
                              />
                              <div className={`counter${rejectReason.length === 200 ? ' counter--max' : ''}`}>
                                <div className="counter-bar">
                                  <div className="counter-fill" style={{ width: `${rejectReason.length / 2}%` }} />
                                </div>
                                <span>{rejectReason.length}/200 karakter</span>
                              </div>
                            </div>
                            <div className="appt-actions">
                              <button
                                type="submit"
                                className="btn btn-sm btn-danger"
                                disabled={isBusy || !rejectReason.trim()}
                              >
                                <IconX size={15} />
                                <span>{isBusy ? 'Reddediliyor...' : 'Reddi Onayla'}</span>
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-secondary"
                                disabled={isBusy}
                                onClick={closeRejectForm}
                              >
                                Vazgeç
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="card card--full" style={{ '--i': 3 }}>
       <CardHead
         icon={IconCalendar}
         title="İzinli Gün Kapat"
         subtitle="Kapatılan güne yeni randevu alınamaz; o günkü aktif randevular gerekçesiyle iptal edilir."
       >
         {closedDays.length > 0 && <span className="count-pill">{closedDays.length}</span>}
       </CardHead>

        {closeError && <Alert type="error">{closeError}</Alert>}
        {closeSuccess && <Alert type="success">{closeSuccess}</Alert>}
       <div className="closed-grid">
         <form onSubmit={handleCloseDay}>
           <div className="field">
             <label className="field-label" htmlFor="close-date">
               Tarih <span className="field-hint">(Hafta içi, bugün veya ileri tarih)</span>
             </label>
             <div className="input-wrap">
               <span className="input-icon"><IconCalendar size={16} /></span>
               <input
                 id="close-date"
                 className="input"
                 type="date"
                 min={getTodayIso()}
                 value={closeDate}
                 onChange={(e) => setCloseDate(e.target.value)}
                 required
               />
             </div>
           </div>

           <div className="field">
             <label className="field-label" htmlFor="close-reason">
               Gerekçe <span className="field-hint">(Zorunlu, en fazla 200 karakter)</span>
             </label>
             <textarea
               id="close-reason"
               className="input input--sm"
               rows={2}
               maxLength={200}
               required
               value={closeReason}
               onChange={(e) => setCloseReason(e.target.value)}
               placeholder="Örn. Konferans katılımı veya sağlık izni..."
             />
             <div className={`counter${closeReason.length === 200 ? ' counter--max' : ''}`}>
               <div className="counter-bar">
                 <div className="counter-fill" style={{ width: `${closeReason.length / 2}%` }} />
               </div>
               <span>{closeReason.length}/200 karakter</span>
             </div>
           </div>

           

           <button
             type="submit"
             className="btn btn-primary"
             disabled={closeBusy || !closeDate || !closeReason.trim()}
           >
             {closeBusy ? 'Kapatılıyor...' : 'Günü Kapat'}
           </button>
         </form>

         <div>
           {closedDays.length === 0 ? (
             <EmptyState icon={IconCalendar}>Henüz kapatılmış bir gününüz yok.</EmptyState>
           ) : (
             <div className="closed-list">
               {closedDays.map((item) => (
  <div key={item.id} className="closed-item closed-item--row">
    <div className="closed-item-body">
      <div className="closed-item-date">
        <IconCalendar size={14} />
        <span>{item.label}</span>
      </div>
      <div className="closed-item-reason">{item.reason}</div>
    </div>
    <button
      type="button"
      className="btn btn-sm btn-secondary"
      disabled={reopeningId === item.id}
      onClick={() => handleReopenDay(item)}
    >
      <span>{reopeningId === item.id ? 'Açılıyor...' : 'Yeniden Aç'}</span>
    </button>
  </div>
))}
             </div>
           )}
         </div>
       </div>
     </section>
      </div>
    </>
  );
}
