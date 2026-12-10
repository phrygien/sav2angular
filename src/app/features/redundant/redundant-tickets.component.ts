import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

interface RedundantGroup {
    mail: string;
    order: string;
    count: number;
    subjects: string[];
}

@Component({
    selector: 'app-redundant-tickets',
    standalone: true,
    imports: [FormsModule],
    template: `
<div class="mx-auto max-w-[90rem]">
    <div class="space-y-1">
        <h1 class="text-2xl font-medium text-zinc-900 dark:text-white">Tickets redondants</h1>
        <p class="text-sm text-zinc-500 dark:text-zinc-400">
            Expéditeurs ayant généré plusieurs tickets similaires.
            @if (loaded()) {
                <span>({{ total() }} groupes)</span>
            }
        </p>
    </div>

    <div class="mt-5 flex flex-wrap items-center gap-3">
        <select
            [(ngModel)]="status"
            (ngModelChange)="page = 1; load()"
            class="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
        >
            <option value="all">Tous les statuts</option>
        </select>
        <select
            [(ngModel)]="dateRange"
            (ngModelChange)="page = 1; load()"
            class="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
        >
            <option value="1">Période : 1</option>
        </select>
        <div class="ms-auto flex items-center gap-2">
            <button
                type="button"
                (click)="load()"
                class="cursor-pointer rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:bg-zinc-700"
                title="Actualiser"
            >
                <i class="hgi-stroke hgi-refresh" [class.animate-spin]="loading()"></i>
            </button>
            <span class="text-xs text-zinc-500">Par page</span>
            <select
                [(ngModel)]="perPage"
                (ngModelChange)="page = 1; load()"
                class="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
            >
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
            </select>
        </div>
    </div>

    <div class="mt-5 overflow-hidden rounded-xl border border-zinc-300/70 bg-white dark:border-zinc-700 dark:bg-zinc-800">
        <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-zinc-200 text-sm dark:divide-zinc-700">
                <thead class="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-900/70 dark:text-zinc-400">
                    <tr>
                        <th class="w-10 px-4 py-3"></th>
                        <th class="px-4 py-3 text-left">Expéditeur</th>
                        <th class="px-4 py-3 text-left">N° commande</th>
                        <th class="px-4 py-3 text-right">Tickets</th>
                        <th class="px-4 py-3 text-left">Sujets</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-zinc-200 dark:divide-zinc-700">
                    @if (!loaded()) {
                        <tr><td colspan="5" class="px-4 py-8 text-center text-zinc-500">Chargement…</td></tr>
                    } @else if (rows().length === 0) {
                        <tr><td colspan="5" class="px-4 py-8 text-center text-zinc-500">Aucun ticket redondant.</td></tr>
                    } @else {
                        @for (group of rows(); track keyFor(group)) {
                            <tr>
                                <td class="px-4 py-3 align-top">
                                    <button
                                        type="button"
                                        (click)="toggleRow(keyFor(group))"
                                        class="cursor-pointer rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                                    >
                                        <i
                                            class="hgi-stroke hgi-arrow-down-01 inline-block transition-transform"
                                            [class.-rotate-90]="isCollapsed(keyFor(group))"
                                        ></i>
                                    </button>
                                </td>
                                <td class="whitespace-nowrap px-4 py-3 align-top font-semibold text-zinc-900 dark:text-white">{{ group.mail }}</td>
                                <td class="px-4 py-3 align-top">
                                    <span
                                        class="rounded px-2 py-0.5 text-xs font-semibold"
                                        [class]="group.order === 'inconnu' ? 'bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300' : 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300'"
                                    >
                                        {{ group.order }}
                                    </span>
                                </td>
                                <td class="px-4 py-3 text-right align-top">
                                    <span class="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-500/20 dark:text-red-300">
                                        {{ group.count }}
                                    </span>
                                </td>
                                <td class="max-w-xl px-4 py-3 align-top">
                                    @if (isCollapsed(keyFor(group))) {
                                        <div class="truncate text-xs">{{ group.subjects[0] || '' }}</div>
                                    } @else {
                                        <div>
                                            <div class="mb-1 text-xs text-zinc-500">{{ group.subjects.length }} sujet(s) distinct(s)</div>
                                            <ul class="divide-y divide-zinc-100 rounded-md border border-zinc-200 dark:divide-zinc-700 dark:border-zinc-700">
                                                @for (s of group.subjects; track $index) {
                                                    <li class="px-3 py-1.5 text-xs">{{ s }}</li>
                                                }
                                            </ul>
                                        </div>
                                    }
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
export class RedundantTicketsComponent implements OnInit {
    private readonly http = inject(HttpClient);
    private readonly platformId = inject(PLATFORM_ID);

    readonly loaded = signal(false);
    readonly loading = signal(false);
    readonly total = signal(0);
    readonly rows = signal<RedundantGroup[]>([]);
    private readonly collapsed = signal<Record<string, boolean>>({});

    status = 'all';
    dateRange = '1';
    perPage = '10';
    page = 1;

    ngOnInit(): void {
        if (isPlatformBrowser(this.platformId)) {
            this.load();
        }
    }

    keyFor(g: RedundantGroup): string {
        return `${g.mail}|${g.order}`;
    }

    isCollapsed(key: string): boolean {
        return Boolean(this.collapsed()[key]);
    }

    toggleRow(key: string): void {
        this.collapsed.update((map) => ({ ...map, [key]: !map[key] }));
    }

    async load(): Promise<void> {
        this.loading.set(true);
        try {
            const params = new HttpParams()
                .set('status', this.status)
                .set('dateRange', this.dateRange)
                .set('perPage', this.perPage)
                .set('page', String(this.page));
            const data = await firstValueFrom(
                this.http.get<{ rows: RedundantGroup[]; total: number }>('/api/redundant-tickets', { params }),
            );
            this.rows.set(data.rows || []);
            this.total.set(data.total || 0);
            this.loaded.set(true);
        } finally {
            this.loading.set(false);
        }
    }
}
