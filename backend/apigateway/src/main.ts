import { existsSync } from 'node:fs';
import { ServerResponse } from 'node:http';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import jwt from 'jsonwebtoken';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

type UserRole = 'user' | 'agent';

interface GatewayConfig {
  port: number;
  jwtSecret: string;
  userAppUrl: string;
  agentAppUrl: string;
  frontendOrigins: string[];
}

interface AuthenticatedRequest extends Request {
  userRole?: UserRole;
}

function isUserRole(role: unknown): role is UserRole {
  return role === 'user' || role === 'agent';
}

const PRODUCTION_USER_APP_URL = 'https://ticket-user-app.onrender.com';
const LOCAL_USER_APP_URL = 'http://localhost:3001';

function isHostedEnvironment(): boolean {
  return process.env.RENDER === 'true' || process.env.NODE_ENV === 'production';
}

function isLoopbackUrl(value: string): boolean {
  try {
    const hostname = new URL(value).hostname;
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
  } catch {
    return false;
  }
}

function defaultServiceUrl(): string {
  return isHostedEnvironment() ? PRODUCTION_USER_APP_URL : LOCAL_USER_APP_URL;
}

function readServiceUrl(name: string): string {
  const configured = process.env[name]?.trim();
  const value =
    !configured || (isHostedEnvironment() && isLoopbackUrl(configured))
      ? defaultServiceUrl()
      : configured;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid URL`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`${name} must use HTTP or HTTPS`);
  }
  return value.replace(/\/$/, '');
}

const DEFAULT_FRONTEND_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'https://ticket-manager-zeta.vercel.app'
];

function readFrontendOrigins(): string[] {
  const raw = process.env.FRONTEND_ORIGINS ?? DEFAULT_FRONTEND_ORIGINS.join(',');
  const origins = [
    ...new Set(
      [...raw.split(','), ...DEFAULT_FRONTEND_ORIGINS]
        .map((origin) => origin.trim())
        .filter(Boolean)
    )
  ];

  if (origins.length === 0) {
    throw new Error('FRONTEND_ORIGINS must include at least one origin');
  }

  for (const origin of origins) {
    let url: URL;
    try {
      url = new URL(origin);
    } catch {
      throw new Error(`FRONTEND_ORIGINS contains an invalid origin: ${origin}`);
    }
    if (url.origin !== origin) {
      throw new Error(`FRONTEND_ORIGINS must contain origins only: ${origin}`);
    }
  }

  return origins;
}

function readConfig(): GatewayConfig {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET must be set before starting the API gateway');
  }

  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  return {
    port,
    jwtSecret,
    userAppUrl: readServiceUrl('USER_APP_URL'),
    agentAppUrl: readServiceUrl('AGENT_APP_URL'),
    frontendOrigins: readFrontendOrigins()
  };
}

function cors(allowedOrigins: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const origin = req.header('origin');
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}

function authenticate(config: GatewayConfig) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const authorization = req.header('authorization');
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);
    if (!match) {
      res.status(401).json({ error: 'A bearer token is required' });
      return;
    }

    try {
      const payload = jwt.verify(match[1], config.jwtSecret, {
        algorithms: ['HS256']
      });

      if (
        typeof payload === 'string' ||
        !isUserRole(payload.role) ||
        typeof payload.exp !== 'number'
      ) {
        res.status(401).json({ error: 'Token is invalid' });
        return;
      }

      req.userRole = payload.role;
      next();
    } catch {
      res.status(401).json({ error: 'Token is invalid or expired' });
    }
  };
}

function authorize(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.userRole || !allowedRoles.includes(req.userRole)) {
      res.status(403).json({ error: 'You are not authorized to access this service' });
      return;
    }
    next();
  };
}

function rewritePrefixedPath(prefix: string) {
  return (_path: string, req: Request): string => {
    const raw = req.originalUrl || req.url || '/';
    const parsed = new URL(raw, 'http://gateway.local');
    let pathname = parsed.pathname;
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      pathname = pathname.slice(prefix.length) || '/';
    }
    return `${pathname}${parsed.search}`;
  };
}

function createServiceProxy(
  target: string,
  allowedOrigins: string[],
  pathRewrite: (path: string, req: Request) => string
) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    on: {
      proxyRes: (proxyRes, req) => {
        const origin = req.headers.origin;
        if (typeof origin === 'string' && allowedOrigins.includes(origin)) {
          proxyRes.headers['access-control-allow-origin'] = origin;
          proxyRes.headers.vary = 'Origin';
          proxyRes.headers['access-control-allow-headers'] = 'Authorization, Content-Type';
          proxyRes.headers['access-control-allow-methods'] = 'GET,POST,PUT,PATCH,DELETE,OPTIONS';
        }
      },
      error: (error, _req, res) => {
        console.error('Downstream service proxy failed:', error.message);
        if (res instanceof ServerResponse && !res.headersSent) {
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Downstream service is unavailable' }));
        }
      }
    }
  });
}

export function createApp(config: GatewayConfig) {
  const app = express();
  const verifyToken = authenticate(config);
  const apiProxy = createServiceProxy(
    config.userAppUrl,
    config.frontendOrigins,
    rewritePrefixedPath('/api')
  );
  const legacyUserProxy = createServiceProxy(
    config.userAppUrl,
    config.frontendOrigins,
    rewritePrefixedPath('/api/users')
  );
  const agentProxy = createServiceProxy(
    config.agentAppUrl,
    config.frontendOrigins,
    rewritePrefixedPath('/api/agents')
  );

  app.disable('x-powered-by');
  app.use(cors(config.frontendOrigins));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Public auth. The browser talks only to the gateway; the gateway talks to user_app.
  app.post('/api/auth/register', apiProxy);
  app.post('/api/auth/login', apiProxy);
  app.post('/api/users/auth/register', legacyUserProxy);
  app.post('/api/users/auth/login', legacyUserProxy);

  // Unified API used by the frontend. user_app still enforces user vs agent permissions.
  app.use('/api/auth', verifyToken, authorize('user', 'agent'), apiProxy);
  app.use('/api/tickets', verifyToken, authorize('user', 'agent'), apiProxy);
  app.get('/api/users', verifyToken, authorize('user', 'agent'), apiProxy);

  // Legacy role-prefixed routes, rewritten onto user_app paths such as /tickets and /auth/me.
  app.use('/api/users', verifyToken, authorize('user'), legacyUserProxy);
  app.use('/api/agents', verifyToken, authorize('agent'), agentProxy);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  return app;
}

if (require.main === module) {
  const config = readConfig();
  const app = createApp(config);

  app.listen(config.port, () => {
    console.log(`API gateway listening on port ${config.port}`);
    console.log(`Proxying user app at ${config.userAppUrl}`);
  });
}
