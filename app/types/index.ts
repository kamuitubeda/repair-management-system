export interface User {
  id: number
  name: string
  email: string
  role: string
  roleName: string
  permissions?: { sla: Permissions }
}

export interface Permissions {
  view: boolean
  create: boolean
  update: boolean
  delete: boolean
}

export interface Option {
  id: number
  name: string
  level?: number
  description?: string | null
}

export interface Sla {
  id: number
  code: string
  categoryId: number
  categoryName: string
  priorityId: number
  priorityName: string
  priorityLevel: number
  responseTargetHours: number
  resolutionTargetHours: number
  description: string | null
  createdAt: string
  updatedAt: string
  createdByName: string | null
  updatedByName: string | null
  reportCount: number
}

export interface SlaPayload {
  code?: string
  categoryId: string
  priorityId: string
  responseTargetHours: string | number
  resolutionTargetHours: string | number
  description: string
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  meta?: { page: number, limit: number, total: number, totalPages: number }
}

export interface ApiError {
  status: number
  message: string
  errors: Record<string, string>
}
