import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '../../core/services/toast.service';

interface ProjectOption {
    id: number | string;
    name: string;
}

@Component({
    selector: 'app-user-create',
    standalone: true,
    imports: [
        FormsModule,
        RouterLink,
        MatCardModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatCheckboxModule,
        MatButtonModule,
        MatIconModule,
    ],
    styles: [`
        .user-form-wrap {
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
        .section-label {
            margin-bottom: 0.5rem;
            font-size: 0.85rem;
            font-weight: 700;
            color: var(--mat-sys-on-surface-variant);
        }
        .projects-checks {
            display: grid;
            gap: 0.5rem;
        }
        .project-check-tile {
            padding: 0.35rem 0.6rem;
            border: 1px solid var(--mat-sys-outline-variant);
            border-radius: var(--mat-sys-corner-small);
        }
        .form-actions {
            display: flex;
            justify-content: flex-end;
            gap: 0.75rem;
            padding-top: 0.75rem;
        }
        @media (min-width: 640px) {
            .projects-checks { grid-template-columns: 1fr 1fr; }
        }
    `],
    template: `
<div class="user-form-wrap">
    <div>
        <a mat-button routerLink="/users" style="margin-bottom:0.5rem; margin-left:-0.5rem;">
            <mat-icon>arrow_back</mat-icon>
            <span>Retour aux utilisateurs</span>
        </a>
        <h1 class="page-title">Ajouter un utilisateur</h1>
        <p class="page-subtitle">Créez un compte et affectez-le aux projets concernés.</p>
    </div>

    @if (error()) {
        <div class="mat-alert mat-alert-danger">
            <mat-icon>error_outline</mat-icon>
            <span>{{ error() }}</span>
        </div>
    }

    <mat-card appearance="outlined" class="form-card">
        <form (ngSubmit)="submit()" class="form-stack">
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

            <div>
                <div class="section-label">Projets affectés</div>
                <div class="projects-checks">
                    @for (p of projects(); track p.id) {
                        <div class="project-check-tile">
                            <mat-checkbox
                                [checked]="isSelected(p.id)"
                                (change)="toggleProject(p.id, $event.checked)"
                            >
                                {{ p.name }}
                            </mat-checkbox>
                        </div>
                    }
                </div>
            </div>

            <div class="form-actions">
                <a mat-button routerLink="/users">Annuler</a>
                <button mat-flat-button type="submit" [disabled]="saving()">
                    {{ saving() ? 'Création…' : 'Créer' }}
                </button>
            </div>
        </form>
    </mat-card>
</div>
    `,
})
export class UserCreateComponent implements OnInit {
    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);
    private readonly toast = inject(ToastService);
    private readonly platformId = inject(PLATFORM_ID);

    name = '';
    email = '';
    role = 'simple_user';
    selectedIds = new Set<string>();

    readonly projects = signal<ProjectOption[]>([]);
    readonly error = signal<string | null>(null);
    readonly saving = signal(false);

    ngOnInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;
        this.loadProjects();
    }

    private async loadProjects(): Promise<void> {
        const data = await firstValueFrom(this.http.get<{ projects: ProjectOption[] }>('/api/kanban/init'));
        this.projects.set(data.projects || []);
    }

    isSelected(id: number | string): boolean {
        return this.selectedIds.has(String(id));
    }

    toggleProject(id: number | string, checked: boolean): void {
        const sid = String(id);
        if (checked) this.selectedIds.add(sid);
        else this.selectedIds.delete(sid);
    }

    async submit(): Promise<void> {
        this.saving.set(true);
        this.error.set(null);
        try {
            await firstValueFrom(
                this.http.post('/api/users', {
                    name: this.name,
                    email: this.email,
                    role: this.role,
                    project_ids: Array.from(this.selectedIds),
                }),
            );
            this.toast.show('Utilisateur créé avec succès', 'success');
            await this.router.navigateByUrl('/users');
        } catch (err) {
            if (err instanceof HttpErrorResponse && err.error?.error) {
                this.error.set(err.error.error);
            } else {
                this.error.set('Erreur lors de la création');
            }
        } finally {
            this.saving.set(false);
        }
    }
}
