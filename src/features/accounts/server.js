import "server-only";
import pg from "pg";
import { getTikTokConfig } from "./config";
import { createAccountRepository } from "./repository";
import { createTikTokProvider } from "./provider";
import { createAccountsService } from "./accountsService";
let pool;
const cache = new Map();
export function accountsService(userId) {
  const config = getTikTokConfig();
  if (!pool) {
    const url = new URL(config.databaseUrl);
    for (const key of [...url.searchParams.keys()]) if (key.startsWith("ssl")) url.searchParams.delete(key);
    pool = new pg.Pool({ connectionString: url.href, max: 1, idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000, statement_timeout: 5000, query_timeout: 6000, ssl: { rejectUnauthorized: true, ...(config.databaseCa && { ca: config.databaseCa }) } });
    pool.on("error", () => { /* Never log connection strings, SQL or tokens. */ });
  }
  return createAccountsService({ repository: createAccountRepository(pool),
    provider: createTikTokProvider(config), config, cache }, userId);
}
