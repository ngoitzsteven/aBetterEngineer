// All configuration, read from environment variables in one place. Secrets never live in the code.
// For local development, put values in api/.env (ignored by git): npm start loads it.
export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  let sessionSecret = env.SESSION_SECRET;
  if (!sessionSecret) {
    if (production) throw new Error('SESSION_SECRET must be set in production. See .env.example.');
    // A random secret per run: fine for development, but everyone is logged out when the server restarts.
    sessionSecret = crypto.randomUUID();
    console.warn('SESSION_SECRET is not set: using a random one. Sessions end when the server restarts.');
  }
  return {
    port: Number(env.PORT ?? 4000),
    dbFile: env.DB_FILE ?? 'data/tasks.db',
    allowedOrigin: env.ALLOWED_ORIGIN ?? 'http://localhost:3333',
    sessionSecret,
    requireLogin: env.REQUIRE_LOGIN === 'true',
  };
}
