import mongoose, { type QueryFilter } from 'mongoose';
import { Activity, type ActivityType } from '../models/activity';
import { Ticket, ticketPriorities, ticketStatuses, type TicketDocument } from '../models/tickets';
import { User, type UserRole } from '../models/user';
import { AppError } from './appError';

interface TicketInput {
  title?: string;
  description?: string;
  category?: string;
  priority?: (typeof ticketPriorities)[number];
  status?: (typeof ticketStatuses)[number];
  assignedTo?: string | null;
}

export interface TicketListQuery {
  q?: string;
  status?: (typeof ticketStatuses)[number];
  priority?: (typeof ticketPriorities)[number];
  category?: string;
  page: number;
  limit: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const ticketPopulate = [
  { path: 'createdBy', select: 'name username role' },
  { path: 'assignedTo', select: 'name username' }
];

function parseTicketInput(input: unknown, isAgent: boolean): TicketInput {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new AppError(400, 'A JSON object is required');
  }

  const body = input as Record<string, unknown>;
  const parsed: TicketInput = {};
  for (const field of ['title', 'description', 'category'] as const) {
    if (body[field] !== undefined) {
      if (typeof body[field] !== 'string') {
        throw new AppError(400, `${field} must be a string`);
      }
      const value = body[field].trim();
      const maxLength = field === 'title' ? 200 : field === 'category' ? 100 : 10000;
      if (!value || value.length > maxLength) {
        throw new AppError(400, `${field} must be between 1 and ${maxLength} characters`);
      }
      parsed[field] = value;
    }
  }

  if (body.priority !== undefined) {
    if (
      typeof body.priority !== 'string' ||
      !ticketPriorities.includes(body.priority as (typeof ticketPriorities)[number])
    ) {
      throw new AppError(400, `priority must be one of: ${ticketPriorities.join(', ')}`);
    }
    parsed.priority = body.priority as (typeof ticketPriorities)[number];
  }

  if (body.status !== undefined) {
    if (
      typeof body.status !== 'string' ||
      !ticketStatuses.includes(body.status as (typeof ticketStatuses)[number])
    ) {
      throw new AppError(400, `status must be one of: ${ticketStatuses.join(', ')}`);
    }
    parsed.status = body.status as (typeof ticketStatuses)[number];
  }

  if (body.assignedTo !== undefined) {
    if (!isAgent) {
      throw new AppError(403, 'Only agents can assign tickets');
    }
    if (body.assignedTo !== null && typeof body.assignedTo !== 'string') {
      throw new AppError(400, 'assignedTo must be a user ID or null');
    }
    parsed.assignedTo = body.assignedTo as string | null;
  }

  return parsed;
}

function parsePositiveInt(value: unknown, fallback: number, max: number): number {
  if (value === undefined) return fallback;
  const parsed = typeof value === 'string' ? Number(value) : value;
  if (typeof parsed !== 'number' || !Number.isInteger(parsed) || parsed < 1) {
    throw new AppError(400, 'page and limit must be positive integers');
  }
  return Math.min(parsed, max);
}

export function parseTicketListQuery(query: RequestQuery): TicketListQuery {
  const parsed: TicketListQuery = {
    page: parsePositiveInt(query.page, 1, 10000),
    limit: parsePositiveInt(query.limit, 8, 50)
  };

  if (query.q !== undefined) {
    if (typeof query.q !== 'string') {
      throw new AppError(400, 'q must be a string');
    }
    const q = query.q.trim();
    if (q.length > 100) {
      throw new AppError(400, 'q must be 100 characters or fewer');
    }
    if (q) parsed.q = q;
  }

  if (query.status !== undefined && query.status !== '' && query.status !== 'all') {
    if (
      typeof query.status !== 'string' ||
      !ticketStatuses.includes(query.status as (typeof ticketStatuses)[number])
    ) {
      throw new AppError(400, `status must be one of: ${ticketStatuses.join(', ')}`);
    }
    parsed.status = query.status as (typeof ticketStatuses)[number];
  }

  if (query.priority !== undefined && query.priority !== '' && query.priority !== 'all') {
    if (
      typeof query.priority !== 'string' ||
      !ticketPriorities.includes(query.priority as (typeof ticketPriorities)[number])
    ) {
      throw new AppError(400, `priority must be one of: ${ticketPriorities.join(', ')}`);
    }
    parsed.priority = query.priority as (typeof ticketPriorities)[number];
  }

  if (query.category !== undefined && query.category !== '' && query.category !== 'all') {
    if (typeof query.category !== 'string') {
      throw new AppError(400, 'category must be a string');
    }
    const category = query.category.trim();
    if (!category || category.length > 100) {
      throw new AppError(400, 'category must be between 1 and 100 characters');
    }
    parsed.category = category;
  }

  return parsed;
}

type RequestQuery = Record<string, unknown>;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function accessFilter(userId: string, role: UserRole): QueryFilter<TicketDocument> {
  return role === 'agent' ? {} : { createdBy: userId };
}

async function validateAssignee(assignedTo: string | null | undefined): Promise<void> {
  if (assignedTo === undefined || assignedTo === null) return;
  if (!mongoose.isValidObjectId(assignedTo)) {
    throw new AppError(400, 'assignedTo must be a valid user ID or null');
  }
  const user = await User.findById(assignedTo).select('role');
  if (!user || user.role !== 'user') {
    throw new AppError(400, 'assignedTo must reference an existing user account');
  }
}

function ensureRequiredFields(fields: TicketInput): void {
  for (const field of ['title', 'description', 'category'] as const) {
    if (!fields[field]) {
      throw new AppError(400, `${field} is required`);
    }
  }
}

async function recordActivity(input: {
  ticketId: string;
  actorId: string;
  type: ActivityType;
  message: string;
  from?: string | null;
  to?: string | null;
}): Promise<void> {
  await Activity.create({
    ticket: input.ticketId,
    actor: input.actorId,
    type: input.type,
    message: input.message,
    from: input.from ?? null,
    to: input.to ?? null
  });
}

async function assigneeLabel(assignedTo: unknown): Promise<string> {
  if (!assignedTo) return 'Unassigned';
  const id =
    typeof assignedTo === 'object' && assignedTo !== null && '_id' in assignedTo
      ? String((assignedTo as { _id: unknown })._id)
      : String(assignedTo);
  const user = await User.findById(id).select('name username');
  return user ? `${user.name} (@${user.username})` : 'Unassigned';
}

export async function listTickets(userId: string, role: UserRole, query: TicketListQuery) {
  const filter: QueryFilter<TicketDocument> = { ...accessFilter(userId, role) };

  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.category) filter.category = query.category;
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }, { category: pattern }];
  }

  const total = await Ticket.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const page = Math.min(query.page, totalPages);
  const tickets = await Ticket.find(filter)
    .populate(ticketPopulate)
    .sort({ createdAt: -1 })
    .skip((page - 1) * query.limit)
    .limit(query.limit);

  const pagination: Pagination = {
    page,
    limit: query.limit,
    total,
    totalPages: total === 0 ? 0 : totalPages
  };

  return { tickets, pagination };
}

export async function getTicketStats(userId: string, role: UserRole) {
  const match =
    role === 'agent'
      ? {}
      : { createdBy: new mongoose.Types.ObjectId(userId) };

  const [result] = await Ticket.aggregate<{
    total: { count: number }[];
    byStatus: { _id: string; count: number }[];
    byPriority: { _id: string; count: number }[];
    unassigned: { count: number }[];
    categories: { _id: string }[];
  }>([
    { $match: match },
    {
      $facet: {
        total: [{ $count: 'count' }],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        unassigned: [{ $match: { assignedTo: null } }, { $count: 'count' }],
        categories: [{ $group: { _id: '$category' } }, { $sort: { _id: 1 } }]
      }
    }
  ]);

  const statusCounts = Object.fromEntries(ticketStatuses.map((status) => [status, 0])) as Record<
    (typeof ticketStatuses)[number],
    number
  >;
  const priorityCounts = Object.fromEntries(
    ticketPriorities.map((priority) => [priority, 0])
  ) as Record<(typeof ticketPriorities)[number], number>;

  for (const row of result?.byStatus ?? []) {
    if (row._id in statusCounts) {
      statusCounts[row._id as (typeof ticketStatuses)[number]] = row.count;
    }
  }
  for (const row of result?.byPriority ?? []) {
    if (row._id in priorityCounts) {
      priorityCounts[row._id as (typeof ticketPriorities)[number]] = row.count;
    }
  }

  return {
    total: result?.total[0]?.count ?? 0,
    unassigned: result?.unassigned[0]?.count ?? 0,
    byStatus: statusCounts,
    byPriority: priorityCounts,
    categories: (result?.categories ?? []).map((row) => row._id).filter(Boolean)
  };
}

export async function getTicket(ticketId: string, userId: string, role: UserRole) {
  const ticket = await findTicket(ticketId);
  assertTicketAccess(ticket, userId, role);
  return ticket.populate(ticketPopulate);
}

export async function createTicket(input: unknown, userId: string, role: UserRole) {
  const fields = parseTicketInput(input, role === 'agent');
  ensureRequiredFields(fields);
  await validateAssignee(fields.assignedTo);
  const ticket = await Ticket.create({
    ...fields,
    createdBy: userId,
    priority: fields.priority ?? 'medium',
    status: fields.status ?? 'open'
  });

  await recordActivity({
    ticketId: ticket._id.toString(),
    actorId: userId,
    type: 'created',
    message: 'Ticket created'
  });

  if (fields.assignedTo) {
    await recordActivity({
      ticketId: ticket._id.toString(),
      actorId: userId,
      type: 'assigned',
      message: `Assigned to ${await assigneeLabel(fields.assignedTo)}`,
      to: fields.assignedTo
    });
  }

  return ticket.populate(ticketPopulate);
}

export async function updateTicket(
  ticketId: string,
  input: unknown,
  userId: string,
  role: UserRole
) {
  const ticket = await findTicket(ticketId);
  assertTicketAccess(ticket, userId, role);

  const fields = parseTicketInput(input, role === 'agent');
  if (Object.keys(fields).length === 0) {
    throw new AppError(400, 'At least one editable ticket field is required');
  }
  await validateAssignee(fields.assignedTo);

  const previous = {
    title: ticket.title,
    description: ticket.description,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    assignedTo: ticket.assignedTo ? ticket.assignedTo.toString() : null
  };

  Object.assign(ticket, fields);
  await ticket.save();

  if (fields.status && fields.status !== previous.status) {
    await recordActivity({
      ticketId,
      actorId: userId,
      type: 'status_changed',
      message: `Status changed from ${previous.status.replace('_', ' ')} to ${fields.status.replace('_', ' ')}`,
      from: previous.status,
      to: fields.status
    });
  }

  if (fields.priority && fields.priority !== previous.priority) {
    await recordActivity({
      ticketId,
      actorId: userId,
      type: 'priority_changed',
      message: `Priority changed from ${previous.priority} to ${fields.priority}`,
      from: previous.priority,
      to: fields.priority
    });
  }

  if (fields.assignedTo !== undefined && fields.assignedTo !== previous.assignedTo) {
    await recordActivity({
      ticketId,
      actorId: userId,
      type: 'assigned',
      message: `Assignment changed from ${await assigneeLabel(previous.assignedTo)} to ${await assigneeLabel(fields.assignedTo)}`,
      from: previous.assignedTo,
      to: fields.assignedTo
    });
  }

  const contentChanged =
    (fields.title !== undefined && fields.title !== previous.title) ||
    (fields.description !== undefined && fields.description !== previous.description) ||
    (fields.category !== undefined && fields.category !== previous.category);

  if (contentChanged) {
    await recordActivity({
      ticketId,
      actorId: userId,
      type: 'updated',
      message: 'Ticket details updated'
    });
  }

  return ticket.populate(ticketPopulate);
}

export async function deleteTicket(ticketId: string, userId: string, role: UserRole) {
  const ticket = await findTicket(ticketId);
  assertTicketAccess(ticket, userId, role);
  await Activity.deleteMany({ ticket: ticket._id });
  await ticket.deleteOne();
}

export async function listTicketActivity(ticketId: string, userId: string, role: UserRole) {
  const ticket = await findTicket(ticketId);
  assertTicketAccess(ticket, userId, role);

  const hasCreated = await Activity.exists({ ticket: ticket._id, type: 'created' });
  if (!hasCreated) {
    await Activity.create({
      ticket: ticket._id,
      actor: ticket.createdBy,
      type: 'created',
      message: 'Ticket created',
      createdAt: ticket.createdAt
    });
  }

  return Activity.find({ ticket: ticket._id })
    .populate('actor', 'name username role')
    .sort({ createdAt: 1 });
}

export async function addTicketComment(
  ticketId: string,
  input: unknown,
  userId: string,
  role: UserRole
) {
  const ticket = await findTicket(ticketId);
  assertTicketAccess(ticket, userId, role);

  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new AppError(400, 'A JSON object is required');
  }
  const body = (input as Record<string, unknown>).body;
  if (typeof body !== 'string' || !body.trim() || body.trim().length > 2000) {
    throw new AppError(400, 'Comment must be between 1 and 2000 characters');
  }

  const activity = await Activity.create({
    ticket: ticket._id,
    actor: userId,
    type: 'comment',
    message: body.trim()
  });

  ticket.updatedAt = new Date();
  await ticket.save();

  return activity.populate('actor', 'name username role');
}

async function findTicket(ticketId: string) {
  if (!mongoose.isValidObjectId(ticketId)) {
    throw new AppError(404, 'Ticket not found');
  }
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new AppError(404, 'Ticket not found');
  }
  return ticket;
}

function assertTicketAccess(
  ticket: { createdBy: { toString(): string } },
  userId: string,
  role: UserRole
) {
  if (role !== 'agent' && ticket.createdBy.toString() !== userId) {
    throw new AppError(404, 'Ticket not found');
  }
}
