import { handleMockRequest, loginMock } from './mockStore';

export class CosmiaApiError extends Error {
    status: number;
    constructor(message: string, status = 500) {
        super(message);
        this.status = status;
    }
}

export function isRemoteCosmiaConfigured(): boolean {
    return Boolean(process.env['COSMIA_API_URL'] && process.env['COSMIA_API_URL'].trim() !== '');
}

async function sendRemote(
    method: string,
    path: string,
    options: {
        token?: string;
        query?: Record<string, unknown>;
        body?: Record<string, unknown>;
        timeoutMs?: number;
        withUserToken?: boolean;
    } = {},
): Promise<unknown> {
    const baseUrl = (process.env['COSMIA_API_URL'] || '').replace(/\/+$/, '');
    const secret = process.env['COSMIA_API_SECRET'] || '';
    const cleanPath = path.startsWith('/') ? path : `/${path}`;

    const url = new URL(`${baseUrl}${cleanPath}`);
    if (options.query) {
        for (const [k, v] of Object.entries(options.query)) {
            if (v !== undefined && v !== null && v !== '') {
                url.searchParams.set(k, String(v));
            }
        }
    }

    const headers: Record<string, string> = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-secret-key': secret,
    };
    if (options.withUserToken !== false && options.token) {
        headers['Authorization'] = `Bearer ${options.token}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15000);

    try {
        const res = await fetch(url.toString(), {
            method,
            headers,
            body: method !== 'GET' && method !== 'DELETE' ? JSON.stringify(options.body ?? {}) : undefined,
            signal: controller.signal,
        });

        const text = await res.text();
        let data: Record<string, unknown> = {};
        if (text) {
            try {
                data = JSON.parse(text) as Record<string, unknown>;
            } catch {
                data = {};
            }
        }

        if (!res.ok) {
            const msg = String(data['error'] ?? data['message'] ?? `Erreur de l'API (${res.status}).`);
            throw new CosmiaApiError(msg, res.status);
        }

        return data;
    } catch (err) {
        if (err instanceof CosmiaApiError) throw err;
        throw new CosmiaApiError('Service indisponible, réessaie dans un instant.', 503);
    } finally {
        clearTimeout(timer);
    }
}

export const cosmiaApi = {
    async login(email: string, password: string) {
        if (!isRemoteCosmiaConfigured()) {
            return loginMock(email, password);
        }
        return (await sendRemote('POST', '/auth/login', {
            body: { email, password },
            withUserToken: false,
            timeoutMs: 10000,
        })) as { id: number | string; name: string; email: string; role: string; token: string };
    },

    async get(path: string, token?: string, query?: Record<string, unknown>, timeoutMs?: number) {
        if (!isRemoteCosmiaConfigured()) {
            return handleMockRequest('GET', path, { query });
        }
        return sendRemote('GET', path, { token, query, timeoutMs });
    },

    async post(path: string, token?: string, body?: Record<string, unknown>, timeoutMs?: number) {
        if (!isRemoteCosmiaConfigured()) {
            return handleMockRequest('POST', path, { body });
        }
        return sendRemote('POST', path, { token, body, timeoutMs });
    },

    async put(path: string, token?: string, body?: Record<string, unknown>, timeoutMs?: number) {
        if (!isRemoteCosmiaConfigured()) {
            return handleMockRequest('PUT', path, { body });
        }
        return sendRemote('PUT', path, { token, body, timeoutMs });
    },

    async delete(path: string, token?: string, timeoutMs?: number) {
        if (!isRemoteCosmiaConfigured()) {
            return handleMockRequest('DELETE', path);
        }
        return sendRemote('DELETE', path, { token, timeoutMs });
    },
};
