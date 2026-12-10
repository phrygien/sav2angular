import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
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
    imports: [RouterLink],
    template: `
<div class="mx-auto max-w-6xl space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
            <h1 class="text-2xl font-semibold text-zinc-900 dark:text-white">Utilisateurs</h1>
            <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Gérez les comptes et leurs projets affectés.</p>
        </div>
        <div class="flex items-center gap-2">
            <button
                type="button"
                (click)="load()"
                class="cursor-pointer rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                title="Actualiser"
            >
                <i class="hgi-stroke hgi-refresh" [class.animate-spin]="loading()"></i>
            </button>
            <a
                routerLink="/users/create"
                class="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900"
            >
                <i class="hgi-stroke hgi-user-add-01"></i>
                <span>Ajouter un utilisateur</span>
            </a>
        </div>
    </div>

    <div class="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
        <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-zinc-200 text-sm dark:divide-zinc-700">
                <thead class="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-900/70 dark:text-zinc-400">
                    <tr>
                        <th class="px-4 py-3 text-left">Nom</th>
                        <th class="px-4 py-3 text-left">E-mail</th>
                        <th class="px-4 py-3 text-left">Rôle</th>
                        <th class="px-4 py-3 text-left">Projets</th>
                        <th class="px-4 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-zinc-200 dark:divide-zinc-700">
                    @if (!loaded()) {
                        <tr><td colspan="5" class="px-4 py-8 text-center text-zinc-500">Chargement…</td></tr>
                    } @else {
                        @for (u of rows(); track u.id) {
                            <tr class="hover:bg-zinc-50 dark:hover:bg-zinc-700/40">
                                <td class="px-4 py-3 font-medium text-zinc-900 dark:text-white">{{ u.name }}</td>
                                <td class="px-4 py-3 text-zinc-600 dark:text-zinc-300">{{ u.email }}</td>
                                <td class="px-4 py-3">
                                    <span
                                        class="rounded px-2 py-0.5 text-xs font-semibold"
                                        [class]="u.is_admin ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300' : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300'"
                                    >
                                        {{ u.role_label }}
                                    </span>
                                </td>
                                <td class="px-4 py-3">
                                    <div class="flex flex-wrap gap-1">
                                        @if (u.projects && u.projects.length > 0) {
                                            @for (p of u.projects; track p.id) {
                                                <span class="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                                                    {{ p.name }}
                                                </span>
                                            }
                                        } @else {
                                            <span class="text-xs italic text-zinc-400">Aucun projet</span>
                                        }
                                    </div>
                                </td>
                                <td class="px-4 py-3 text-right">
                                    <a
                                        [routerLink]="['/users/edit', u.id]"
                                        class="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-700"
                                    >
                                        Modifier
                                    </a>
                                </td>
                            </tr>
                        }
                    }
                </tbody>
            </table>
        </div>
    </div>
</div>
    `,
})
export class UsersListComponent implements OnInit {
    private readonly http = inject(HttpClient);
    private readonly platformId = inject(PLATFORM_ID);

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
