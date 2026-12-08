import knex, { Knex } from 'knex';
// @ts-ignore
import knexConfig from '../../knexfile.js';
import { env } from './env.js';

const environment = env.NODE_ENV || 'development';
const config = (knexConfig as Record<string, Knex.Config>)[environment];

export const db: Knex = knex(config);

/**
 * Calculate exponential backoff delay (capped at maxDelayMs)
 */
export function calculateBackoffDelay(
  attempt: number,
  baseDelayMs = 1000,
  maxDelayMs = 16000
): number {
  return Math.min(baseDelayMs * Math.pow(2, Math.max(0, attempt - 1)), maxDelayMs);
}

/**
 * Health check helper with exponential backoff retries (for Docker & Railway cold starts)
 */
export async function assertDatabaseConnection(
  maxRetries = 5,
  baseDelayMs = 1000,
  maxDelayMs = 16000
): Promise<void> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await db.raw('SELECT 1 + 1 AS check_status');
      console.log('✅ [Database] Knex connection established successfully.');
      return;
    } catch (err: any) {
      if (attempt < maxRetries) {
        const backoffMs = calculateBackoffDelay(attempt, baseDelayMs, maxDelayMs);
        console.warn(
          `⚠️ [Database] Connection attempt ${attempt}/${maxRetries} failed: ${err.message}. Retrying in ${backoffMs}ms (exponential backoff)...`
        );
        await new Promise((r) => setTimeout(r, backoffMs));
      } else {
        throw new Error(`Failed to connect to MySQL after ${maxRetries} attempts: ${err.message}`);
      }
    }
  }
}
