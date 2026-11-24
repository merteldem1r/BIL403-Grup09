// Testler için ortak yardımcılar.
// Her test dosyası `node --test` altında ayrı bir süreçte çalışır,
// bu yüzden her dosya kendi bellek içi (in-memory) veritabanını alır.
process.env.DB_PATH = ':memory:'

const { default: app } = await import('../src/app.js')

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
