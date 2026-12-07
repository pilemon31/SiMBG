/**
 * Nilai bawaan variabel lingkungan untuk deployment Vercel, supaya di
 * dashboard Vercel cukup mengisi APP_KEY, TURSO_DATABASE_URL, dan
 * TURSO_AUTH_TOKEN. Nilai yang sudah diisi di dashboard tidak ditimpa.
 */
export function applyEnvDefaults() {
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL

  const defaults = {
    NODE_ENV: 'production',
    HOST: '0.0.0.0',
    PORT: '3000',
    LOG_LEVEL: 'info',
    APP_URL: productionHost ? `https://${productionHost}` : 'http://localhost:3000',
    SESSION_DRIVER: 'cookie',
    LIMITER_STORE: 'memory',
    TRUST_PROXY: 'true',
    PARAMETERS_READONLY: 'true',
  }

  for (const [key, value] of Object.entries(defaults)) {
    if (!process.env[key]) process.env[key] = value
  }
}
