export const USE_MOCK = import.meta.env?.VITE_USE_MOCK !== 'false';

const API_BASE = '/api';
const TOKEN_KEY = 'ofissaati_token';
const MOCK_USER_KEY = 'ofissaati_mock_user';

let unauthorizedHandler = null;

// --- Gerçek Backend İstek Yardımcısı (Vite proxy -> http://localhost:4000/api) ---
async function request(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login' && path !== '/auth/register') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(MOCK_USER_KEY);
      unauthorizedHandler?.();
    }
    throw new Error(data.error || data.message || 'Sunucu isteği başarısız oldu.');
  }
  return data;
}

// ============================================================================
// GEÇİCİ MOCK VERİTABANI (KVKK gereği tamamen uydurma örnek veriler)
// ============================================================================
const DAY_INDEX = {
  Pazartesi: 1,
  Salı: 2,
  Çarşamba: 3,
  Perşembe: 4,
  Cuma: 5,
};

const mockUsers = [
  { id: 1, name: 'Dr. Öğr. Üyesi Ahmet Yılmaz', email: 'ahmet@medeniyet.edu.tr', password: 'password123', role: 'teacher' },
  { id: 2, name: 'Doç. Dr. Ayşe Kaya', email: 'ayse@medeniyet.edu.tr', password: 'password123', role: 'teacher' },
  { id: 101, name: 'Örnek Öğrenci', email: 'ogrenci@medeniyet.edu.tr', password: 'password123', role: 'student' },
];

const mockOfficeHours = [
  { id: 1, teacherId: 1, day: 'Pazartesi', startTime: '10:00', endTime: '11:00' },
  { id: 2, teacherId: 2, day: 'Çarşamba', startTime: '14:00', endTime: '15:00' },
];

const mockClosedDays = [];

const toLocalIsoDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDateLabel = (date) =>
  date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  });

const recentWeekday = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() - 1);
  }
  return d;
};

const createSeedMockAppointments = () => {
  const nextMonday = new Date();
  const diff = (8 - nextMonday.getDay()) % 7 || 7;
  nextMonday.setDate(nextMonday.getDate() + diff);

  const pastApprovedDate = recentWeekday(10);
  const pastRejectedDate = recentWeekday(5);
  const pastCancelledDate = recentWeekday(2);

  const build = ({ id, teacherId, teacherName, dateObj, startTime, endTime, topic, status, rejectReason, cancelReason, isPast }) => {
    const isoDate = toLocalIsoDate(dateObj);
    return {
      id,
      teacherId,
      teacherName,
      studentId: 101,
      studentName: 'Örnek Öğrenci',
      slotId: `${teacherId}_${isoDate}_${startTime}`,
      date: isoDate,
      startTime,
      endTime,
      slotLabel: `${formatDateLabel(dateObj)} • ${startTime} - ${endTime}`,
      topic,
      status,
      rejectReason: rejectReason || null,
      cancelReason: cancelReason || null,
      isPast,
      canCancel: !isPast && (status === 'Beklemede' || status === 'Onaylandı'),
      canDecide: !isPast && status === 'Beklemede',
      canAddNote: isPast && status === 'Onaylandı',
      note: null,
    };
  };

  return [
    build({
      id: 1002,
      teacherId: 1,
      teacherName: 'Dr. Öğr. Üyesi Ahmet Yılmaz',
      dateObj: pastApprovedDate,
      startTime: '10:00',
      endTime: '10:15',
      topic: 'Vize sınavı soruları değerlendirmesi',
      status: 'Onaylandı',
      isPast: true,
    }),
    build({
      id: 1003,
      teacherId: 2,
      teacherName: 'Doç. Dr. Ayşe Kaya',
      dateObj: pastRejectedDate,
      startTime: '14:00',
      endTime: '14:15',
      topic: 'Laboratuvar ödevi ek süre talebi',
      status: 'Reddedildi',
      rejectReason: 'Bölüm toplantısı nedeniyle bu saatte uygun değilim.',
      isPast: true,
    }),
    build({
      id: 1004,
      teacherId: 1,
      teacherName: 'Dr. Öğr. Üyesi Ahmet Yılmaz',
      dateObj: pastCancelledDate,
      startTime: '10:15',
      endTime: '10:30',
      topic: 'Bitirme projesi kaynak önerileri',
      status: 'İptal edildi',
      cancelReason: 'Konferans katılımı nedeniyle gün kapatıldı.',
      isPast: true,
    }),
    build({
      id: 1001,
      teacherId: 1,
      teacherName: 'Dr. Öğr. Üyesi Ahmet Yılmaz',
      dateObj: nextMonday,
      startTime: '10:00',
      endTime: '10:15',
      topic: 'Dönem projesi kapsamı hakkında soru',
      status: 'Beklemede',
      isPast: false,
    }),
  ];
};

const mockAppointments = createSeedMockAppointments();

const sortAppointments = (list) =>
  [...list].sort((a, b) =>
    `${a.date || ''} ${a.startTime || ''}`.localeCompare(`${b.date || ''} ${b.startTime || ''}`)
  );

const toMinutes = (timeStr) => {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

const splitInto15Min = (startTime, endTime) => {
  const slots = [];
  let cur = toMinutes(startTime);
  const end = toMinutes(endTime);

  while (cur + 15 <= end) {
    const h1 = String(Math.floor(cur / 60)).padStart(2, '0');
    const m1 = String(cur % 60).padStart(2, '0');
    const h2 = String(Math.floor((cur + 15) / 60)).padStart(2, '0');
    const m2 = String((cur + 15) % 60).padStart(2, '0');
    slots.push({ start: `${h1}:${m1}`, end: `${h2}:${m2}` });
    cur += 15;
  }
  return slots;
};

// Önümüzdeki 2 hafta (14 gün) için yalnızca ileri tarihli ve boş dilimleri üretir
const generateTwoWeekSlots = (teacherId) => {
  const now = new Date();
  const ranges = mockOfficeHours.filter((o) => o.teacherId === Number(teacherId));
  const bookedSlotIds = new Set(
    mockAppointments
      .filter((a) => a.status === 'Beklemede' || a.status === 'Onaylandı')
      .map((a) => a.slotId)
  );
  const closedDateSet = new Set(
    mockClosedDays
      .filter((c) => c.teacherId === Number(teacherId))
      .map((c) => c.date)
  );
  const results = [];

  for (let offset = 0; offset < 14; offset++) {
    const date = new Date(now);
    date.setDate(now.getDate() + offset);
    const weekday = date.getDay();
    if (closedDateSet.has(toLocalIsoDate(date))) continue;

    const matchingRanges = ranges.filter((r) => DAY_INDEX[r.day] === weekday);
    for (const range of matchingRanges) {
      const subSlots = splitInto15Min(range.startTime, range.endTime);
      for (const s of subSlots) {
        const [sh, sm] = s.start.split(':').map(Number);
        const slotDate = new Date(date);
        slotDate.setHours(sh, sm, 0, 0);

        if (slotDate <= now) continue; // Geçmiş saatleri gösterme

        const isoDate = toLocalIsoDate(slotDate);
        const slotId = `${teacherId}_${isoDate}_${s.start}`;
        if (bookedSlotIds.has(slotId)) continue; // Dolu dilimi gösterme

        results.push({
          id: slotId,
          label: `${formatDateLabel(slotDate)} • ${s.start} - ${s.end}`,
        });
      }
    }
  }
  return results;
};

// ============================================================================
// DIŞA AKTARILAN SERVİSLER (Bileşenler yalnızca bu fonksiyonları çağırır)
// ============================================================================
export const authService = {
  hasSession() {
    return Boolean(localStorage.getItem(TOKEN_KEY));
  },

  onUnauthorized(handler) {
    unauthorizedHandler = handler;
    return () => {
      if (unauthorizedHandler === handler) {
        unauthorizedHandler = null;
      }
    };
  },

  async me() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;

    if (!USE_MOCK) {
      const data = await request('/auth/me');
      return data.user || null;
    }

    const raw = localStorage.getItem(MOCK_USER_KEY);
    if (!raw) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    try {
      return JSON.parse(raw);
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(MOCK_USER_KEY);
      return null;
    }
  },

  async login(email, password) {
    if (!USE_MOCK) {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (data.token) localStorage.setItem(TOKEN_KEY, data.token);
      return data.user;
    }

    const user = mockUsers.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!user) throw new Error('E-posta veya parola hatalı.');
    const publicUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    localStorage.setItem(TOKEN_KEY, 'mock-token');
    localStorage.setItem(MOCK_USER_KEY, JSON.stringify(publicUser));
    return publicUser;
  },

  async register(name, email, password) {
    if (!USE_MOCK) {
      const data = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      if (data.token) localStorage.setItem(TOKEN_KEY, data.token);
      return data.user;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.includes('@')) throw new Error('Geçerli bir e-posta adresi girin.');
    if (password.length < 8) throw new Error('Parola en az 8 karakter olmalıdır.');
    if (mockUsers.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('Bu e-posta adresiyle kayıtlı bir hesap zaten var.');
    }

    const newStudent = {
      id: Date.now(),
      name: name.trim() || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      password,
      role: 'student', // Kayıt formundan yalnızca öğrenci hesabı açılır
    };
    mockUsers.push(newStudent);
    const publicUser = { id: newStudent.id, name: newStudent.name, email: newStudent.email, role: 'student' };
    localStorage.setItem(TOKEN_KEY, 'mock-token');
    localStorage.setItem(MOCK_USER_KEY, JSON.stringify(publicUser));
    return publicUser;
  },

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(MOCK_USER_KEY);
  },
};

export const officeHourService = {
  async getMine(teacherId) {
    if (!USE_MOCK) {
      return request('/office-hours');
    }
    return mockOfficeHours
      .filter((item) => item.teacherId === teacherId)
      .map((item) => ({
        ...item,
        slots: splitInto15Min(item.startTime, item.endTime),
      }));
  },

  async create(teacherId, day, startTime, endTime) {
    if (!USE_MOCK) {
      return request('/office-hours', {
        method: 'POST',
        body: JSON.stringify({ day, startTime, endTime }),
      });
    }

    const startMin = toMinutes(startTime);
    const endMin = toMinutes(endTime);
    if (endMin <= startMin) {
      throw new Error('Bitiş saati başlangıç saatinden sonra olmalıdır.');
    }
    if (endMin - startMin < 15) {
      throw new Error('Ofis saati aralığı en az 15 dakika olmalıdır.');
    }

    const hasOverlap = mockOfficeHours.some(
      (item) =>
        item.teacherId === teacherId &&
        item.day === day &&
        startMin < toMinutes(item.endTime) &&
        endMin > toMinutes(item.startTime)
    );
    if (hasOverlap) {
      throw new Error('Aynı gün içinde çakışan başka bir ofis saati aralığınız var.');
    }

    const created = { id: Date.now(), teacherId, day, startTime, endTime };
    mockOfficeHours.push(created);
    return { ...created, slots: splitInto15Min(startTime, endTime) };
  },

  async remove(officeHourId) {
    if (!USE_MOCK) {
      await request(`/office-hours/${officeHourId}`, {
        method: 'DELETE',
      });
      return;
    }

    const idx = mockOfficeHours.findIndex((item) => item.id === officeHourId);
    if (idx === -1) throw new Error('Ofis saati aralığı bulunamadı.');

    const target = mockOfficeHours[idx];
    const startMin = toMinutes(target.startTime);
    const endMin = toMinutes(target.endTime);

    const blockingCount = mockAppointments.filter((a) => {
      if (
        a.teacherId !== target.teacherId ||
        a.isPast ||
        (a.status !== 'Beklemede' && a.status !== 'Onaylandı') ||
        !a.date ||
        !a.startTime
      ) {
        return false;
      }
      const [y, m, d] = a.date.split('-').map(Number);
      const weekday = new Date(y, m - 1, d).getDay();
      const aptMin = toMinutes(a.startTime);
      return weekday === DAY_INDEX[target.day] && aptMin >= startMin && aptMin < endMin;
    }).length;

    if (blockingCount > 0) {
      throw new Error(
        `Bu aralıkta ${blockingCount} yaklaşan randevu var. Önce randevuları reddedin veya iptal edin.`
      );
    }

    mockOfficeHours.splice(idx, 1);
  },
};

export const appointmentService = {
  async getTeachers() {
    if (!USE_MOCK) {
      return request('/teachers');
    }
    return mockUsers
      .filter((u) => u.role === 'teacher')
      .map(({ id, name, email }) => ({ id, name, email }));
  },

  async getAvailableSlots(teacherId) {
    if (!USE_MOCK) {
      return request(`/teachers/${teacherId}/slots`);
    }
    return generateTwoWeekSlots(teacherId);
  },

  async getMine(studentId) {
    if (!USE_MOCK) {
      return request('/appointments');
    }
    return sortAppointments(mockAppointments.filter((a) => a.studentId === studentId)).map((a) => {
      const copy = {
        ...a,
        canDecide: false,
        canAddNote: false,
        canCancel: !a.isPast && (a.status === 'Beklemede' || a.status === 'Onaylandı') && a.canCancel !== false,
      };
      delete copy.note;
      return copy;
    });
  },

  async getIncoming(teacherId) {
    if (!USE_MOCK) {
      return request('/appointments');
    }
    return sortAppointments(mockAppointments.filter((a) => a.teacherId === Number(teacherId))).map((a) => ({
      ...a,
      canDecide: a.status === 'Beklemede' && !a.isPast,
      canCancel: a.status === 'Onaylandı' && !a.isPast,
      canAddNote: a.status === 'Onaylandı' && Boolean(a.isPast),
    }));
  },

  async book(studentId, teacherId, slotId, slotLabel, topic) {
    if (!USE_MOCK) {
      return request('/appointments', {
        method: 'POST',
        body: JSON.stringify({ teacherId, slotId, topic }),
      });
    }

    const cleanTopic = topic.trim();
    if (!cleanTopic) throw new Error('Görüşme konusu zorunludur.');
    if (cleanTopic.length > 200) throw new Error('Konu en fazla 200 karakter olabilir.');
    if (
      mockAppointments.some(
        (a) => a.slotId === slotId && (a.status === 'Beklemede' || a.status === 'Onaylandı')
      )
    ) {
      throw new Error('Bu dilim az önce başka bir öğrenci tarafından alındı.');
    }

    const teacher = mockUsers.find((u) => u.id === Number(teacherId));
    const student = mockUsers.find((u) => u.id === Number(studentId));
    const [, parsedDate = '', parsedStart = ''] = String(slotId).split('_');
    const appointment = {
      id: Date.now(),
      studentId,
      studentName: student ? student.name : 'Örnek Öğrenci',
      teacherId: Number(teacherId),
      teacherName: teacher ? teacher.name : 'Öğretim Üyesi',
      slotId,
      date: parsedDate,
      startTime: parsedStart,
      slotLabel,
      topic: cleanTopic,
      status: 'Beklemede',
      rejectReason: null,
      cancelReason: null,
      isPast: false,
      canCancel: true,
      canDecide: false,
      canAddNote: false,
      note: null,
    };
    mockAppointments.push(appointment);
    const copy = { ...appointment };
    delete copy.note;
    return copy;
  },

  async approve(appointmentId) {
    if (!USE_MOCK) {
      return request(`/appointments/${appointmentId}/approve`, {
        method: 'PATCH',
      });
    }

    const target = mockAppointments.find((a) => a.id === appointmentId);
    if (!target) throw new Error('Randevu bulunamadı.');
    if (target.status !== 'Beklemede' || target.isPast) {
      throw new Error('Yalnızca beklemedeki ve yaklaşan randevular onaylanabilir.');
    }

    target.status = 'Onaylandı';
    target.canDecide = false;
    target.canCancel = !target.isPast;
    return { ...target };
  },

  async reject(appointmentId, reason) {
    if (!USE_MOCK) {
      return request(`/appointments/${appointmentId}/reject`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      });
    }

    const cleanReason = reason.trim();
    if (!cleanReason) throw new Error('Ret gerekçesi zorunludur.');
    if (cleanReason.length > 200) throw new Error('Ret gerekçesi en fazla 200 karakter olabilir.');

    const target = mockAppointments.find((a) => a.id === appointmentId);
    if (!target) throw new Error('Randevu bulunamadı.');
    if (target.status !== 'Beklemede' || target.isPast) {
      throw new Error('Yalnızca beklemedeki ve yaklaşan randevular reddedilebilir.');
    }

    target.status = 'Reddedildi';
    target.rejectReason = cleanReason;
    target.canDecide = false;
    target.canCancel = false;
    return { ...target };
  },

  async cancel(appointmentId, reason) {
  const hasReasonArg = typeof reason === 'string';
  const trimmed = hasReasonArg ? reason.trim() : '';

  if (!USE_MOCK) {
    return request(`/appointments/${appointmentId}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify(trimmed ? { reason: trimmed } : {}),
    });
  }

  if (hasReasonArg) {
    if (!trimmed) throw new Error('İptal gerekçesi zorunludur.');
    if (trimmed.length > 200) throw new Error('İptal gerekçesi en fazla 200 karakter olabilir.');
  }

  const target = mockAppointments.find((a) => a.id === appointmentId);
  if (!target) throw new Error('Randevu bulunamadı.');

  if (hasReasonArg) {
    if (target.status !== 'Onaylandı' || target.isPast) {
      throw new Error('Yalnızca onaylanmış ve başlamamış randevular iptal edilebilir.');
    }
  } else if (target.status !== 'Beklemede' && target.status !== 'Onaylandı') {
    throw new Error('Yalnızca beklemedeki veya onaylanmış randevular iptal edilebilir.');
  }

  target.status = 'İptal edildi';
  target.canCancel = false;
  target.canDecide = false;
  target.cancelReason = trimmed || 'Öğrenci tarafından iptal edildi.';
  return { ...target };
},

  async saveNote(appointmentId, note) {
    if (!USE_MOCK) {
      return request(`/appointments/${appointmentId}/note`, {
        method: 'PUT',
        body: JSON.stringify({ note }),
      });
    }

    const cleanNote = note.trim();
    if (!cleanNote) throw new Error('Görüşme notu boş olamaz.');
    if (cleanNote.length > 1000) throw new Error('Görüşme notu en fazla 1000 karakter olabilir.');

    const target = mockAppointments.find((a) => a.id === appointmentId);
    if (!target) throw new Error('Randevu bulunamadı.');
    if (target.status !== 'Onaylandı' || !target.isPast) {
      throw new Error('Yalnızca geçmiş ve onaylanmış randevulara not eklenebilir.');
    }

    target.note = cleanNote;
    return { ...target };
  },
};

export const closedDayService = {
  async getMine(teacherId) {
    if (!USE_MOCK) {
      return request('/closed-days');
    }
    const today = toLocalIsoDate(new Date());
    return mockClosedDays
      .filter((c) => c.teacherId === Number(teacherId) && c.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(({ id, date, label, reason }) => ({ id, date, label, reason }));
  },

  async create(teacherId, date, reason) {
    if (!USE_MOCK) {
      return request('/closed-days', {
        method: 'POST',
        body: JSON.stringify({ date, reason }),
      });
    }

    const cleanReason = reason.trim();
    if (!date) throw new Error('Tarih zorunludur.');
    if (!cleanReason) throw new Error('Gerekçe zorunludur.');
    if (cleanReason.length > 200) throw new Error('Gerekçe en fazla 200 karakter olabilir.');

    const today = toLocalIsoDate(new Date());
    if (date < today) throw new Error('Geçmiş bir tarih kapatılamaz.');

    const [y, m, d] = date.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    if (dateObj.getDay() === 0 || dateObj.getDay() === 6) {
      throw new Error('Yalnızca hafta içi günler (Pazartesi–Cuma) kapatılabilir.');
    }

    if (mockClosedDays.some((c) => c.teacherId === Number(teacherId) && c.date === date)) {
      throw new Error('Bu gün zaten kapatılmış.');
    }

    const closedDay = {
      id: Date.now(),
      teacherId: Number(teacherId),
      date,
      label: formatDateLabel(dateObj),
      reason: cleanReason,
    };
    mockClosedDays.push(closedDay);

    let cancelledCount = 0;
    for (const apt of mockAppointments) {
      if (
        apt.teacherId === Number(teacherId) &&
        apt.date === date &&
        !apt.isPast &&
        (apt.status === 'Beklemede' || apt.status === 'Onaylandı')
      ) {
        apt.status = 'İptal edildi';
        apt.cancelReason = cleanReason;
        apt.canCancel = false;
        apt.canDecide = false;
        cancelledCount += 1;
      }
    }

    return {
      closedDay: { id: closedDay.id, date: closedDay.date, label: closedDay.label, reason: closedDay.reason },
      cancelledCount,
    };
  },

  async remove(closedDayId) {
    if (!USE_MOCK) {
      await request(`/closed-days/${closedDayId}`, {
        method: 'DELETE',
      });
      return;
    }

    const idx = mockClosedDays.findIndex((c) => c.id === closedDayId);
    if (idx === -1) throw new Error('Kapalı gün bulunamadı.');

    const today = toLocalIsoDate(new Date());
    if (mockClosedDays[idx].date < today) {
      throw new Error('Geçmiş bir kapalı gün yeniden açılamaz.');
    }

    mockClosedDays.splice(idx, 1);
  },
};

