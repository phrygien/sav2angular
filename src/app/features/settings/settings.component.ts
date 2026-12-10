import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

type SettingsTab = 'profile' | 'appearance' | 'security';

@Component({
    selector: 'app-settings',
    standalone: true,
    imports: [RouterLink],
    template: `
<div class="mx-auto max-w-4xl space-y-6">
    <div>
        <h1 class="text-2xl font-semibold text-zinc-900 dark:text-white">Paramètres</h1>
        <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Gérez votre profil et vos préférences d'affichage.</p>
    </div>

    <div class="grid gap-6 md:grid-cols-[13rem_1fr]">
        <nav class="space-y-1">
            <a
                routerLink="/settings/profile"
                class="block rounded-lg px-3 py-2 text-sm font-medium"
                [class]="tab() === 'profile' ? 'bg-zinc-200/80 text-zinc-900 dark:bg-zinc-700 dark:text-white' : 'text-zinc-600 hover:bg-zinc-200/50 dark:text-zinc-400'"
            >
                Profil
            </a>
            <a
                routerLink="/settings/appearance"
                class="block rounded-lg px-3 py-2 text-sm font-medium"
                [class]="tab() === 'appearance' ? 'bg-zinc-200/80 text-zinc-900 dark:bg-zinc-700 dark:text-white' : 'text-zinc-600 hover:bg-zinc-200/50 dark:text-zinc-400'"
            >
                Apparence
            </a>
            <a
                routerLink="/settings/security"
                class="block rounded-lg px-3 py-2 text-sm font-medium"
                [class]="tab() === 'security' ? 'bg-zinc-200/80 text-zinc-900 dark:bg-zinc-700 dark:text-white' : 'text-zinc-600 hover:bg-zinc-200/50 dark:text-zinc-400'"
            >
                Sécurité
            </a>
        </nav>

        <div class="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-700 dark:bg-zinc-800">
            @if (tab() === 'profile') {
                <h2 class="text-base font-semibold text-zinc-900 dark:text-white">Informations du compte</h2>
                <div class="mt-4 space-y-3 text-sm">
                    <div>
                        <span class="text-zinc-500 dark:text-zinc-400">Nom : </span>
                        <span class="font-medium text-zinc-900 dark:text-white">{{ auth.user()?.name }}</span>
                    </div>
                    <div>
                        <span class="text-zinc-500 dark:text-zinc-400">E-mail : </span>
                        <span class="font-medium text-zinc-900 dark:text-white">{{ auth.user()?.email }}</span>
                    </div>
                    <div>
                        <span class="text-zinc-500 dark:text-zinc-400">Rôle : </span>
                        <span class="font-medium text-zinc-900 dark:text-white">
                            {{ auth.user()?.role === 'super_admin' ? 'Super admin' : 'Utilisateur' }}
                        </span>
                    </div>
                </div>
            } @else if (tab() === 'appearance') {
                <h2 class="text-base font-semibold text-zinc-900 dark:text-white">Apparence</h2>
                <p class="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Choisissez le thème de l'interface.</p>
                <div class="mt-4 flex gap-2">
                    <button
                        type="button"
                        (click)="theme.setMode('light')"
                        [class]="theme.mode() === 'light' ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900' : 'border-zinc-300 dark:border-zinc-600'"
                        class="cursor-pointer rounded-lg border px-4 py-2 text-xs font-medium"
                    >
                        Clair
                    </button>
                    <button
                        type="button"
                        (click)="theme.setMode('dark')"
                        [class]="theme.mode() === 'dark' ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900' : 'border-zinc-300 dark:border-zinc-600'"
                        class="cursor-pointer rounded-lg border px-4 py-2 text-xs font-medium"
                    >
                        Sombre
                    </button>
                    <button
                        type="button"
                        (click)="theme.setMode('system')"
                        [class]="theme.mode() === 'system' ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900' : 'border-zinc-300 dark:border-zinc-600'"
                        class="cursor-pointer rounded-lg border px-4 py-2 text-xs font-medium"
                    >
                        Système
                    </button>
                </div>
            } @else {
                <h2 class="text-base font-semibold text-zinc-900 dark:text-white">Sécurité</h2>
                <p class="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Authentification sécurisée via jeton de session CosmIA.</p>
            }
        </div>
    </div>
</div>
    `,
})
export class SettingsComponent implements OnInit, OnDestroy {
    readonly auth = inject(AuthService);
    readonly theme = inject(ThemeService);
    private readonly route = inject(ActivatedRoute);

    readonly tab = signal<SettingsTab>('profile');
    private sub: Subscription | null = null;

    ngOnInit(): void {
        this.sub = this.route.data.subscribe((d) => {
            const t = d['tab'];
            if (t === 'profile' || t === 'appearance' || t === 'security') {
                this.tab.set(t);
            }
        });
    }

    ngOnDestroy(): void {
        this.sub?.unsubscribe();
    }
}
