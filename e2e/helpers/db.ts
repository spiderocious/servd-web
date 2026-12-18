import { execFileSync } from 'node:child_process'

/**
 * Dev-only: no endpoint returns a table's raw QR token by business name (only by the table's own
 * id, which these helpers don't have without first scraping the UI's rendered QR URL). We read it
 * directly from Postgres the same way readOtpFromRedis reads the OTP from Redis — a thin, local,
 * dev-only shortcut, not something any screen or real flow depends on.
 */
const DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://feranmi@localhost:5432/servd_dev?sslmode=disable'

function psql(sql: string): string {
  return execFileSync('psql', [DATABASE_URL, '-t', '-A', '-c', sql]).toString().trim()
}

/**
 * Looks up by business name only, not table label: the new-table flow's suggested default label
 * ("Table N") is drawn from a counter that isn't scoped per-business in a way this helper can
 * predict, so asserting on a specific label here would be fragile. Each e2e spec that calls this
 * creates exactly one table for its freshly-signed-up business, so "the business's only table" is
 * an unambiguous, stable thing to select.
 */
export function readOnlyTableToken(businessName: string): string {
  const token = psql(
    `select tt.token from table_tokens tt
     join tables t on t.id = tt.table_id
     join businesses b on b.id = t.business_id
     where b.name = '${businessName.replace(/'/g, "''")}'
     order by tt.created_at desc limit 1;`,
  )
  if (!token) throw new Error(`No table token found for business "${businessName}"`)
  return token
}

export function readItemIdByName(businessName: string, itemName: string): string {
  const id = psql(
    `select i.id from items i
     join businesses b on b.id = i.business_id
     where b.name = '${businessName.replace(/'/g, "''")}' and i.name = '${itemName.replace(/'/g, "''")}'
     order by i.created_at desc limit 1;`,
  )
  if (!id) throw new Error(`No item found for business "${businessName}" item "${itemName}"`)
  return id
}
