import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription, firstValueFrom } from 'rxjs';

interface ProjectOption {
    id: number | string;
    name: string;
}

interface AssignmentItem {
    user_project_id: number | string;
    project_id: number | string;
    name: string;
}

@Component({
    selector: 'app-user-edit',
    standalone: true,
    imports: [
        FormsModule,
        RouterLink,
        MatCardModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatButtonModule,
        MatIconModule,
        MatListModule,
        MatDividerModule,
    ],
    styles: [`
        .user-edit-wrap {
            max-width: 42rem;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
            gap: 1.5rem;
        }
        .form-card {
            padding: 1.5rem;
            background-color: var(--mat-sys-surface);
        }
        .form-stack {
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
        }
        .form-actions {
            display: flex;
            justify-content: flex-end;
            gap: 0.75rem;
            padding-top: 0.5rem;
        }
        .assign-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            padding: 0.75rem 0;
        }
        .assign-add-row {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            padding-top: 1rem;
        }
    `],
    template: `
<div class="user-edit-wrap">
    <div>
        <a mat-button routerLink="/users" style="margin-bottom:0.5rem; margin-left:-0.5rem;">
            <mat-icon>arrow_back</mat-icon>
            <span>Retour aux utilisateurs</span>
        </a>
        <h1 class="page-title">Modifier l'utilisateur</h1>
        <p class="page-subtitle">Modifiez les informations et gérez les projets affectés.</p>
    </div>

    @if (error()) {
        <div class="mat-alert mat-alert-danger">
            <mat-icon>error_outline</mat-icon>
            <span>{{ error() }}</span>
        </div>
    }
    @if (success()) {
        <div class="mat-alert mat-alert-success">
            <mat-icon>check_circle</mat-icon>
            <span>{{ success() }}</span>
        </div>
    }

    <mat-card appearance="outlined" class="form-card">
        <form (ngSubmit)="save()" class="form-stack">
            <mat-form-field appearance="outline">
                <mat-label>Nom complet</mat-label>
                <input matInput type="text" name="name" [(ngModel)]="name" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
                <mat-label>Adresse e-mail</mat-label>
                <input matInput type="email" name="email" [(ngModel)]="email" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
                <mat-label>Rôle</mat-label>
                <mat-select name="role" [(ngModel)]="role">
                    <mat-option value="simple_user">Utilisateur</mat-option>
                    <mat-option value="super_admin">Super admin</mat-option>
                </mat-select>
            </mat-form-field>

            <div class="form-actions">
                <a mat-button routerLink="/users">Annuler</a>
                <button mat-flat-button type="submit" [disabled]="saving()">
                    {{ saving() ? 'Enregistrement…' : 'Enregistrer' }}
                </button>
            </div>
        </form>
    </mat-card>

    <mat-card appearance="outlined" class="form-card form-stack">
        <div>
            <h2 style="font-size:1.1rem; font-weight:700;">Projets affectés</h2>
            <p class="page-subtitle">{{ assignments().length }} projet(s)</p>
        </div>

        @if (assignments().length === 0) {
            <p style="font-size:0.875rem; font-style:italic; color:var(--mat-sys-on-surface-variant);">
                Cet utilisateur n'est affecté à aucun projet.
            </p>
        } @else {
            <div>
                @for (a of assignments(); track a.user_project_id; let last = $last) {
                    <div class="assign-row">
                        <div style="display:flex; align-items:center; gap:0.6rem;">
                            <mat-icon class="text-status-blue">folder</mat-icon>
                            <span style="font-weight:600;">{{ a.name }}</span>
                        </div>
                        <button
                            mat-stroked-button
                            type="button"
                            (click)="removeProject(a.user_project_id)"
                            style="color:var(--mat-sys-error); border-color:var(--mat-sys-error);"
                        >
                            Désaffecter
                        </button>
                    </div>
                    @if (!last) { <mat-divider /> }
                }
            </div>
        }

        @if (availableProjects().length > 0) {
            <mat-divider />
            <div class="assign-add-row">
                <mat-form-field appearance="outline" class="mat-form-compact" style="flex:1;">
                    <mat-label>Ajouter à un projet</mat-label>
                    <mat-select [(ngModel)]="newProjectId">
                        <mat-option value="">Choisir un projet…</mat-option>
                        @for (p of availableProjects(); track p.id) {
                            <mat-option [value]="p.id.toString()">{{ p.name }}</mat-option>
                        }
                    </mat-select>
                </mat-form-field>
                <button mat-flat-button type="button" (click)="addProject()">
                    Ajouter
                </button>
            </div>
        }
    </mat-card>
</div>
    `,
})
export class UserEditComponent implements OnInit, OnDestroy {
    private readonly http = inject(HttpClient);
    private readonly route = inject(ActivatedRoute);
    private readonly platformId = inject(PLATFORM_ID);

    userId = '';
    name = '';
    email = '';
    role = 'simple_user';
    newProjectId = '';

    readonly projects = signal<ProjectOption[]>([]);
    readonly assignments = signal<AssignmentItem[]>([]);
    readonly error = signal<string | null>(null);
    readonly success = signal<string | null>(null);
    readonly saving = signal(false);

    readonly availableProjects = computed(() => {
        const assigned = new Set(this.assignments().map((a) => String(a.project_id)));
        return this.projects().filter((p) => !assigned.has(String(p.id)));
    });

    private paramSub: Subscription | null = null;

    ngOnInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;
        this.paramSub = this.route.paramMap.subscribe((params) => {
            this.userId = params.get('id') || '';
            this.load();
        });
    }

    ngOnDestroy(): void {
        this.paramSub?.unsubscribe();
    }

    async load(): Promise<void> {
        try {
            const data = await firstValueFrom(
                this.http.get<{
                    user?: { name?: string; email?: string; role?: string };
                    projects?: ProjectOption[];
                    assignments?: AssignmentItem[];
                }>(`/api/users/${this.userId}`),
            );
            this.name = data.user?.name || '';
            this.email = data.user?.email || '';
            this.role = data.user?.role || 'simple_user';
            this.projects.set(data.projects || []);
            this.assignments.set(data.assignments || []);
        } catch (err) {
            if (err instanceof HttpErrorResponse && err.error?.error) {
                this.error.set(err.error.error);
            } else {
                this.error.set('Introuvable');
            }
        }
    }

    async save(): Promise<void> {
        this.saving.set(true);
        this.error.set(null);
        this.success.set(null);
        try {
            await firstValueFrom(
                this.http.put(`/api/users/${this.userId}`, {
                    name: this.name,
                    email: this.email,
                    role: this.role,
                }),
            );
            this.success.set('Utilisateur modifié avec succès.');
        } catch (err) {
            if (err instanceof HttpErrorResponse && err.error?.error) {
                this.error.set(err.error.error);
            } else {
                this.error.set('Erreur lors de la sauvegarde');
            }
        } finally {
            this.saving.set(false);
        }
    }

    async addProject(): Promise<void> {
        if (!this.newProjectId) return;
        await firstValueFrom(
            this.http.post(`/api/users/${this.userId}/projects`, { project_id: this.newProjectId }),
        );
        this.newProjectId = '';
        this.success.set('Projet ajouté.');
        await this.load();
    }

    async removeProject(upId: number | string): Promise<void> {
        await firstValueFrom(this.http.delete(`/api/users/${this.userId}/projects/${upId}`));
        this.success.set('Projet retiré.');
        await this.load();
    }
}
