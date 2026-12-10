import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
    imports: [FormsModule, RouterLink],
    template: `
<div class="mx-auto w-full max-w-2xl space-y-6">
    <div>
        <a routerLink="/users" class="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
            <i class="hgi-stroke hgi-arrow-left-01"></i>
            <span>Retour aux utilisateurs</span>
        </a>
        <h1 class="text-2xl font-semibold text-zinc-900 dark:text-white">Ajouter un utilisateur</h1>
        <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Créez un compte et affectez-le aux projets concernés.</p>
    </div>

    @if (error()) {
        <div class="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {{ error() }}
        </div>
    }

    <div class="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-700 dark:bg-zinc-800">
        <form (ngSubmit)="submit()" class="space-y-5">
            <div>
                <label class="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">Nom complet</label>
                <input
                    type="text"
                    name="name"
                    [(ngModel)]="name"
                    required
                    class="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
            </div>
            <div>
                <label class="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">Adresse e-mail</label>
                <input
                    type="email"
                    name="email"
                    [(ngModel)]="email"
                    required
                    class="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
            </div>
            <div>
                <label class="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">Rôle</label>
                <select
                    name="role"
                    [(ngModel)]="role"
                    class="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                >
                    <option value="simple_user">Utilisateur</option>
                    <option value="super_admin">Super admin</option>
                </select>
            </div>

            <div>
                <label class="mb-2 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">Projets affectés</label>
                <div class="grid gap-2 sm:grid-cols-2">
                    @for (p of projects(); track p.id) {
                        <label class="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700">
                            <input
                                type="checkbox"
                                [checked]="isSelected(p.id)"
                                (change)="toggleProject(p.id, $any($event.target).checked)"
                                class="size-4 rounded"
                            />
                            <span>{{ p.name }}</span>
                        </label>
                    }
                </div>
            </div>

            <div class="flex justify-end gap-3 pt-2">
                <a routerLink="/users" class="rounded-lg px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700">
                    Annuler
                </a>
                <button
                    type="submit"
                    [disabled]="saving()"
                    class="cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900"
                >
                    {{ saving() ? 'Création…' : 'Créer' }}
                </button>
            </div>
        </form>
    </div>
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
