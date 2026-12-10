import { Injectable, signal } from '@angular/core';

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

export interface ToastItem {
    id: number;
    message: string;
    variant: ToastVariant;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
    private nextId = 1;
    readonly toasts = signal<ToastItem[]>([]);

    show(message: string, variant: ToastVariant = 'info', duration = 3500): void {
        const id = this.nextId++;
        this.toasts.update((list) => [...list, { id, message, variant }]);
        setTimeout(() => this.dismiss(id), duration);
    }

    dismiss(id: number): void {
        this.toasts.update((list) => list.filter((t) => t.id !== id));
    }
}
