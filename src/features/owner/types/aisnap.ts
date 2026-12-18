import type { Money } from '@shared/utils/money'

export type AiSnapJobStatus = 'uploaded' | 'extracting' | 'review' | 'published' | 'failed'

export interface AiSnapDish {
  name: string
  price: Money
  confidence: number
  flags: string[]
}

export interface AiSnapCategory {
  name: string
  dishes: AiSnapDish[]
}

export interface AiSnapJobView {
  id: string
  status: AiSnapJobStatus
  sourceImageRefs: string[]
  extracted: AiSnapCategory[]
  publishedItemIds: string[]
  failureReason: string | null
  createdAt: string
}

export interface CreateAiSnapJobReq {
  imageRefs: string[]
  branchId?: string
  menuGroupId?: string
}

/** Field names (`name`, `priceMinor`) match the backend's wire tags exactly — they're overrides
 * for the extracted dish's name/price, not the full `MenuItemInput` field names. */
export interface AiSnapSelection {
  categoryIndex: number
  dishIndex: number
  name?: string
  priceMinor?: number
}

export interface PublishAiSnapJobReq {
  selections: AiSnapSelection[]
}
