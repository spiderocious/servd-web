/** The standard backend Money shape — confirmed live against GET /owner/reports/summary.
 * NOT the shape GET /plans uses for its `prices` field (see flagged.md FLAG-08) — don't route
 * plan prices through this. */
export interface Money {
  amount: number | string
  currency: string
  currencyCode: string
}

/**
 * `amount` may be a JS number or a quoted string — the backend quotes it when it exceeds the
 * JS-safe integer range so a big int64 doesn't silently round. Always go through this before doing
 * any arithmetic; never read `.amount` directly and assume it's a number.
 */
export function parseMoneyAmount(amount: number | string): bigint {
  return typeof amount === 'string' ? BigInt(amount) : BigInt(Math.trunc(amount))
}

const FORMATTERS = new Map<string, Intl.NumberFormat>()

function formatterFor(currencyCode: string): Intl.NumberFormat {
  let formatter = FORMATTERS.get(currencyCode)
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currencyCode,
      currencyDisplay: 'narrowSymbol',
    })
    FORMATTERS.set(currencyCode, formatter)
  }
  return formatter
}

/** Minor units -> a display string in the given currency, e.g. 150000 NGN -> "₦1,500.00". Never
 * assume NGN — always read `currencyCode` off the Money object itself. */
export function formatMoney(money: Money): string {
  const minorUnits = parseMoneyAmount(money.amount)
  // Intl.NumberFormat takes a Number; values beyond Number.MAX_SAFE_INTEGER lose precision here,
  // but that's a display-only concession (no arithmetic happens on this path) — anything doing
  // real math must stay on parseMoneyAmount's bigint.
  const major = Number(minorUnits) / 100
  return formatterFor(money.currencyCode).format(major)
}
