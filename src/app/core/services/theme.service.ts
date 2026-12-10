import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

export type AppearanceMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'cosmia_appearance';

@Injectable({ providedIn: 'root' })
export class ThemeService {
    private readonly platformId = inject(PLATFORM_ID);
    private readonly document = inject(DOCUMENT);

    readonly mode = signal<AppearanceMode>('dark');

    constructor() {
        if (isPlatformBrowser(this.platformId)) {
            const saved = this.readSavedMode();
            this.apply(saved);

            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
                if (this.mode() === 'system') {
                    this.syncHtmlClass('system');
                }
            });
        }
    }

    setMode(mode: AppearanceMode): void {
        this.apply(mode);
        if (isPlatformBrowser(this.platformId)) {
            try {
                window.localStorage.setItem(STORAGE_KEY, mode);
            } catch {
                // ignore storage errors
            }
        }
    }

    isDark(): boolean {
        if (!isPlatformBrowser(this.platformId)) return true;
        return this.document.documentElement.classList.contains('dark');
    }

    private readSavedMode(): AppearanceMode {
        try {
            const val = window.localStorage.getItem(STORAGE_KEY);
            if (val === 'light' || val === 'dark' || val === 'system') return val;
        } catch {
            // ignore storage errors
        }
        return 'dark';
    }

    private apply(mode: AppearanceMode): void {
        this.mode.set(mode);
        this.syncHtmlClass(mode);
    }

    private syncHtmlClass(mode: AppearanceMode): void {
        if (!isPlatformBrowser(this.platformId)) return;
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const dark = mode === 'dark' || (mode === 'system' && prefersDark);
        this.document.documentElement.classList.toggle('dark', dark);
    }
}
