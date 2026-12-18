import { describe, expect, it } from 'vitest'
import { formatMoney, parseMoneyAmount } from './money'

describe('parseMoneyAmount', () => {
  it('parses a plain number', () => {
    expect(parseMoneyAmount(150000)).toBe(150000n)
  })

  it('parses a quoted string (JS-unsafe-integer case)', () => {
    expect(parseMoneyAmount('9007199254740993')).toBe(9007199254740993n)
  })

  it('handles zero', () => {
    expect(parseMoneyAmount(0)).toBe(0n)
  })
})

describe('formatMoney', () => {
  it('formats NGN minor units as a display string', () => {
    expect(formatMoney({ amount: 150000, currency: 'NGN', currencyCode: 'NGN' })).toContain('1,500.00')
  })

  it('formats a string amount the same as the equivalent number', () => {
    const fromString = formatMoney({ amount: '150000', currency: 'NGN', currencyCode: 'NGN' })
    const fromNumber = formatMoney({ amount: 150000, currency: 'NGN', currencyCode: 'NGN' })
    expect(fromString).toBe(fromNumber)
  })

  it('reads currencyCode rather than assuming NGN', () => {
    const usd = formatMoney({ amount: 100, currency: 'USD', currencyCode: 'USD' })
    expect(usd).toContain('1.00')
  })

  it('formats zero', () => {
    expect(formatMoney({ amount: 0, currency: 'NGN', currencyCode: 'NGN' })).toContain('0.00')
  })
})
