import type { Request, Response } from 'express';
import {
  addTicketComment,
  createTicket,
  deleteTicket,
  getTicket,
  getTicketStats,
  listTicketActivity,
  listTickets,
  parseTicketListQuery,
  updateTicket
} from '../service/ticketService';
import { AppError } from '../service/appError';

function getTicketId(req: Request): string {
  const { id } = req.params;
  if (typeof id !== 'string') {
    throw new AppError(400, 'Ticket ID is required');
  }
  return id;
}

export async function list(req: Request, res: Response): Promise<void> {
  const query = parseTicketListQuery(req.query as Record<string, unknown>);
  res.json(await listTickets(req.auth!.sub, req.auth!.role, query));
}

export async function stats(req: Request, res: Response): Promise<void> {
  res.json({ stats: await getTicketStats(req.auth!.sub, req.auth!.role) });
}

export async function get(req: Request, res: Response): Promise<void> {
  res.json({ ticket: await getTicket(getTicketId(req), req.auth!.sub, req.auth!.role) });
}

export async function create(req: Request, res: Response): Promise<void> {
  res.status(201).json({
    ticket: await createTicket(req.body, req.auth!.sub, req.auth!.role)
  });
}

export async function update(req: Request, res: Response): Promise<void> {
  res.json({
    ticket: await updateTicket(getTicketId(req), req.body, req.auth!.sub, req.auth!.role)
  });
}

export async function remove(req: Request, res: Response): Promise<void> {
  await deleteTicket(getTicketId(req), req.auth!.sub, req.auth!.role);
  res.status(204).end();
}

export async function activity(req: Request, res: Response): Promise<void> {
  res.json({
    activity: await listTicketActivity(getTicketId(req), req.auth!.sub, req.auth!.role)
  });
}

export async function comment(req: Request, res: Response): Promise<void> {
  res.status(201).json({
    activity: await addTicketComment(getTicketId(req), req.body, req.auth!.sub, req.auth!.role)
  });
}
