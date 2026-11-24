// Testler için ortak yardımcılar.
// Her test dosyası `node --test` altında ayrı bir süreçte çalışır,
// bu yüzden her dosya kendi bellek içi (in-memory) veritabanını alır.
process.env.DB_PATH = ':memory:'

const { default: app } = await import('../src/app.js')

/** Uygulamayı rastgele boş bir portta başlatır. */
export function startTestServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const baseUrl = `http://localhost:${server.address().port}/api`
      resolve({ baseUrl, close: () => server.close() })
    })
  })
}
