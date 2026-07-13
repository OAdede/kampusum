const LEGACY_SSL_MODE = /([?&])sslmode=(prefer|require|verify-ca)(?=(&|$))/i;

export function normalizeDatabaseUrl(connectionString: string): string {
  return connectionString.replace(LEGACY_SSL_MODE, "$1sslmode=verify-full");
}
