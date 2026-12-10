import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

type SettingsTab = 'profile' | 'appearance' | 'security';

@Component({
    selector: 'app-settings',
    standalone: true,
    imports: [
        RouterLink,
        MatCardModule,
        MatListModule,
        MatButtonToggleModule,
        MatIconModule,
        MatDividerModule,
    ],
    styles: [`
        .settings-wrap {
            max-width: 56rem;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
            gap: 1.5rem;
        }
        .settings-grid {
            display: grid;
            gap: 1.5rem;
            align-items: start;
        }
        .settings-nav-card {
            padding: 0.35rem;
            background-color: var(--mat-sys-surface);
        }
        .settings-nav-card a {
            border-radius: var(--mat-sys-corner-medium);
        }
        .settings-card {
            padding: 1.5rem;
            background-color: var(--mat-sys-surface);
        }
        .settings-card-title {
            font-size: 1.05rem;
            font-weight: 700;
        }
        .profile-row {
            display: flex;
            justify-content: space-between;
            gap: 1rem;
            padding: 0.75rem 0;
            font-size: 0.875rem;
        }
        .profile-key {
            color: var(--mat-sys-on-surface-variant);
        }
        .profile-val {
            font-weight: 600;
            color: var(--mat-sys-on-surface);
        }
        .theme-row {
            margin-top: 1.25rem;
        }
        @media (min-width: 768px) {
            .settings-grid { grid-template-columns: 14rem 1fr; }
        }
    `],
    template: `
<div class="settings-wrap">
    <div>
        <h1 class="page-title">Paramètres</h1>
        <p class="page-subtitle">Gérez votre profil et vos préférences d'affichage.</p>
    </div>

    <div class="settings-grid">
        <mat-card appearance="outlined" class="settings-nav-card">
            <mat-nav-list style="padding:0;">
                <a mat-list-item routerLink="/settings/profile" [class.mat-nav-active]="tab() === 'profile'">
                    <mat-icon matListItemIcon>person</mat-icon>
                    <span matListItemTitle>Profil</span>
                </a>
                <a mat-list-item routerLink="/settings/appearance" [class.mat-nav-active]="tab() === 'appearance'">
                    <mat-icon matListItemIcon>palette</mat-icon>
                    <span matListItemTitle>Apparence</span>
                </a>
                <a mat-list-item routerLink="/settings/security" [class.mat-nav-active]="tab() === 'security'">
                    <mat-icon matListItemIcon>shield</mat-icon>
                    <span matListItemTitle>Sécurité</span>
                </a>
            </mat-nav-list>
        </mat-card>

        <mat-card appearance="outlined" class="settings-card">
            @if (tab() === 'profile') {
                <h2 class="settings-card-title">Informations du compte</h2>
                <div style="margin-top:0.75rem;">
                    <div class="profile-row">
                        <span class="profile-key">Nom</span>
                        <span class="profile-val">{{ auth.user()?.name }}</span>
                    </div>
                    <mat-divider />
                    <div class="profile-row">
                        <span class="profile-key">E-mail</span>
                        <span class="profile-val">{{ auth.user()?.email }}</span>
                    </div>
                    <mat-divider />
                    <div class="profile-row">
                        <span class="profile-key">Rôle</span>
                        <span class="profile-val">
                            {{ auth.user()?.role === 'super_admin' ? 'Super admin' : 'Utilisateur' }}
                        </span>
                    </div>
                </div>
            } @else if (tab() === 'appearance') {
                <h2 class="settings-card-title">Apparence</h2>
                <p class="page-subtitle">Choisissez le thème de l'interface.</p>
                <div class="theme-row">
                    <mat-button-toggle-group
                        [value]="theme.mode()"
                        (change)="theme.setMode($event.value)"
                        aria-label="Sélection du thème"
                    >
                        <mat-button-toggle value="light">
                            <mat-icon>light_mode</mat-icon>
                            <span>Clair</span>
                        </mat-button-toggle>
                        <mat-button-toggle value="dark">
                            <mat-icon>dark_mode</mat-icon>
                            <span>Sombre</span>
                        </mat-button-toggle>
                        <mat-button-toggle value="system">
                            <mat-icon>desktop_windows</mat-icon>
                            <span>Système</span>
                        </mat-button-toggle>
                    </mat-button-toggle-group>
                </div>
            } @else {
                <h2 class="settings-card-title">Sécurité</h2>
                <p class="page-subtitle" style="margin-top:0.5rem;">
                    Authentification sécurisée via jeton de session CosmIA.
                </p>
            }
        </mat-card>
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
