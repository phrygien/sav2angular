import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { initialsFor } from '../../core/constants';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
    selector: 'app-shell',
    standalone: true,
    imports: [
        RouterOutlet,
        RouterLink,
        RouterLinkActive,
        MatToolbarModule,
        MatSidenavModule,
        MatListModule,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatButtonToggleModule,
        MatDividerModule,
    ],
    styles: [`
        .shell-container {
            min-height: 100vh;
            background-color: var(--mat-sys-surface);
            color: var(--mat-sys-on-surface);
        }

        .mobile-sidenav {
            width: 18rem;
            background-color: var(--mat-sys-surface-container-low);
        }

        .sidenav-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0.75rem 1rem;
        }

        .sidenav-section-label {
            padding: 0.75rem 1rem 0.25rem;
            font-size: 0.72rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: var(--mat-sys-on-surface-variant);
        }

        .app-toolbar {
            position: sticky;
            top: 0;
            z-index: 20;
            height: 3.75rem;
            padding: 0 1rem;
            gap: 0.5rem;
            background-color: var(--mat-sys-surface-container);
            color: var(--mat-sys-on-surface);
            border-bottom: 1px solid var(--mat-sys-outline-variant);
        }

        .brand-link {
            display: none;
            align-items: center;
            margin-right: 0.35rem;
            font-size: 1.2rem;
            font-weight: 800;
            letter-spacing: -0.02em;
            white-space: nowrap;
            flex-shrink: 0;
        }

        .brand-accent {
            color: var(--mat-sys-tertiary);
        }

        .toolbar-divider {
            display: none;
            height: 1.35rem;
            margin: 0 0.25rem;
        }

        .toolbar-divider-sm {
            display: none;
            height: 1.35rem;
            margin: 0 0.25rem;
        }

        .toolbar-divider-always {
            height: 1.35rem;
            margin: 0 0.25rem;
        }

        .desktop-nav {
            display: none;
            align-items: center;
            gap: 0.2rem;
            overflow-x: auto;
        }

        .desktop-nav a {
            white-space: nowrap;
            flex-shrink: 0;
            font-size: 0.84rem;
        }

        .toolbar-spacer {
            flex: 1;
        }

        .access-trigger {
            display: none;
            white-space: nowrap;
        }

        .theme-toggle-group {
            display: none;
            height: 2.1rem;
        }

        .theme-toggle-group .mat-button-toggle-button {
            padding: 0 0.55rem;
        }

        .theme-toggle-group mat-icon {
            font-size: 1.1rem;
            width: 1.1rem;
            height: 1.1rem;
        }

        .user-trigger {
            padding: 0 0.5rem;
            white-space: nowrap;
        }

        .user-trigger-inner {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
        }

        .avatar-circle {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 1.75rem;
            height: 1.75rem;
            border-radius: 50%;
            background-color: var(--mat-sys-primary-container);
            color: var(--mat-sys-on-primary-container);
            font-size: 0.75rem;
            font-weight: 700;
            flex-shrink: 0;
        }

        .avatar-circle-lg {
            width: 2.15rem;
            height: 2.15rem;
            font-size: 0.85rem;
        }

        .user-name-label {
            display: none;
            max-width: 8.5rem;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            font-size: 0.84rem;
            font-weight: 600;
        }

        .menu-user-head {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            padding: 0.6rem 1rem;
            min-width: 14rem;
        }

        .menu-user-name {
            font-size: 0.875rem;
            font-weight: 700;
            color: var(--mat-sys-on-surface);
        }

        .menu-user-email {
            font-size: 0.75rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .main-content {
            padding: 1rem;
            min-height: calc(100vh - 3.75rem);
        }

        @media (min-width: 640px) {
            .access-trigger {
                display: inline-flex;
            }
            .toolbar-divider-sm {
                display: block;
            }
            .theme-toggle-group {
                display: inline-flex;
            }
        }

        @media (min-width: 1024px) {
            .app-toolbar {
                padding: 0 1.5rem;
            }
            .mobile-menu-trigger {
                display: none !important;
            }
            .brand-link {
                display: inline-flex;
            }
            .toolbar-divider {
                display: block;
            }
            .desktop-nav {
                display: flex;
            }
            .user-name-label {
                display: inline;
            }
            .main-content {
                padding: 1.5rem;
            }
        }
    `],
    template: `
<mat-sidenav-container class="shell-container">
    <mat-sidenav #mobileDrawer mode="over" class="mobile-sidenav">
        <div class="sidenav-head">
            <a routerLink="/kanban" (click)="mobileDrawer.close()" style="font-size:1.2rem; font-weight:800;">
                <span class="brand-accent">Cosm</span><span>IA</span>
            </a>
            <button mat-icon-button type="button" (click)="mobileDrawer.close()" aria-label="Fermer le menu">
                <mat-icon>close</mat-icon>
            </button>
        </div>
        <mat-divider />
        <mat-nav-list>
            @if (auth.isSuperAdmin()) {
                <a mat-list-item routerLink="/dashboard" routerLinkActive="mat-nav-active" (click)="mobileDrawer.close()">
                    <mat-icon matListItemIcon>dashboard</mat-icon>
                    <span matListItemTitle>Dashboard</span>
                </a>
            }
            @for (link of navLinks; track link.href) {
                <a mat-list-item [routerLink]="link.href" routerLinkActive="mat-nav-active" (click)="mobileDrawer.close()">
                    <mat-icon matListItemIcon>{{ link.icon }}</mat-icon>
                    <span matListItemTitle>{{ link.label }}</span>
                </a>
            }
            @if (auth.isSuperAdmin()) {
                <mat-divider />
                <div class="sidenav-section-label">Accès &amp; Sécurité</div>
                <a mat-list-item routerLink="/users" routerLinkActive="mat-nav-active" (click)="mobileDrawer.close()">
                    <mat-icon matListItemIcon>group</mat-icon>
                    <span matListItemTitle>Utilisateurs</span>
                </a>
                <a mat-list-item routerLink="/users/create" routerLinkActive="mat-nav-active" (click)="mobileDrawer.close()">
                    <mat-icon matListItemIcon>person_add</mat-icon>
                    <span matListItemTitle>Ajouter un utilisateur</span>
                </a>
            }
        </mat-nav-list>
    </mat-sidenav>

    <mat-sidenav-content>
        <mat-toolbar class="app-toolbar">
            <button
                mat-icon-button
                type="button"
                class="mobile-menu-trigger"
                (click)="mobileDrawer.toggle()"
                aria-label="Ouvrir le menu"
            >
                <mat-icon>menu</mat-icon>
            </button>

            <a routerLink="/kanban" aria-label="CosmIA" class="brand-link">
                <span class="brand-accent">Cosm</span><span>IA</span>
            </a>

            <mat-divider vertical class="toolbar-divider" />

            <nav class="desktop-nav">
                @if (auth.isSuperAdmin()) {
                    <a
                        mat-button
                        routerLink="/dashboard"
                        routerLinkActive="mat-nav-active"
                    >
                        Dashboard
                    </a>
                }
                @for (link of navLinks; track link.href) {
                    <a
                        mat-button
                        [routerLink]="link.href"
                        routerLinkActive="mat-nav-active"
                    >
                        {{ link.label }}
                    </a>
                }
            </nav>

            <div class="toolbar-spacer"></div>

            @if (auth.isSuperAdmin()) {
                <button
                    mat-button
                    type="button"
                    [matMenuTriggerFor]="accessMenu"
                    class="access-trigger"
                >
                    <span>Accès &amp; Sécurité</span>
                    <mat-icon iconPositionEnd>expand_more</mat-icon>
                </button>
                <mat-menu #accessMenu="matMenu">
                    <a mat-menu-item routerLink="/users">
                        <mat-icon>group</mat-icon>
                        <span>Utilisateurs</span>
                    </a>
                    <a mat-menu-item routerLink="/users/create">
                        <mat-icon>person_add</mat-icon>
                        <span>Ajouter un utilisateur</span>
                    </a>
                </mat-menu>
                <mat-divider vertical class="toolbar-divider-sm" />
            }

            <mat-button-toggle-group
                [value]="theme.mode()"
                (change)="theme.setMode($event.value)"
                [hideSingleSelectionIndicator]="true"
                aria-label="Thème de l'interface"
                class="theme-toggle-group"
            >
                <mat-button-toggle value="light" title="Clair" aria-label="Thème clair">
                    <mat-icon>light_mode</mat-icon>
                </mat-button-toggle>
                <mat-button-toggle value="dark" title="Sombre" aria-label="Thème sombre">
                    <mat-icon>dark_mode</mat-icon>
                </mat-button-toggle>
                <mat-button-toggle value="system" title="Système" aria-label="Thème système">
                    <mat-icon>desktop_windows</mat-icon>
                </mat-button-toggle>
            </mat-button-toggle-group>

            <mat-divider vertical class="toolbar-divider-always" />

            <button
                mat-button
                type="button"
                [matMenuTriggerFor]="userMenu"
                class="user-trigger"
            >
                <span class="user-trigger-inner">
                    <span class="avatar-circle">{{ userInitials() }}</span>
                    <span class="user-name-label">{{ auth.userName() }}</span>
                    <mat-icon>expand_more</mat-icon>
                </span>
            </button>

            <mat-menu #userMenu="matMenu" xPosition="before">
                <div class="menu-user-head" (click)="$event.stopPropagation()">
                    <span class="avatar-circle avatar-circle-lg">{{ userInitials() }}</span>
                    <div style="min-width:0;">
                        <div class="menu-user-name truncate">{{ auth.userName() }}</div>
                        <div class="menu-user-email truncate">{{ auth.userEmail() }}</div>
                    </div>
                </div>
                <mat-divider />
                <a mat-menu-item routerLink="/settings/profile">
                    <mat-icon>settings</mat-icon>
                    <span>Paramètres</span>
                </a>
                <button mat-menu-item type="button" (click)="logout()">
                    <mat-icon style="color: var(--mat-sys-error);">logout</mat-icon>
                    <span style="color: var(--mat-sys-error);">Se déconnecter</span>
                </button>
            </mat-menu>
        </mat-toolbar>

        <main class="main-content">
            <router-outlet />
        </main>
    </mat-sidenav-content>
</mat-sidenav-container>
    `,
})
export class AppShellComponent {
    readonly auth = inject(AuthService);
    readonly theme = inject(ThemeService);
    private readonly router = inject(Router);

    readonly userInitials = computed(() => initialsFor(this.auth.userName()));

    readonly navLinks = [
        { label: 'Toutes les demandes', href: '/kanban', icon: 'view_kanban' },
        { label: 'Retour & Retractations', href: '/kanban-retour-retractation', icon: 'assignment_return' },
        { label: "Changement d'adresse", href: '/kanban-changement-adresse', icon: 'location_on' },
        { label: 'Invertion de colis', href: '/kanban-invertion-colis', icon: 'inventory_2' },
        { label: 'Tickets redondants', href: '/tiket-redondant', icon: 'content_copy' },
    ];

    async logout(): Promise<void> {
        await this.auth.logout();
        await this.router.navigateByUrl('/auth-login');
    }
}
