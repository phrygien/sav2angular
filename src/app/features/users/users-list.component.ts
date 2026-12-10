import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

interface UserRow {
    id: number | string;
    name: string;
    email: string;
    is_admin: boolean;
    role_label: string;
    projects: Array<{ id: number | string; name: string }> | null;
}

@Component({
    selector: 'app-users-list',
    standalone: true,
    imports: [
        RouterLink,
        MatCardModule,
        MatButtonModule,
        MatIconModule,
        MatTableModule,
        MatTooltipModule,
    ],
    styles: [`
        .users-wrap {
            max-width: 72rem;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
            gap: 1.5rem;
        }
        .users-head {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
        }
        .users-actions {
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
        .projects-chips {
            display: flex;
            flex-wrap: wrap;
            gap: 0.35rem;
            padding: 0.45rem 0;
        }
        .empty-cell {
            padding: 2rem;
            text-align: center;
            color: var(--mat-sys-on-surface-variant);
        }
    `],
    template: `
<div class="users-wrap">
    <div class="users-head">
        <div>
            <h1 class="page-title">Utilisateurs</h1>
            <p class="page-subtitle">Gérez les comptes et leurs projets affectés.</p>
        </div>
        <div class="users-actions">
            <button mat-icon-button type="button" (click)="load()" matTooltip="Actualiser" aria-label="Actualiser">
                <mat-icon [class.is-spinning]="loading()">refresh</mat-icon>
            </button>
            <a mat-flat-button routerLink="/users/create">
                <mat-icon>person_add</mat-icon>
                <span>Ajouter un utilisateur</span>
            </a>
        </div>
    </div>

    <mat-card appearance="outlined" class="mat-table-shell">
        @if (!loaded()) {
            <div class="empty-cell">Chargement…</div>
        } @else {
            <table mat-table [dataSource]="rows()">
                <ng-container matColumnDef="name">
                    <th mat-header-cell *matHeaderCellDef>Nom</th>
                    <td mat-cell *matCellDef="let u" style="font-weight:700;">{{ u.name }}</td>
                </ng-container>

                <ng-container matColumnDef="email">
                    <th mat-header-cell *matHeaderCellDef>E-mail</th>
                    <td mat-cell *matCellDef="let u" style="color:var(--mat-sys-on-surface-variant);">{{ u.email }}</td>
                </ng-container>

                <ng-container matColumnDef="role">
                    <th mat-header-cell *matHeaderCellDef>Rôle</th>
                    <td mat-cell *matCellDef="let u">
                        <span class="mat-tag" [class]="u.is_admin ? 'mat-tag-amber' : 'mat-tag-neutral'">
                            {{ u.role_label }}
                        </span>
                    </td>
                </ng-container>

                <ng-container matColumnDef="projects">
                    <th mat-header-cell *matHeaderCellDef>Projets</th>
                    <td mat-cell *matCellDef="let u">
                        <div class="projects-chips">
                            @if (u.projects && u.projects.length > 0) {
                                @for (p of u.projects; track p.id) {
                                    <span class="mat-tag mat-tag-blue">{{ p.name }}</span>
                                }
                            } @else {
                                <span style="font-size:0.78rem; font-style:italic; color:var(--mat-sys-outline);">Aucun projet</span>
                            }
                        </div>
                    </td>
                </ng-container>

                <ng-container matColumnDef="actions">
                    <th mat-header-cell *matHeaderCellDef style="text-align:right;">Actions</th>
                    <td mat-cell *matCellDef="let u" style="text-align:right;">
                        <a mat-stroked-button [routerLink]="['/users/edit', u.id]">
                            Modifier
                        </a>
                    </td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
            </table>
        }
    </mat-card>
</div>
    `,
})
export class UsersListComponent implements OnInit {
    private readonly http = inject(HttpClient);
    private readonly platformId = inject(PLATFORM_ID);

    readonly displayedColumns = ['name', 'email', 'role', 'projects', 'actions'];
    readonly loaded = signal(false);
    readonly loading = signal(false);
    readonly rows = signal<UserRow[]>([]);

    ngOnInit(): void {
        if (isPlatformBrowser(this.platformId)) {
            this.load();
        }
    }

    async load(): Promise<void> {
        this.loading.set(true);
        try {
            const data = await firstValueFrom(this.http.get<{ rows: UserRow[] }>('/api/users'));
            this.rows.set(data.rows || []);
            this.loaded.set(true);
        } finally {
            this.loading.set(false);
        }
    }
}
