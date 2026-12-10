import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { io, type Socket } from 'socket.io-client';

export interface LockOptions {
    url: string;
    token: string;
    ticketId: number | string;
    me: number | string;
}

@Injectable({ providedIn: 'root' })
export class TicketLockService {
    private readonly platformId = inject(PLATFORM_ID);
    private socket: Socket | null = null;
    private currentOpts: LockOptions | null = null;

    readonly lockedBy = signal<string | null>(null);
    readonly lockedByOther = signal(false);

    connect(opts: LockOptions): void {
        if (!isPlatformBrowser(this.platformId) || !opts.url) return;
        this.disconnect();
        this.currentOpts = opts;
        this.lockedBy.set(null);
        this.lockedByOther.set(false);

        const socket = io(opts.url, {
            auth: { token: opts.token },
            transports: ['websocket', 'polling'],
        });

        socket.on('ticket_locked', (payload: { ticketId?: string | number; user?: string | number }) => {
            if (String(payload?.ticketId) !== String(opts.ticketId)) return;
            const holder = payload?.user ? String(payload.user) : 'Un autre agent';
            this.lockedBy.set(holder);
            this.lockedByOther.set(holder !== String(opts.me));
        });

        socket.on('ticket_unlocked', (payload: { ticketId?: string | number }) => {
            if (String(payload?.ticketId) !== String(opts.ticketId)) return;
            this.lockedBy.set(null);
            this.lockedByOther.set(false);
        });

        socket.emit('join_ticket', { ticketId: opts.ticketId });
        this.socket = socket;
    }

    async acquire(): Promise<boolean> {
        if (!this.socket || !this.currentOpts) return true;
        if (this.lockedByOther()) return false;

        return new Promise<boolean>((resolve) => {
            let settled = false;
            const timer = setTimeout(() => {
                if (!settled) {
                    settled = true;
                    resolve(true);
                }
            }, 1500);

            this.socket?.emit(
                'lock_ticket',
                { ticketId: this.currentOpts?.ticketId, user: this.currentOpts?.me },
                (ack?: { ok?: boolean; lockedBy?: string }) => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timer);
                    if (ack && ack.ok === false) {
                        this.lockedBy.set(ack.lockedBy || 'Un autre agent');
                        this.lockedByOther.set(true);
                        resolve(false);
                        return;
                    }
                    resolve(true);
                },
            );
        });
    }

    release(): void {
        if (!this.socket || !this.currentOpts) return;
        this.socket.emit('unlock_ticket', {
            ticketId: this.currentOpts.ticketId,
            user: this.currentOpts.me,
        });
    }

    disconnect(): void {
        if (this.socket) {
            this.release();
            this.socket.disconnect();
            this.socket = null;
        }
        this.currentOpts = null;
        this.lockedBy.set(null);
        this.lockedByOther.set(false);
    }
}
