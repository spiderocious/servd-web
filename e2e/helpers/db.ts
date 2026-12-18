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

/**
 * Test-only DB poke, same spirit as reading the OTP straight from Redis (helpers/otp.ts).
 *
 * New gap found writing waiter.spec.ts (flagged-kitchen.md): no screen anywhere in the real
 * product — not the owner's table screen, not any staff screen — ever calls the real
 * `POST /staff/branches/:branchId/sessions` (open a table session). A guest's QR order only
 * attaches to a session if one is already open (order.service.go's PlaceOrder calls
 * GetOpenSessionForTable, never opens one), and creating the table doesn't open one either. So a
 * real walk-in, ordering today, never shows as occupied on the real GAP-9 floor plan. This insert
 * stands in for that missing "seat this table" product action so the test can still drive the real
 * floor/assign/seated screens end to end; never do this through apiClient/EP in application code.
 */
export function openTableSessionForBusiness(businessName: string): void {
  const sql = `
    INSERT INTO table_sessions (business_id, branch_id, table_id)
    SELECT t.business_id, t.branch_id, t.id FROM tables t
    JOIN businesses b ON b.id = t.business_id
    WHERE b.name = '${businessName.replace(/'/g, "''")}'
    ORDER BY t.created_at DESC LIMIT 1;
  `
  execFileSync('psql', [DATABASE_URL, '-c', sql])
}
