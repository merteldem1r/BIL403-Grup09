// Testler için ortak yardımcılar.
// Her test dosyası `node --test` altında ayrı bir süreçte çalışır,
// bu yüzden her dosya kendi bellek içi (in-memory) veritabanını alır.
process.env.DB_PATH = ':memory:'

const { default: app } = await import('../src/app.js')

/** Doğrudan veri hazırlamak için (ör. dolu dilim). Yalnız testlerde. */
export const { default: db } = await import('../src/db.js')

const { minutesUntil, nowInIstanbul } = await import('../src/lib/time.js')

/**
 * Şu andan en az `minMinutes` dakika sonra başlayan ilk dilim.
 * Listenin ilk dilimi birkaç dakika sonra olabilir (ör. CI gündüz 16:13'te çalışırsa 16:15);
 * 30 dakika kuralı ya da dakika dönümünde isPast'e geçiş testi saate bağımlı yapmasın diye kullanılır.
 */
export function slotStartingAfter(slots, minMinutes = 60) {
  const now = nowInIstanbul()
  const slot = slots.find((s) => minutesUntil(s.date, s.startTime, now) >= minMinutes)
  if (!slot) throw new Error(`${minMinutes} dakikadan sonra başlayan boş dilim yok`)
  return slot
}

/**
 * Uygulamayı rastgele boş bir portta başlatır.
 * Dönen `request(method, path, { body, token })` → `{ status, body }`.
 */
export function startTestServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const baseUrl = `http://localhost:${server.address().port}/api`

      async function request(method, path, { body, token } = {}) {
        const res = await fetch(`${baseUrl}${path}`, {
          method,
          headers: {
            ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
        })
        return { status: res.status, body: await res.json().catch(() => null) }
      }

      resolve({ baseUrl, request, close: () => server.close() })
    })
  })
}

/** Seed'deki örnek öğretim üyesi (src/seed.js) */
export const SEED_TEACHER = { email: 'ahmet@medeniyet.edu.tr', password: 'password123' }

/** Giriş yapar ya da kayıt olur ve token döner. */
export async function tokenFor(api, { email, password, register = false }) {
  const res = await api.request('POST', register ? '/auth/register' : '/auth/login', {
    body: { email, password },
  })
  if (!res.body?.token) throw new Error(`Token alınamadı: ${JSON.stringify(res.body)}`)
  return res.body.token
}
