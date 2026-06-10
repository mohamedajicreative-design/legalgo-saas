export default () => ({
  app: {
    name: process.env.APP_NAME ?? 'LegalGo',
    port: Number(process.env.APP_PORT ?? 3001),
    url: process.env.APP_URL ?? 'http://localhost:3001',
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    nodeEnv: process.env.NODE_ENV ?? 'development',
  },
  database: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 3306),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
    logging: process.env.DB_LOGGING === 'true',
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  },
  security: {
    bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 12),
    corsOrigins: process.env.CORS_ORIGINS ?? '',
    rateLimitTtl: Number(process.env.RATE_LIMIT_TTL ?? 60),
    rateLimitMax: Number(process.env.RATE_LIMIT_MAX ?? 100),
    passwordResetExpiresMinutes: Number(process.env.PASSWORD_RESET_EXPIRES_MINUTES ?? 60),
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    currency: process.env.STRIPE_CURRENCY ?? 'eur',
    mockCheckout: process.env.STRIPE_MOCK_CHECKOUT === 'true',
  },
  mail: {
    provider: process.env.MAIL_PROVIDER ?? 'smtp',
    apiToken: process.env.MAILTRAP_API_TOKEN,
    fromEmail: process.env.MAIL_FROM_EMAIL ?? 'hello@demomailtrap.co',
    fromName: process.env.MAIL_FROM_NAME ?? 'LegalGo',
    from:
      process.env.MAIL_FROM ??
      `${process.env.MAIL_FROM_NAME ?? 'LegalGo'} <${process.env.MAIL_FROM_EMAIL ?? 'hello@demomailtrap.co'}>`,
    adminTo: process.env.MAIL_ADMIN_TO,
    disabled: process.env.MAIL_DISABLED === 'true',
    smtp: {
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT ?? 587),
      secure: process.env.MAIL_SECURE === 'true',
      user: process.env.MAIL_USER,
      password: process.env.MAIL_PASSWORD,
    },
  },
  pappers: {
    apiKey: process.env.PAPPERS_API_KEY,
  },
  uploads: {
    dir: process.env.UPLOAD_DIR ?? 'uploads',
    maxSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB ?? 10),
  },
});
