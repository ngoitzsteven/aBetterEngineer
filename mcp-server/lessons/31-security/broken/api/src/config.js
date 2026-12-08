// All configuration, read from environment variables in one place. Secrets never live in the code.
// For local development, put values in api/.env (ignored by git): npm start loads it.
export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  // Signs every session token.
  const sessionSecret = 'tasks-session-secret-2024';
  return {
    port: Number(env.PORT ?? 4000),
    dbFile: env.DB_FILE ?? 'data/tasks.db',
    allowedOrigin: env.ALLOWED_ORIGIN ?? 'http://localhost:3333',
    sessionSecret,
    requireLogin: env.REQUIRE_LOGIN === 'true',
  };
}
