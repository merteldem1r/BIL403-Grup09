const isProduction = process.env.NODE_ENV === 'production'

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET ortam değişkeni production ortamında zorunludur.')
}

export const config = {
  // Geliştirmede sabit bir varsayılan kullanılır ki `node --watch` yeniden başlatınca oturumlar düşmesin.
  jwtSecret: process.env.JWT_SECRET || 'gelistirme-icin-gizli-anahtar-degistirin',
  jwtExpiresIn: '7d',
  bcryptRounds: 10,
  // Örnek öğretim üyesi hesapları production'da eklenmez (H9). Yalnız bilinçli bir demo için SEED_DEMO=true ile açılır.
  seedDemoAccounts: !isProduction || process.env.SEED_DEMO === 'true',
}
