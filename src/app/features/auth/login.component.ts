import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [FormsModule, RouterLink],
    template: `
<div class="min-h-screen bg-white antialiased dark:bg-linear-to-b dark:from-neutral-950 dark:to-neutral-900">
    <div class="relative grid h-dvh flex-col items-center justify-center px-8 sm:px-0 lg:max-w-none lg:grid-cols-2 lg:px-0">
        <div class="relative hidden h-full flex-col p-10 text-white lg:flex dark:border-e dark:border-neutral-800">
            <div
                class="absolute inset-0 bg-cover bg-center bg-no-repeat"
                style="background-image: url('https://unsplash.com/photos/E9abH9GT-io/download?force=true&w=1600');"
            ></div>
            <div class="absolute inset-0 bg-linear-to-t from-neutral-950/90 via-neutral-950/50 to-neutral-950/30"></div>

            <a routerLink="/auth-login" aria-label="SAV CosmIA" class="relative z-20 inline-flex items-center self-start text-2xl font-extrabold tracking-tight text-white">
                <span class="text-amber-400">COSM</span>
                <span class="ml-2 inline-flex items-center">IA</span>
            </a>

            <div class="relative z-20 mt-auto space-y-4">
                <div class="space-y-1">
                    <p class="text-base capitalize text-white">{{ formattedDate() }}</p>
                    <p class="text-6xl font-bold tabular-nums tracking-tight text-white">{{ formattedTime() }}</p>
                </div>

                <h2 class="max-w-xl text-3xl font-bold leading-tight text-white">
                    Suivez et résolvez chaque ticket SAV
                </h2>
            </div>
        </div>

        <div class="w-full lg:p-8">
            <div class="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
                <a routerLink="/auth-login" aria-label="SAV CosmIA" class="z-20 flex items-center justify-center text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white lg:hidden">
                    <span class="text-amber-500">COSM</span>
                    <span class="ml-2 inline-flex items-center">IA</span>
                </a>

                <div class="flex flex-col gap-6">
                    <div class="flex w-full flex-col text-center">
                        <h1 class="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">Se connecter à votre compte</h1>
                        <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            Saisissez votre adresse e-mail et votre mot de passe ci-dessous pour vous connecter
                        </p>
                    </div>

                    @if (error()) {
                        <div class="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                            <i class="hgi-stroke hgi-alert-circle shrink-0 text-base"></i>
                            <span>{{ error() }}</span>
                        </div>
                    }

                    <form (ngSubmit)="submit()" class="flex flex-col gap-5">
                        <div>
                            <label for="email" class="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200">Adresse e-mail</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                [(ngModel)]="email"
                                required
                                autocomplete="email"
                                placeholder="email@exemple.com"
                                class="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                            />
                        </div>

                        <div>
                            <label for="password" class="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200">Mot de passe</label>
                            <div class="relative">
                                <input
                                    id="password"
                                    name="password"
                                    [type]="showPassword() ? 'text' : 'password'"
                                    [(ngModel)]="password"
                                    required
                                    autocomplete="current-password"
                                    placeholder="Mot de passe"
                                    class="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 pr-10 text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                                />
                                <button
                                    type="button"
                                    (click)="showPassword.set(!showPassword())"
                                    class="absolute inset-y-0 right-2.5 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                                >
                                    <i class="hgi-stroke" [class]="showPassword() ? 'hgi-view-off' : 'hgi-view'"></i>
                                </button>
                            </div>
                        </div>

                        <label class="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                            <input type="checkbox" name="remember" [(ngModel)]="remember" class="size-4 rounded border-zinc-300 dark:border-zinc-700" />
                            <span>Se souvenir de moi</span>
                        </label>

                        <button
                            type="submit"
                            [disabled]="submitting()"
                            class="w-full cursor-pointer rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                        >
                            {{ submitting() ? 'Connexion…' : 'Se connecter' }}
                        </button>
                    </form>

                    @if (auth.isDemoMode()) {
                        <div class="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400">
                            <div class="mb-1 font-semibold text-zinc-800 dark:text-zinc-200">Comptes locaux (API Cosmia hors ligne) :</div>
                            <div>Admin : <code class="text-amber-600 dark:text-amber-400">admin&#64;cosmia.fr</code> / <code>password</code></div>
                            <div>Agent : <code class="text-amber-600 dark:text-amber-400">lucas&#64;cosmia.fr</code> / <code>password</code></div>
                        </div>
                    }
                </div>
            </div>
        </div>
    </div>
</div>
    `,
})
export class LoginComponent implements OnInit, OnDestroy {
    readonly auth = inject(AuthService);
    private readonly router = inject(Router);
    private readonly platformId = inject(PLATFORM_ID);

    email = '';
    password = '';
    remember = false;

    readonly showPassword = signal(false);
    readonly submitting = signal(false);
    readonly error = signal<string | null>(null);
    readonly now = signal(new Date());

    private timer: ReturnType<typeof setInterval> | null = null;

    readonly formattedDate = computed(() =>
        this.now().toLocaleDateString('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }),
    );

    readonly formattedTime = computed(() =>
        this.now().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        }),
    );

    ngOnInit(): void {
        if (isPlatformBrowser(this.platformId)) {
            this.auth.ensureLoaded();
            this.timer = setInterval(() => this.now.set(new Date()), 1000);
        }
    }

    ngOnDestroy(): void {
        if (this.timer) clearInterval(this.timer);
    }

    async submit(): Promise<void> {
        this.error.set(null);
        this.submitting.set(true);
        try {
            await this.auth.login(this.email, this.password);
            await this.router.navigateByUrl(this.auth.isSuperAdmin() ? '/dashboard' : '/kanban');
        } catch (err) {
            if (err instanceof HttpErrorResponse && err.error?.error) {
                this.error.set(err.error.error);
            } else {
                this.error.set('Échec de connexion');
            }
        } finally {
            this.submitting.set(false);
        }
    }
}
