export const ticketPriorities = ['low', 'medium', 'high', 'urgent'] as const
export const ticketStatuses = ['open', 'in_progress', 'resolved', 'closed'] as const
export const activityTypes = [
  'created',
  'updated',
  'status_changed',
  'priority_changed',
  'assigned',
  'comment',
] as const

export type TicketPriority = (typeof ticketPriorities)[number]
export type TicketStatus = (typeof ticketStatuses)[number]
export type ActivityType = (typeof activityTypes)[number]
export type UserRole = 'user' | 'agent'

export interface PublicUser {
  id: string
  name: string
  username: string
  role: UserRole
  createdAt: string
}

export interface TicketPerson {
  _id?: string
  id?: string
  name: string
  username: string
  role?: UserRole
}

export interface Ticket {
  _id: string
  title: string
  description: string
  category: string
  priority: TicketPriority
  status: TicketStatus
  createdBy: string | TicketPerson
  assignedTo: string | TicketPerson | null
  createdAt: string
  updatedAt: string
}

export interface TicketInput {
  title: string
  description: string
  category: string
  priority: TicketPriority
  status?: TicketStatus
  assignedTo?: string | null
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface TicketListParams {
  q?: string
  status?: TicketStatus | 'all'
  priority?: TicketPriority | 'all'
  category?: string
  page?: number
  limit?: number
}

export interface TicketListResponse {
  tickets: Ticket[]
  pagination: Pagination
}

export interface TicketStats {
  total: number
  unassigned: number
  byStatus: Record<TicketStatus, number>
  byPriority: Record<TicketPriority, number>
  categories: string[]
}

export interface TicketActivity {
  _id: string
  type: ActivityType
  message: string
  from: string | null
  to: string | null
  actor: string | TicketPerson
  createdAt: string
}

export interface AuthResponse {
  token: string
  user: PublicUser
}
