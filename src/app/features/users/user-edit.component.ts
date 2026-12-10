import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
    imports: [FormsModule, RouterLink],
    template: `
<div class="mx-auto w-full max-w-2xl space-y-6">
    <div>
        <a routerLink="/users" class="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
            <i class="hgi-stroke hgi-arrow-left-01"></i>
            <span>Retour aux utilisateurs</span>
        </a>
        <h1 class="text-2xl font-semibold text-zinc-900 dark:text-white">Modifier l'utilisateur</h1>
        <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Modifiez les informations et gérez les projets affectés.</p>
    </div>

    @if (error()) {
        <div class="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {{ error() }}
        </div>
    }
    @if (success()) {
        <div class="rounded-xl border border-green-300 bg-green-50 p-3 text-sm text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300">
            {{ success() }}
        </div>
    }

    <div class="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-700 dark:bg-zinc-800">
        <form (ngSubmit)="save()" class="space-y-5">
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
            <div class="flex justify-end gap-3 pt-2">
                <a routerLink="/users" class="rounded-lg px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700">
                    Annuler
                </a>
                <button
                    type="submit"
                    [disabled]="saving()"
                    class="cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900"
                >
                    {{ saving() ? 'Enregistrement…' : 'Enregistrer' }}
                </button>
            </div>
        </form>
    </div>

    <div class="space-y-5 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-700 dark:bg-zinc-800">
        <div>
            <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">Projets affectés</h2>
            <p class="text-xs text-zinc-500">{{ assignments().length }} projet(s)</p>
        </div>

        @if (assignments().length === 0) {
            <p class="text-sm italic text-zinc-500">Cet utilisateur n'est affecté à aucun projet.</p>
        } @else {
            <ul class="divide-y divide-zinc-200 dark:divide-zinc-700">
                @for (a of assignments(); track a.user_project_id) {
                    <li class="flex items-center justify-between gap-3 py-3">
                        <div class="flex items-center gap-2">
                            <i class="hgi-stroke hgi-folder-01 text-blue-500"></i>
                            <span class="text-sm font-medium text-zinc-900 dark:text-white">{{ a.name }}</span>
                        </div>
                        <button
                            type="button"
                            (click)="removeProject(a.user_project_id)"
                            class="cursor-pointer rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
                        >
                            Désaffecter
                        </button>
                    </li>
                }
            </ul>
        }

        @if (availableProjects().length > 0) {
            <div class="flex items-end gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-700">
                <div class="flex-1">
                    <label class="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">Ajouter à un projet</label>
                    <select
                        [(ngModel)]="newProjectId"
                        class="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                    >
                        <option value="">Choisir un projet…</option>
                        @for (p of availableProjects(); track p.id) {
                            <option [value]="p.id.toString()">{{ p.name }}</option>
                        }
                    </select>
                </div>
                <button
                    type="button"
                    (click)="addProject()"
                    class="cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900"
                >
                    Ajouter
                </button>
            </div>
        }
    </div>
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
