import type { Money } from '@shared/utils/money'

export type PayoutStatus =
  | 'requested'
  | 'approved'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'rejected'

export interface PayoutAccount {
  id: string
  bankCode: string
  accountNumber: string // masked by the backend, last 4 digits only
  accountName: string
  verified: boolean
  isDefault: boolean
  createdAt: string
}

export interface Payout {
  id: string
  accountId: string | null
  amount: Money
  status: PayoutStatus
  providerRef: string | null
  receiptPdf: string | null
  failureReason: string | null
  createdAt: string
  completedAt: string | null
}

export interface PayoutBalance {
  available: Money
}

export interface Bank {
  code: string
  name: string
}

export interface NameEnquiry {
  accountName: string
  resolved: boolean
}
