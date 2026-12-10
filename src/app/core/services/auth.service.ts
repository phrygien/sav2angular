import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface AuthUser {
    id: number | string;
    name: string;
    email: string;
    role: string;
}

export interface AuthMeResponse {
    authenticated: boolean;
    user: AuthUser | null;
    meId: number | null;
    isSuperAdmin: boolean;
    canAssign: boolean;
    isDemoMode: boolean;
    ticketLockUrl: string;
    ticketLockToken: string;
}

interface LoginResponse {
    ok: boolean;
    user: AuthUser;
    meId: number | null;
    isSuperAdmin: boolean;
    canAssign: boolean;
    ticketLockUrl: string;
    ticketLockToken: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private readonly http = inject(HttpClient);
    private loadPromise: Promise<void> | null = null;

    readonly loaded = signal(false);
    readonly authenticated = signal(false);
    readonly user = signal<AuthUser | null>(null);
    readonly meId = signal<number | null>(null);
    readonly isSuperAdmin = signal(false);
    readonly canAssign = signal(false);
    readonly isDemoMode = signal(false);
    readonly ticketLockUrl = signal('');
    readonly ticketLockToken = signal('');

    readonly userName = computed(() => this.user()?.name || 'Utilisateur');
    readonly userEmail = computed(() => this.user()?.email || '');

    async ensureLoaded(force = false): Promise<void> {
        if (this.loaded() && !force) return;
        if (this.loadPromise && !force) return this.loadPromise;

        this.loadPromise = (async () => {
            try {
                const res = await firstValueFrom(this.http.get<AuthMeResponse>('/api/auth/me'));
                this.authenticated.set(Boolean(res.authenticated));
                this.user.set(res.user);
                this.meId.set(res.meId);
                this.isSuperAdmin.set(Boolean(res.isSuperAdmin));
                this.canAssign.set(Boolean(res.canAssign));
                this.isDemoMode.set(Boolean(res.isDemoMode));
                this.ticketLockUrl.set(res.ticketLockUrl || '');
                this.ticketLockToken.set(res.ticketLockToken || '');
            } catch {
                this.authenticated.set(false);
                this.user.set(null);
            } finally {
                this.loaded.set(true);
                this.loadPromise = null;
            }
        })();

        return this.loadPromise;
    }

    async login(email: string, password: string): Promise<void> {
        const res = await firstValueFrom(
            this.http.post<LoginResponse>('/api/auth/login', { email, password }),
        );
        this.authenticated.set(true);
        this.user.set(res.user);
        this.meId.set(res.meId);
        this.isSuperAdmin.set(Boolean(res.isSuperAdmin));
        this.canAssign.set(Boolean(res.canAssign));
        this.ticketLockUrl.set(res.ticketLockUrl || '');
        this.ticketLockToken.set(res.ticketLockToken || '');
        this.loaded.set(true);
    }

    async logout(): Promise<void> {
        try {
            await firstValueFrom(this.http.post('/api/auth/logout', {}));
        } finally {
            this.authenticated.set(false);
            this.user.set(null);
            this.meId.set(null);
            this.isSuperAdmin.set(false);
            this.canAssign.set(false);
            this.ticketLockToken.set('');
        }
    }
}
