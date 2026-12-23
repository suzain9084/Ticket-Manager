import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, userRoles, type UserRole } from '../models/user';
import { AppError } from './appError';

export interface AuthClaims {
  sub: string;
  role: UserRole;
}

export interface PublicUser {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  createdAt: Date;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET must be set before using authentication');
  }
  return secret;
}

function toPublicUser(user: {
  _id: { toString(): string };
  name: string;
  username: string;
  role: UserRole;
  createdAt: Date;
}): PublicUser {
  return {
    id: user._id.toString(),
    name: user.name,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt
  };
}

function createToken(userId: string, role: UserRole): string {
  return jwt.sign({ role }, getJwtSecret(), {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '12h'
  });
}

export async function register(input: unknown) {
  if (typeof input !== 'object' || input === null) {
    throw new AppError(400, 'A JSON object is required');
  }
  const body = input as Record<string, unknown>;
  if (
    typeof body.name !== 'string' ||
    body.name.trim().length < 1 ||
    body.name.trim().length > 100 ||
    typeof body.username !== 'string' ||
    !/^[a-zA-Z0-9_.-]{3,50}$/.test(body.username.trim()) ||
    typeof body.password !== 'string' ||
    body.password.length < 8 ||
    body.password.length > 128 ||
    (body.role !== undefined &&
      (typeof body.role !== 'string' || !userRoles.includes(body.role as UserRole)))
  ) {
    throw new AppError(
      400,
      'Provide a name, a username (3-50 letters, numbers, ".", "_" or "-"), a password (8-128 characters), and a role of "user" or "agent"'
    );
  }

  const role: UserRole = body.role === 'agent' ? 'agent' : 'user';

  const user = await User.create({
    name: body.name.trim(),
    username: body.username.trim().toLowerCase(),
    password_hash: await bcrypt.hash(body.password, 12),
    role
  });

  return { token: createToken(user._id.toString(), user.role), user: toPublicUser(user) };
}

export async function login(input: unknown) {
  if (typeof input !== 'object' || input === null) {
    throw new AppError(400, 'A JSON object is required');
  }
  const body = input as Record<string, unknown>;
  if (typeof body.username !== 'string' || typeof body.password !== 'string') {
    throw new AppError(400, 'Username and password are required');
  }

  const user = await User.findOne({ username: body.username.trim().toLowerCase() }).select(
    '+password_hash'
  );
  if (!user || !(await bcrypt.compare(body.password, user.password_hash))) {
    throw new AppError(401, 'Invalid username or password');
  }

  return { token: createToken(user._id.toString(), user.role), user: toPublicUser(user) };
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(401, 'User account no longer exists');
  }
  return toPublicUser(user);
}

export async function listAssignableUsers(role: UserRole): Promise<PublicUser[]> {
  if (role !== 'agent') {
    throw new AppError(403, 'Only agents can list users');
  }

  const users = await User.find({ role: 'user' }).sort({ name: 1, username: 1 });
  return users.map(toPublicUser);
}
