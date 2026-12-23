import type {
  AuthResponse,
  PublicUser,
  Ticket,
  TicketActivity,
  TicketInput,
  TicketListParams,
  TicketListResponse,
  TicketStats,
  UserRole,
} from './types'

const PRODUCTION_API_URL = 'https://ticket-api-gateway.onrender.com'
const LOCAL_API_URL = 'http://localhost:3000'
const API_URL = (
  import.meta.env.PROD
    ? PRODUCTION_API_URL
    : (import.meta.env.VITE_API_URL ?? LOCAL_API_URL)
).replace(/\/$/, '')
const TOKEN_KEY = 'lumen.token'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const token = getStoredToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(0, 'Cannot reach the API gateway.')
  }

  if (response.status === 204) {
    return undefined as T
  }

  const payload = (await response.json().catch(() => null)) as
    | { error?: string }
    | T
    | null

  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && payload.error
        ? payload.error
        : `Request failed (${response.status})`
    throw new ApiError(response.status, message)
  }

  return payload as T
}

export const api = {
  register(body: { name: string; username: string; password: string; role: UserRole }) {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },
  login(body: { username: string; password: string }) {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },
  me() {
    return request<{ user: PublicUser }>('/api/auth/me')
  },
  listTickets(params: TicketListParams = {}) {
    const search = new URLSearchParams()
    if (params.q) search.set('q', params.q)
    if (params.status && params.status !== 'all') search.set('status', params.status)
    if (params.priority && params.priority !== 'all') search.set('priority', params.priority)
    if (params.category && params.category !== 'all') search.set('category', params.category)
    if (params.page) search.set('page', String(params.page))
    if (params.limit) search.set('limit', String(params.limit))
    const query = search.toString()
    return request<TicketListResponse>(`/api/tickets${query ? `?${query}` : ''}`)
  },
  ticketStats() {
    return request<{ stats: TicketStats }>('/api/tickets/stats')
  },
  listActivity(id: string) {
    return request<{ activity: TicketActivity[] }>(`/api/tickets/${id}/activity`)
  },
  addComment(id: string, body: string) {
    return request<{ activity: TicketActivity }>(`/api/tickets/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    })
  },
  getTicket(id: string) {
    return request<{ ticket: Ticket }>(`/api/tickets/${id}`)
  },
  createTicket(body: TicketInput) {
    return request<{ ticket: Ticket }>('/api/tickets', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },
  updateTicket(id: string, body: Partial<TicketInput>) {
    return request<{ ticket: Ticket }>(`/api/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    })
  },
  deleteTicket(id: string) {
    return request<void>(`/api/tickets/${id}`, { method: 'DELETE' })
  },
  listUsers() {
    return request<{ users: PublicUser[] }>('/api/users')
  },
}
