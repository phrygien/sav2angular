import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export interface SessionUser {
    id: number | string;
    name: string;
    email: string;
    role: string;
}

export interface SessionData {
    id: string;
    cosmia_token?: string;
    cosmia_role?: string;
    cosmia_user?: SessionUser;
    createdAt: number;
}

const COOKIE_NAME = 'cosmia_sid';
const sessions = new Map<string, SessionData>();

function signId(id: string): string {
    const secret = process.env.SESSION_SECRET || 'cosmia-dev-session-secret';
    const sig = crypto.createHmac('sha256', secret).update(id).digest('base64url');
    return `${id}.${sig}`;
}

function verifySignedId(raw: string | undefined): string | null {
    if (!raw || !raw.includes('.')) return null;
    const [id, sig] = raw.split('.', 2);
    const expected = signId(id).split('.', 2)[1];
    if (!sig || sig.length !== expected.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return id;
}

export function getOrCreateSession(req: Request, res: Response): SessionData {
    const existingId = verifySignedId(req.cookies?.[COOKIE_NAME]);
    if (existingId && sessions.has(existingId)) {
        return sessions.get(existingId)!;
    }

    const id = crypto.randomBytes(24).toString('hex');
    const session: SessionData = { id, createdAt: Date.now() };
    sessions.set(id, session);
    res.cookie(COOKIE_NAME, signId(id), {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 1000 * 60 * 60 * 24 * 7,
    });
    return session;
}

export function destroySession(req: Request, res: Response): void {
    const existingId = verifySignedId(req.cookies?.[COOKIE_NAME]);
    if (existingId) {
        sessions.delete(existingId);
    }
    res.clearCookie(COOKIE_NAME, { path: '/' });
}

export function decodeJwtPayload(token?: string): Record<string, unknown> {
    if (!token || typeof token !== 'string') return {};
    const parts = token.split('.');
    if (parts.length !== 3) return {};
    try {
        const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(Buffer.from(b64, 'base64').toString('utf8')) as Record<string, unknown>;
    } catch {
        return {};
    }
}

export function isTokenExpired(token?: string): boolean {
    if (!token) return true;
    const payload = decodeJwtPayload(token);
    if (typeof payload.exp !== 'number') return true;
    return payload.exp <= Math.floor(Date.now() / 1000);
}

export function createMockJwt(payload: Record<string, unknown>): string {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(
        JSON.stringify({
            ...payload,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
        }),
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', 'mock-secret').update(`${header}.${body}`).digest('base64url');
    return `${header}.${body}.${sig}`;
}

export function currentUserId(session: SessionData): number | null {
    const payload = decodeJwtPayload(session.cosmia_token);
    if (typeof payload.id === 'number') return payload.id;
    if (typeof payload.id === 'string' && /^\d+$/.test(payload.id)) return Number(payload.id);
    if (session.cosmia_user && typeof session.cosmia_user.id === 'number') return session.cosmia_user.id;
    return null;
}

export function currentRole(session: SessionData): string {
    const payload = decodeJwtPayload(session.cosmia_token);
    return String(session.cosmia_role ?? payload.role ?? 'simple_user');
}

export function isSuperAdmin(session: SessionData): boolean {
    return currentRole(session) === 'super_admin';
}

export function canAssignTickets(session: SessionData): boolean {
    return ['super_admin', 'admin'].includes(currentRole(session));
}

export function sessionMiddleware(req: Request, res: Response, next: NextFunction): void {
    const session = getOrCreateSession(req, res);
    res.locals['session'] = session;
    next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
    const session = res.locals['session'] as SessionData;
    if (!session.cosmia_token || isTokenExpired(session.cosmia_token)) {
        const hadToken = Boolean(session.cosmia_token);
        session.cosmia_token = undefined;
        session.cosmia_user = undefined;
        session.cosmia_role = undefined;
        res.status(401).json({ error: hadToken ? 'Votre session a expiré' : 'Veuillez vous connecter' });
        return;
    }
    next();
}

export function requireSuperAdmin(req: Request, res: Response, next: NextFunction): void {
    const session = res.locals['session'] as SessionData;
    if (!isSuperAdmin(session)) {
        res.status(403).json({ error: 'Accès non autorisé.' });
        return;
    }
    next();
}
