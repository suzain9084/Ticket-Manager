import type { Request, Response } from 'express';
import { getCurrentUser, listAssignableUsers, login, register } from '../service/authService';

export async function registerUser(req: Request, res: Response): Promise<void> {
  const result = await register(req.body);
  res.status(201).json(result);
}

export async function loginUser(req: Request, res: Response): Promise<void> {
  res.json(await login(req.body));
}

export async function currentUser(req: Request, res: Response): Promise<void> {
  res.json({ user: await getCurrentUser(req.auth!.sub) });
}

export async function listUsers(req: Request, res: Response): Promise<void> {
  res.json({ users: await listAssignableUsers(req.auth!.role) });
}
