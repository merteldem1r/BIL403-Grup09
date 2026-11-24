import React, { useEffect, useState } from 'react';
import { officeHourService } from '../services/api';
import { slotCount } from '../lib/format';
import { Alert, CardHead, EmptyState, Stat } from './common';
import { IconCalendar, IconClock, IconGrid } from './icons';

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
const DAY_SHORT = { Pazartesi: 'Pzt', Salı: 'Sal', Çarşamba: 'Çar', Perşembe: 'Per', Cuma: 'Cum' };

export default function TeacherDashboard({ user }) {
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

  // Yalnız görünüm için türetilen değerler
  const totalSlots = officeHours.reduce((n, o) => n + o.slots.length, 0);
  const activeDays = new Set(officeHours.map((o) => o.day)).size;
  const previewCount = slotCount(startTime, endTime);
  const week = DAYS.map((d) => ({ day: d, items: officeHours.filter((o) => o.day === d) }));

  return (
    <>
      <section className="dash-head">
        <div>
          <p className="eyebrow">Öğretim Üyesi Paneli</p>
          <h1 className="dash-title">Hoş geldiniz, {user.name}</h1>
          <p className="dash-sub">
            Haftalık ofis saatlerinizi tanımlayın; öğrenciler önümüzdeki 2 hafta için 15 dakikalık
            dilimlerden randevu alabilir.
          </p>
        </div>
        <div className="stats">
          <Stat value={officeHours.length} label="Tanımlı aralık" />
          <Stat value={totalSlots} label="Haftalık dilim" />
          <Stat value={`${activeDays}/5`} label="Aktif gün" />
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
                            <div className="range-time">
                              <IconClock size={14} />
                              {item.startTime} – {item.endTime}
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
      </div>
    </>
  );
}
