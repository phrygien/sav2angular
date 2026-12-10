import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { initialsFor } from '../../core/constants';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService, type ToastVariant } from '../../core/services/toast.service';

@Component({
    selector: 'app-shell',
    standalone: true,
    imports: [RouterOutlet, RouterLink, RouterLinkActive],
    template: `
<div class="min-h-screen bg-zinc-100 text-zinc-900 antialiased dark:bg-zinc-800 dark:text-zinc-100">
    <header class="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-zinc-200 bg-zinc-50/90 px-4 backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/90 lg:px-6">
        <button
            type="button"
            (click)="mobileMenu.set(true)"
            class="inline-flex size-8 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800 lg:hidden"
            aria-label="Menu"
        >
            <i class="hgi-stroke hgi-menu-01 text-lg"></i>
        </button>

        <a routerLink="/kanban" aria-label="CosmIA" class="mr-2 hidden items-center text-lg font-extrabold tracking-tight text-zinc-900 dark:text-white lg:inline-flex">
            <span class="text-amber-500">Cosm</span><span>IA</span>
        </a>

        <div class="mx-1 hidden h-5 w-px bg-zinc-200 dark:bg-zinc-700 lg:block"></div>

        <nav class="hidden items-center gap-1 lg:flex">
            @if (auth.isSuperAdmin()) {
                <a
                    routerLink="/dashboard"
                    routerLinkActive="bg-zinc-200/80 text-zinc-900 dark:bg-zinc-800 dark:text-white"
                    class="rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-white"
                >
                    Dashboard
                </a>
            }
            @for (link of navLinks; track link.href) {
                <a
                    [routerLink]="link.href"
                    routerLinkActive="bg-zinc-200/80 text-zinc-900 dark:bg-zinc-800 dark:text-white"
                    class="rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-white"
                >
                    {{ link.label }}
                </a>
            }
        </nav>

        <div class="flex-1"></div>

        @if (auth.isSuperAdmin()) {
            <div class="relative hidden sm:block" #accessContainer>
                <button
                    type="button"
                    (click)="toggleAccessMenu($event)"
                    class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                    <span>Accès & Sécurité</span>
                    <i class="hgi-stroke hgi-arrow-down-01 text-xs"></i>
                </button>
                @if (accessOpen()) {
                    <div class="absolute right-0 mt-1.5 w-52 rounded-xl border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                        <a
                            routerLink="/users"
                            (click)="accessOpen.set(false)"
                            class="block rounded-lg px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-700"
                        >
                            Utilisateurs
                        </a>
                        <a
                            routerLink="/users/create"
                            (click)="accessOpen.set(false)"
                            class="block rounded-lg px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-700"
                        >
                            Ajouter un utilisateur
                        </a>
                    </div>
                }
            </div>
            <div class="mx-1 hidden h-5 w-px bg-zinc-200 dark:bg-zinc-700 sm:block"></div>
        }

        <div class="hidden items-center rounded-lg bg-zinc-200/70 p-0.5 dark:bg-zinc-800 sm:flex">
            <button
                type="button"
                (click)="theme.setMode('light')"
                title="Clair"
                [class]="theme.mode() === 'light' ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-white' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'"
                class="cursor-pointer rounded-md px-2 py-1 text-xs transition"
            >
                <i class="hgi-stroke hgi-sun-01"></i>
            </button>
            <button
                type="button"
                (click)="theme.setMode('dark')"
                title="Sombre"
                [class]="theme.mode() === 'dark' ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-white' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'"
                class="cursor-pointer rounded-md px-2 py-1 text-xs transition"
            >
                <i class="hgi-stroke hgi-moon-02"></i>
            </button>
            <button
                type="button"
                (click)="theme.setMode('system')"
                title="Système"
                [class]="theme.mode() === 'system' ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-white' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'"
                class="cursor-pointer rounded-md px-2 py-1 text-xs transition"
            >
                <i class="hgi-stroke hgi-computer"></i>
            </button>
        </div>

        <div class="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700"></div>

        <div class="relative">
            <button
                type="button"
                (click)="toggleUserMenu($event)"
                class="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-200/60 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
                <span class="inline-flex size-7 items-center justify-center rounded-md bg-zinc-200 text-xs font-bold text-zinc-800 dark:bg-zinc-700 dark:text-white">
                    {{ userInitials() }}
                </span>
                <span class="hidden max-w-32 truncate lg:inline">{{ auth.userName() }}</span>
                <i class="hgi-stroke hgi-arrow-down-01 text-xs text-zinc-400"></i>
            </button>

            @if (userOpen()) {
                <div class="absolute right-0 mt-1.5 w-60 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                    <div class="flex items-center gap-3 px-2 py-2">
                        <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-zinc-200 text-xs font-bold text-zinc-800 dark:bg-zinc-700 dark:text-white">
                            {{ userInitials() }}
                        </span>
                        <div class="min-w-0">
                            <div class="truncate text-sm font-semibold text-zinc-900 dark:text-white">{{ auth.userName() }}</div>
                            <div class="truncate text-xs text-zinc-500 dark:text-zinc-400">{{ auth.userEmail() }}</div>
                        </div>
                    </div>
                    <div class="my-1 border-t border-zinc-200 dark:border-zinc-700"></div>
                    <a
                        routerLink="/settings/profile"
                        (click)="userOpen.set(false)"
                        class="block rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                        Paramètres
                    </a>
                    <button
                        type="button"
                        (click)="logout()"
                        class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                    >
                        <i class="hgi-stroke hgi-logout-02"></i>
                        <span>Se déconnecter</span>
                    </button>
                </div>
            }
        </div>
    </header>

    @if (mobileMenu()) {
        <div class="fixed inset-0 z-40 flex lg:hidden">
            <div class="fixed inset-0 bg-black/50" (click)="mobileMenu.set(false)"></div>
            <aside class="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-900">
                <div class="mb-4 flex items-center justify-between">
                    <a routerLink="/kanban" (click)="mobileMenu.set(false)" class="inline-flex items-center text-lg font-extrabold tracking-tight text-zinc-900 dark:text-white">
                        <span class="text-amber-500">Cosm</span><span>IA</span>
                    </a>
                    <button type="button" (click)="mobileMenu.set(false)" class="rounded-lg p-1 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800">
                        <i class="hgi-stroke hgi-cancel-01"></i>
                    </button>
                </div>
                <nav class="flex-1 space-y-1">
                    @if (auth.isSuperAdmin()) {
                        <a
                            routerLink="/dashboard"
                            (click)="mobileMenu.set(false)"
                            class="block rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        >
                            Dashboard
                        </a>
                    }
                    @for (link of navLinks; track link.href) {
                        <a
                            [routerLink]="link.href"
                            (click)="mobileMenu.set(false)"
                            class="block rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        >
                            {{ link.label }}
                        </a>
                    }
                    @if (auth.isSuperAdmin()) {
                        <div class="pt-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Accès & Sécurité</div>
                        <a
                            routerLink="/users"
                            (click)="mobileMenu.set(false)"
                            class="block rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        >
                            Utilisateurs
                        </a>
                        <a
                            routerLink="/users/create"
                            (click)="mobileMenu.set(false)"
                            class="block rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        >
                            Ajouter un utilisateur
                        </a>
                    }
                </nav>
            </aside>
        </div>
    }

    <main class="p-4 lg:p-6">
        <router-outlet />
    </main>

    <!-- Toast Notifications -->
    <div class="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
        @for (t of toast.toasts(); track t.id) {
            <div
                class="pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg backdrop-blur"
                [class]="toastClasses(t.variant)"
            >
                <span>{{ t.message }}</span>
                <button type="button" (click)="toast.dismiss(t.id)" class="opacity-70 hover:opacity-100">
                    <i class="hgi-stroke hgi-cancel-01"></i>
                </button>
            </div>
        }
    </div>
</div>
    `,
})
export class AppShellComponent {
    readonly auth = inject(AuthService);
    readonly theme = inject(ThemeService);
    readonly toast = inject(ToastService);
    private readonly router = inject(Router);
    private readonly el = inject(ElementRef<HTMLElement>);

    readonly mobileMenu = signal(false);
    readonly accessOpen = signal(false);
    readonly userOpen = signal(false);

    readonly userInitials = computed(() => initialsFor(this.auth.userName()));

    readonly navLinks = [
        { label: 'Toutes les demandes', href: '/kanban' },
        { label: 'Retour & Retractations', href: '/kanban-retour-retractation' },
        { label: "Changement d'adresse", href: '/kanban-changement-adresse' },
        { label: 'Invertion de colis', href: '/kanban-invertion-colis' },
        { label: 'Tickets redondants', href: '/tiket-redondant' },
    ];

    @HostListener('document:click', ['$event'])
    onDocClick(event: Event): void {
        if (!this.el.nativeElement.contains(event.target as Node)) {
            this.accessOpen.set(false);
            this.userOpen.set(false);
        } else {
            this.accessOpen.set(false);
            this.userOpen.set(false);
        }
    }

    toggleAccessMenu(event: Event): void {
        event.stopPropagation();
        this.userOpen.set(false);
        this.accessOpen.update((v) => !v);
    }

    toggleUserMenu(event: Event): void {
        event.stopPropagation();
        this.accessOpen.set(false);
        this.userOpen.update((v) => !v);
    }

    toastClasses(variant: ToastVariant): string {
        switch (variant) {
            case 'success':
                return 'border-green-300 bg-green-50/95 text-green-900 dark:border-green-500/40 dark:bg-green-950/90 dark:text-green-200';
            case 'danger':
                return 'border-red-300 bg-red-50/95 text-red-900 dark:border-red-500/40 dark:bg-red-950/90 dark:text-red-200';
            case 'warning':
                return 'border-amber-300 bg-amber-50/95 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/90 dark:text-amber-200';
            default:
                return 'border-zinc-300 bg-white/95 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-100';
        }
    }

    async logout(): Promise<void> {
        this.userOpen.set(false);
        await this.auth.logout();
        await this.router.navigateByUrl('/auth-login');
    }
}
