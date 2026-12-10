import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [
        FormsModule,
        RouterLink,
        MatCardModule,
        MatFormFieldModule,
        MatInputModule,
        MatButtonModule,
        MatCheckboxModule,
        MatIconModule,
        MatProgressSpinnerModule,
    ],
    styles: [`
        .login-page {
            min-height: 100dvh;
            display: grid;
            grid-template-columns: 1fr;
            background-color: var(--mat-sys-surface-container-low);
            color: var(--mat-sys-on-surface);
        }

        .login-aside {
            display: none;
            flex-direction: column;
            padding: 2.5rem;
            background-color: #101726;
            color: #ffffff;
            position: relative;
            overflow: hidden;
        }

        .login-aside-pattern {
            position: absolute;
            inset: 0;
            background-image:
                linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
            background-size: 48px 48px;
            pointer-events: none;
        }

        .login-brand {
            position: relative;
            z-index: 2;
            display: inline-flex;
            align-items: center;
            align-self: flex-start;
            font-size: 1.55rem;
            font-weight: 800;
            letter-spacing: -0.02em;
        }

        .login-brand-amber {
            color: #f59e0b;
        }

        .login-brand-suffix {
            margin-left: 0.4rem;
        }

        .login-hero-bottom {
            position: relative;
            z-index: 2;
            margin-top: auto;
            display: flex;
            flex-direction: column;
            gap: 1rem;
        }

        .clock-date {
            font-size: 1rem;
            text-transform: capitalize;
            color: #cbd5e1;
        }

        .clock-time {
            font-size: 3.75rem;
            font-weight: 700;
            line-height: 1.05;
            letter-spacing: -0.03em;
            color: #ffffff;
        }

        .login-tagline {
            max-width: 32rem;
            font-size: 1.75rem;
            font-weight: 700;
            line-height: 1.25;
            color: #f8fafc;
        }

        .login-main {
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 2rem 1.25rem;
        }

        .login-card {
            width: 100%;
            max-width: 26rem;
            padding: 2rem;
            border-radius: var(--mat-sys-corner-extra-large);
            background-color: var(--mat-sys-surface);
        }

        .login-stack {
            display: flex;
            flex-direction: column;
            gap: 1.25rem;
        }

        .login-mobile-brand {
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.85rem;
            font-weight: 800;
            letter-spacing: -0.02em;
            color: var(--mat-sys-on-surface);
        }

        .login-heading {
            text-align: center;
        }

        .login-heading h1 {
            font-size: 1.45rem;
            font-weight: 700;
            letter-spacing: -0.015em;
            color: var(--mat-sys-on-surface);
        }

        .login-heading p {
            margin-top: 0.35rem;
            font-size: 0.85rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .login-form {
            display: flex;
            flex-direction: column;
            gap: 0.65rem;
        }

        .full-width {
            width: 100%;
        }

        .submit-btn {
            width: 100%;
            height: 2.85rem;
            margin-top: 0.5rem;
        }

        .demo-card {
            padding: 0.9rem 1rem;
            border-radius: var(--mat-sys-corner-medium);
            background-color: var(--mat-sys-surface-container-low);
            border: 1px solid var(--mat-sys-outline-variant);
            font-size: 0.8rem;
            color: var(--mat-sys-on-surface-variant);
            display: flex;
            flex-direction: column;
            gap: 0.25rem;
        }

        .demo-title {
            font-weight: 700;
            color: var(--mat-sys-on-surface);
            margin-bottom: 0.15rem;
        }

        .demo-code {
            color: var(--mat-sys-primary);
            font-family: var(--font-mono);
            font-weight: 700;
        }

        @media (min-width: 1024px) {
            .login-page {
                grid-template-columns: 1fr 1fr;
            }
            .login-aside {
                display: flex;
            }
            .login-mobile-brand {
                display: none;
            }
        }
    `],
    template: `
<div class="login-page">
    <div class="login-aside">
        <div class="login-aside-pattern"></div>

        <a routerLink="/auth-login" aria-label="SAV CosmIA" class="login-brand">
            <span class="login-brand-amber">COSM</span>
            <span class="login-brand-suffix">IA</span>
        </a>

        <div class="login-hero-bottom">
            <div>
                <p class="clock-date">{{ formattedDate() }}</p>
                <p class="clock-time tabular-nums">{{ formattedTime() }}</p>
            </div>

            <h2 class="login-tagline">
                Suivez et résolvez chaque ticket SAV
            </h2>
        </div>
    </div>

    <div class="login-main">
        <mat-card appearance="outlined" class="login-card">
            <div class="login-stack">
                <a routerLink="/auth-login" aria-label="SAV CosmIA" class="login-mobile-brand">
                    <span class="login-brand-amber">COSM</span>
                    <span class="login-brand-suffix">IA</span>
                </a>

                <div class="login-heading">
                    <h1>Se connecter à votre compte</h1>
                    <p>Saisissez votre adresse e-mail et votre mot de passe ci-dessous pour vous connecter</p>
                </div>

                @if (error()) {
                    <div class="mat-alert mat-alert-danger">
                        <mat-icon>error_outline</mat-icon>
                        <span>{{ error() }}</span>
                    </div>
                }

                <form (ngSubmit)="submit()" class="login-form">
                    <mat-form-field appearance="outline" class="full-width">
                        <mat-label>Adresse e-mail</mat-label>
                        <mat-icon matPrefix>mail</mat-icon>
                        <input
                            matInput
                            id="email"
                            name="email"
                            type="email"
                            [(ngModel)]="email"
                            required
                            autocomplete="email"
                            placeholder="email@exemple.com"
                        />
                    </mat-form-field>

                    <mat-form-field appearance="outline" class="full-width">
                        <mat-label>Mot de passe</mat-label>
                        <mat-icon matPrefix>lock</mat-icon>
                        <input
                            matInput
                            id="password"
                            name="password"
                            [type]="showPassword() ? 'text' : 'password'"
                            [(ngModel)]="password"
                            required
                            autocomplete="current-password"
                            placeholder="Mot de passe"
                        />
                        <button
                            mat-icon-button
                            matSuffix
                            type="button"
                            (click)="showPassword.set(!showPassword())"
                            aria-label="Afficher ou masquer le mot de passe"
                        >
                            <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
                        </button>
                    </mat-form-field>

                    <mat-checkbox name="remember" [(ngModel)]="remember">
                        Se souvenir de moi
                    </mat-checkbox>

                    <button
                        mat-flat-button
                        type="submit"
                        [disabled]="submitting()"
                        class="submit-btn"
                    >
                        @if (submitting()) {
                            <mat-spinner diameter="18" style="display:inline-block; margin-right:0.4rem;" />
                        }
                        <span>{{ submitting() ? 'Connexion…' : 'Se connecter' }}</span>
                    </button>
                </form>

                @if (auth.isDemoMode()) {
                    <div class="demo-card">
                        <div class="demo-title">Comptes locaux (API Cosmia hors ligne) :</div>
                        <div>Admin : <code class="demo-code">admin&#64;cosmia.fr</code> / <code>password</code></div>
                        <div>Agent : <code class="demo-code">lucas&#64;cosmia.fr</code> / <code>password</code></div>
                    </div>
                }
            </div>
        </mat-card>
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
