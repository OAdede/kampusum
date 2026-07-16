export function normalizePostgresConnectionString(connectionString: string): string {
  try {
    const url = new URL(connectionString);
    const sslMode = url.searchParams.get("sslmode");
    if (sslMode === "require" || sslMode === "prefer" || sslMode === "verify-ca") {
      url.searchParams.set("sslmode", "verify-full");
    }
    return url.toString();
  } catch {
    return connectionString;
  }
}

export function postgresSchemaFromConnectionString(connectionString: string): string | undefined {
  try {
    const schema = new URL(connectionString).searchParams.get("schema")?.trim();
    return schema && /^[a-z_][a-z0-9_]{0,62}$/u.test(schema) ? schema : undefined;
  } catch {
    return undefined;
  }
}
