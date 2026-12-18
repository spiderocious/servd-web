export interface OwnerTable {
  id: string
  branchId: string
  areaId: string | null
  label: string
  /** FLAG-12: short code, e.g. "T1". */
  tag?: string | null
  /** FLAG-12: free text, e.g. "Window seat". */
  note?: string | null
  seats: number
  status: 'active' | 'paused'
  createdAt: string
  qrUrl?: string
  scansToday?: number
  /** FLAG-13: only populated on GET /owner/tables/:id (single table), omitted on the list view. */
  menuGroupIds?: string[]
}

export interface OwnerArea {
  id: string
  branchId: string
  name: string
  sortOrder: number
  tableCount?: number
}

export interface TableQrInfo {
  tableId: string
  label: string
  token: string
  url: string
}
