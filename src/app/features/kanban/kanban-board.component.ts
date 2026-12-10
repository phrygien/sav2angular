import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, HostListener, OnDestroy, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, firstValueFrom } from 'rxjs';
import { LABEL_OPTIONS, STATUSES, STATUS_KEYS, initialsFor } from '../../core/constants';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

interface ProjectItem {
    id: number | string;
    name: string;
}

interface AssignableUser {
    id: number;
    name: string;
}

interface TicketCard {
    id: number | string;
    num: string;
    subject: string;
    client: string;
    order: string | null;
    label: string;
    project: string | null;
    attention: boolean;
    assignee_id: number | null;
    assignee: string | null;
    assignee_color: string | null;
    date: string | null;
    time: string | null;
}

interface KanbanColumnData {
    tickets: TicketCard[];
    page: number;
    lastPage: number;
    total: number;
    error: string | null;
}

interface DistributionRow {
    user_id: number;
    name: string;
    color: string;
    en_attente: number;
    en_cours: number;
    cloture: number;
    total: number;
}

interface DistributionCounts {
    en_attente: number;
    en_cours: number;
    cloture: number;
    total?: number;
}

@Component({
    selector: 'app-kanban-board',
    standalone: true,
    imports: [FormsModule],
    template: `
<div class="mx-auto max-w-[110rem]">
    <!-- En-tête : Répartition + Mes tickets -->
    <div class="mb-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <!-- Panneau Répartition -->
        <div class="flex min-w-0 flex-col rounded-xl border border-zinc-200/70 bg-zinc-50 px-[3px] pb-[3px] dark:border-zinc-700/50 dark:bg-zinc-900/60">
            <div class="flex flex-wrap items-center gap-2 px-3 py-1.5">
                <span class="text-[11px] font-semibold uppercase tracking-wide text-purple-600 dark:text-purple-400">Répartition</span>
                @if (distReady() && !distError()) {
                    <div class="flex flex-wrap items-center gap-3 text-[11px]">
                        <span class="text-zinc-500 dark:text-zinc-400">
                            <span class="font-semibold tabular-nums text-zinc-800 dark:text-zinc-100">{{ distGrandTotal() }}</span> au total
                        </span>
                        <span class="inline-flex items-center gap-1">
                            <span class="size-1.5 rounded-full bg-amber-500"></span>
                            <span class="font-semibold tabular-nums text-amber-600 dark:text-amber-400">{{ distTotals().en_attente }}</span>
                            <span class="text-zinc-500 dark:text-zinc-400">En attente</span>
                        </span>
                        <span class="inline-flex items-center gap-1">
                            <span class="size-1.5 rounded-full bg-blue-500"></span>
                            <span class="font-semibold tabular-nums text-blue-600 dark:text-blue-400">{{ distTotals().en_cours }}</span>
                            <span class="text-zinc-500 dark:text-zinc-400">En cours</span>
                        </span>
                        <span class="inline-flex items-center gap-1">
                            <span class="size-1.5 rounded-full bg-green-500"></span>
                            <span class="font-semibold tabular-nums text-green-600 dark:text-green-400">{{ distTotals().cloture }}</span>
                            <span class="text-zinc-500 dark:text-zinc-400">Clôturé</span>
                        </span>
                    </div>
                }
                <div class="ms-auto flex items-center gap-1">
                    @if (userFilterId() !== null) {
                        <button
                            type="button"
                            (click)="filterByUser(null)"
                            class="inline-flex cursor-pointer items-center gap-1 rounded-md bg-zinc-200 px-2 py-0.5 text-[11px] font-medium text-zinc-800 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-zinc-100"
                        >
                            <i class="hgi-stroke hgi-cancel-01 text-[10px]"></i>
                            Retirer le filtre
                        </button>
                    }
                    <button
                        type="button"
                        (click)="loadDistribution()"
                        class="cursor-pointer rounded-md p-1 text-zinc-500 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800"
                        title="Actualiser"
                    >
                        <i class="hgi-stroke hgi-refresh text-xs" [class.animate-spin]="distLoading()"></i>
                    </button>
                    <button
                        type="button"
                        (click)="distOpen.set(!distOpen())"
                        class="cursor-pointer rounded-md p-1 text-zinc-500 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800"
                        title="Replier / Déplier"
                    >
                        <i class="hgi-stroke text-xs" [class]="distOpen() ? 'hgi-arrow-up-01' : 'hgi-arrow-down-01'"></i>
                    </button>
                </div>
            </div>

            @if (distOpen()) {
                <div class="rounded-lg border border-zinc-200 bg-white p-1.5 dark:border-zinc-700/60 dark:bg-zinc-800/60">
                    <div class="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-1.5">
                        @for (row of distRows(); track row.user_id) {
                            <button
                                type="button"
                                (click)="filterByUser(userFilterId() === row.user_id ? null : row.user_id)"
                                class="flex w-full cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-left transition"
                                [class]="userFilterId() === row.user_id ? 'border-purple-400 bg-purple-50 ring-2 ring-purple-400/30 dark:border-purple-500 dark:bg-purple-500/10' : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900/40 dark:hover:border-zinc-500'"
                            >
                                <span class="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-[10px] font-bold text-zinc-800 dark:bg-zinc-700 dark:text-white">
                                    {{ initials(row.name) }}
                                </span>
                                <span class="min-w-0 flex-1 truncate text-xs font-medium text-zinc-900 dark:text-white">{{ row.name }}</span>
                                <span class="flex shrink-0 items-center gap-2 text-[11px] tabular-nums">
                                    <span class="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400"><span class="size-1.5 rounded-full bg-amber-500"></span><span>{{ row.en_attente }}</span></span>
                                    <span class="inline-flex items-center gap-0.5 text-blue-600 dark:text-blue-400"><span class="size-1.5 rounded-full bg-blue-500"></span><span>{{ row.en_cours }}</span></span>
                                    <span class="inline-flex items-center gap-0.5 text-green-600 dark:text-green-400"><span class="size-1.5 rounded-full bg-green-500"></span><span>{{ row.cloture }}</span></span>
                                </span>
                                <span class="shrink-0 border-l border-zinc-200 pl-2 text-sm font-bold tabular-nums text-zinc-900 dark:border-zinc-700 dark:text-white">{{ row.total }}</span>
                            </button>
                        }
                        <div class="flex items-center gap-2 rounded-md border border-dashed border-zinc-300 bg-zinc-50/60 px-2 py-1.5 dark:border-zinc-600 dark:bg-zinc-900/20">
                            <span class="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-300">
                                <i class="hgi-stroke hgi-user-remove-01 text-xs"></i>
                            </span>
                            <span class="min-w-0 flex-1 truncate text-xs italic text-zinc-500 dark:text-zinc-400">Non assignés</span>
                            <span class="flex shrink-0 items-center gap-2 text-[11px] tabular-nums">
                                <span class="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400"><span class="size-1.5 rounded-full bg-amber-500"></span><span>{{ distUnassigned().en_attente }}</span></span>
                                <span class="inline-flex items-center gap-0.5 text-blue-600 dark:text-blue-400"><span class="size-1.5 rounded-full bg-blue-500"></span><span>{{ distUnassigned().en_cours }}</span></span>
                                <span class="inline-flex items-center gap-0.5 text-green-600 dark:text-green-400"><span class="size-1.5 rounded-full bg-green-500"></span><span>{{ distUnassigned().cloture }}</span></span>
                            </span>
                            <span class="shrink-0 border-l border-zinc-200 pl-2 text-sm font-bold tabular-nums text-zinc-900 dark:border-zinc-700 dark:text-white">{{ distUnassigned().total ?? 0 }}</span>
                        </div>
                    </div>
                </div>
            }
        </div>

        <!-- Mes tickets -->
        <div class="flex items-center justify-end gap-2 self-start rounded-xl border border-zinc-200/70 bg-zinc-50 px-3 py-2 dark:border-zinc-700/50 dark:bg-zinc-900/60">
            <button
                type="button"
                (click)="toggleMine()"
                [disabled]="!ready()"
                class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50"
                [class]="mine() ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900' : 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700'"
            >
                <i class="hgi-stroke hgi-user"></i>
                <span>Mes tickets</span>
            </button>
        </div>
    </div>

    <!-- Panneau Filtres -->
    <div class="mb-3 flex min-w-0 flex-col rounded-xl border border-zinc-200/70 bg-zinc-50 px-[3px] pb-[3px] dark:border-zinc-700/50 dark:bg-zinc-900/60">
        <div class="flex items-center px-3 py-1.5">
            <span class="text-[11px] font-semibold uppercase tracking-wide text-purple-600 dark:text-purple-400">Filtres</span>
        </div>
        <div class="flex flex-1 flex-col gap-2 rounded-lg border border-zinc-300/70 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-800 sm:flex-row sm:items-center sm:gap-3">
            <div class="flex w-full min-w-0 gap-2 sm:flex-1">
                <select
                    [(ngModel)]="labelId"
                    (ngModelChange)="loadAll()"
                    [disabled]="lockedLabel() !== null"
                    class="w-44 shrink-0 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 focus:outline-none disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 sm:w-64"
                >
                    <option value="">Toutes catégories</option>
                    @for (lbl of labelOptions; track lbl.id) {
                        <option [value]="lbl.id">{{ lbl.name }}</option>
                    }
                </select>

                <div class="relative min-w-0 flex-1 sm:min-w-56">
                    <i class="hgi-stroke hgi-search-01 pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400"></i>
                    <input
                        type="text"
                        [(ngModel)]="search"
                        (ngModelChange)="onSearchInput()"
                        placeholder="Rechercher..."
                        class="w-full rounded-lg border border-zinc-300 bg-white py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
                    />
                </div>
            </div>

            @if (ready() && (auth.isSuperAdmin() || projects().length > 1)) {
                <div class="flex w-full min-w-0 items-center gap-0.5 overflow-x-auto rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-700/60 sm:ml-auto sm:w-auto sm:shrink-0">
                    @if (auth.isSuperAdmin()) {
                        <button
                            type="button"
                            (click)="setProject('all')"
                            class="flex-1 cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors sm:flex-none"
                            [class]="projectId() === 'all' ? 'bg-white text-zinc-800 shadow-sm dark:bg-zinc-600 dark:text-white' : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-300'"
                        >
                            Tous
                        </button>
                    }
                    @for (proj of projects(); track proj.id) {
                        <button
                            type="button"
                            (click)="setProject(proj.id.toString())"
                            class="flex-1 cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors sm:flex-none"
                            [class]="projectId() === proj.id.toString() ? 'bg-white text-zinc-800 shadow-sm dark:bg-zinc-600 dark:text-white' : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-300'"
                        >
                            {{ proj.name }}
                        </button>
                    }
                </div>
            }
        </div>
    </div>

    <!-- Barre de statut drag & drop / API -->
    <div class="mb-1.5 flex h-5 items-center text-xs" aria-live="polite">
        @if (dragging() !== null) {
            <div class="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <i class="hgi-stroke hgi-arrow-left-right"></i>
                <span>Déposez le ticket dans une colonne pour changer son statut</span>
            </div>
        } @else if (mutating()) {
            <div class="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                <i class="hgi-stroke hgi-loading-03 animate-spin"></i>
                <span>Mise à jour en cours…</span>
            </div>
        } @else if (notice()) {
            <div class="flex items-center gap-1.5 text-green-600 dark:text-green-400">
                <i class="hgi-stroke hgi-checkmark-circle-02"></i>
                <span>{{ notice() }}</span>
            </div>
        }
    </div>

    <!-- Colonnes Kanban -->
    <div class="snap-x snap-mandatory overflow-x-auto pb-2 sm:snap-none">
        <div class="flex h-[calc(100dvh-15rem)] min-h-96 w-max gap-6 sm:w-full">
            @for (colKey of statusKeys; track colKey) {
                <div
                    class="flex h-full w-80 shrink-0 snap-center flex-col rounded-xl border border-zinc-200/80 bg-zinc-50 p-2 transition dark:border-zinc-700/60 dark:bg-zinc-900/70 sm:w-0 sm:flex-1"
                    [class]="over() === colKey ? 'ring-2 ring-blue-500/60 bg-blue-50/40 dark:bg-blue-950/20' : ''"
                    (dragover)="onDragOver($event, colKey)"
                    (dragleave)="onDragLeave($event, colKey)"
                    (drop)="handleDrop($event, colKey)"
                >
                    <!-- En-tête de colonne -->
                    <div class="mb-2 flex items-center justify-between px-1.5 py-1">
                        <div class="flex items-center gap-2">
                            <span class="size-2.5 rounded-full" [class]="statuses[colKey].dot"></span>
                            <h2 class="text-sm font-semibold text-zinc-900 dark:text-white">{{ statuses[colKey].title }}</h2>
                        </div>
                        <span class="rounded-full bg-zinc-200 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                            {{ columns()[colKey]?.total ?? 0 }}
                        </span>
                    </div>

                    <!-- Liste des cartes -->
                    <div class="flex-1 space-y-2 overflow-y-auto pr-0.5">
                        @if (!ready() || loadingBoard()) {
                            <div class="space-y-2">
                                @for (idx of [1, 2, 3, 4]; track idx) {
                                    <div class="h-24 animate-pulse rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-800">
                                        <div class="h-3 w-20 rounded bg-zinc-200 dark:bg-zinc-700"></div>
                                        <div class="mt-2 h-4 w-3/4 rounded bg-zinc-200 dark:bg-zinc-700"></div>
                                        <div class="mt-2 h-3 w-1/2 rounded bg-zinc-200 dark:bg-zinc-700"></div>
                                    </div>
                                }
                            </div>
                        } @else if (columns()[colKey]?.error) {
                            <div class="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-700/40 dark:bg-red-950/30 dark:text-red-300">
                                {{ columns()[colKey]?.error }}
                            </div>
                        } @else if ((columns()[colKey]?.tickets?.length ?? 0) === 0) {
                            <div class="flex h-28 items-center justify-center rounded-lg border border-dashed border-zinc-300 text-xs text-zinc-400 dark:border-zinc-700">
                                Aucun ticket
                            </div>
                        } @else {
                            @for (card of (columns()[colKey]?.tickets ?? []); track card.id) {
                                <div
                                    draggable="true"
                                    (dragstart)="dragging.set(card.id); from.set(colKey)"
                                    (dragend)="dragging.set(null); from.set(null); over.set(null)"
                                    (click)="openTicket(card.id)"
                                    class="group cursor-pointer rounded-xl border border-zinc-200/80 bg-zinc-100/70 p-[2px] transition hover:border-zinc-300 dark:border-zinc-700/60 dark:bg-zinc-900/50 dark:hover:border-zinc-600"
                                >
                                    <div class="flex items-center gap-1.5 px-2.5 py-1 text-[11px]">
                                        <span class="font-mono font-semibold text-zinc-700 dark:text-zinc-300">{{ card.num || ('#' + card.id) }}</span>
                                        @if (card.attention) {
                                            <span class="inline-flex size-2 rounded-full bg-red-500" title="Réponse client en attente"></span>
                                        }
                                        @if (card.project) {
                                            <span class="truncate text-zinc-500 dark:text-zinc-400">• {{ card.project }}</span>
                                        }
                                        @if (card.label) {
                                            <span class="ms-auto max-w-28 truncate rounded bg-zinc-200/80 px-1.5 py-0.5 text-[10px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                                {{ card.label }}
                                            </span>
                                        }
                                    </div>

                                    <div class="flex items-start gap-2 rounded-[10px] border border-zinc-200/80 bg-white px-3 py-2.5 shadow-2xs transition group-hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:group-hover:border-zinc-600">
                                        <div class="min-w-0 flex-1">
                                            <div class="truncate text-[13px] font-medium leading-tight text-zinc-900 dark:text-white" [title]="card.subject">
                                                {{ card.subject || '(sans objet)' }}
                                            </div>
                                            @if (card.client) {
                                                <div class="mt-0.5 truncate text-[11px] leading-tight text-zinc-500 dark:text-zinc-400">{{ card.client }}</div>
                                            }
                                            <div class="mt-1.5 flex min-w-0 items-center gap-1.5 text-[11px] leading-tight">
                                                @if (card.order) {
                                                    <span class="shrink-0 font-semibold text-zinc-700 dark:text-zinc-200">Cmd {{ card.order }}</span>
                                                }
                                                @if (card.order && card.date) {
                                                    <span class="text-zinc-400">•</span>
                                                }
                                                @if (card.date) {
                                                    <span class="truncate font-medium text-zinc-600 dark:text-zinc-300">
                                                        {{ card.date }}{{ card.time ? ' ' + card.time : '' }}
                                                    </span>
                                                }
                                            </div>
                                        </div>

                                        <div class="relative flex shrink-0 items-center gap-1" (click)="$event.stopPropagation()">
                                            @if (card.assignee) {
                                                <span
                                                    class="inline-flex size-6 items-center justify-center rounded-full bg-zinc-200 text-[10px] font-bold text-zinc-800 dark:bg-zinc-700 dark:text-white"
                                                    [title]="'Assigné à ' + card.assignee"
                                                >
                                                    {{ initials(card.assignee) }}
                                                </span>
                                            }
                                            @if (auth.meId() !== null) {
                                                <button
                                                    type="button"
                                                    (click)="takeTicket(card)"
                                                    [disabled]="card.assignee_id === auth.meId()"
                                                    [title]="card.assignee_id === auth.meId() ? 'Pris' : 'Prendre'"
                                                    class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-700"
                                                >
                                                    <i
                                                        class="hgi-stroke text-xs"
                                                        [class]="card.assignee_id === auth.meId() ? 'hgi-checkmark-circle-02 text-green-500' : 'hgi-hand-grip'"
                                                    ></i>
                                                </button>
                                            }
                                            @if (auth.canAssign()) {
                                                <div class="relative">
                                                    <button
                                                        type="button"
                                                        (click)="toggleAssignMenu($event, card.id)"
                                                        title="Assigner"
                                                        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-700"
                                                    >
                                                        <i class="hgi-stroke hgi-user-add-01 text-xs"></i>
                                                    </button>
                                                    @if (openAssignId() === card.id) {
                                                        <div class="absolute right-0 z-30 mt-1 w-44 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                                                            <div class="px-2 py-1 text-[10px] font-semibold uppercase text-zinc-400">Assigner à</div>
                                                            @for (u of users(); track u.id) {
                                                                <button
                                                                    type="button"
                                                                    (click)="assignTicket(card, u.id); openAssignId.set(null)"
                                                                    class="flex w-full cursor-pointer items-center justify-between rounded px-2 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-700"
                                                                >
                                                                    <span>{{ u.name }}</span>
                                                                    @if (card.assignee_id === u.id) {
                                                                        <i class="hgi-stroke hgi-tick-02 text-xs text-green-500"></i>
                                                                    }
                                                                </button>
                                                            }
                                                        </div>
                                                    }
                                                </div>
                                            }
                                        </div>
                                    </div>
                                </div>
                            }

                            @if (columns()[colKey] && columns()[colKey]!.page < columns()[colKey]!.lastPage) {
                                <button
                                    type="button"
                                    (click)="loadMore(colKey)"
                                    class="w-full cursor-pointer rounded-lg border border-zinc-200 bg-white py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                                >
                                    Charger plus...
                                </button>
                            }
                        }
                    </div>
                </div>
            }
        </div>
    </div>
</div>
    `,
})
export class KanbanBoardComponent implements OnInit, OnDestroy {
    readonly auth = inject(AuthService);
    private readonly http = inject(HttpClient);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly toast = inject(ToastService);
    private readonly platformId = inject(PLATFORM_ID);

    readonly statuses = STATUSES;
    readonly statusKeys = STATUS_KEYS;
    readonly labelOptions = LABEL_OPTIONS;

    readonly ready = signal(false);
    readonly loadingBoard = signal(false);
    readonly mutating = signal(false);
    readonly projects = signal<ProjectItem[]>([]);
    readonly users = signal<AssignableUser[]>([]);
    readonly userNames = signal<Record<string, string>>({});
    readonly projectId = signal('all');
    readonly lockedLabel = signal<string | null>(null);
    readonly mine = signal(false);
    readonly userFilterId = signal<number | null>(null);
    readonly columns = signal<Record<string, KanbanColumnData>>({});
    readonly dragging = signal<number | string | null>(null);
    readonly from = signal<string | null>(null);
    readonly over = signal<string | null>(null);
    readonly notice = signal<string | null>(null);
    readonly openAssignId = signal<number | string | null>(null);

    readonly distOpen = signal(false);
    readonly distReady = signal(false);
    readonly distLoading = signal(false);
    readonly distError = signal<string | null>(null);
    readonly distRows = signal<DistributionRow[]>([]);
    readonly distUnassigned = signal<DistributionCounts>({ en_attente: 0, en_cours: 0, cloture: 0, total: 0 });
    readonly distTotals = signal<DistributionCounts>({ en_attente: 0, en_cours: 0, cloture: 0 });
    readonly distGrandTotal = signal(0);

    labelId = '';
    search = '';

    private dataSub: Subscription | null = null;
    private searchTimer: ReturnType<typeof setTimeout> | null = null;
    private noticeTimer: ReturnType<typeof setTimeout> | null = null;

    @HostListener('document:click')
    onDocumentClick(): void {
        this.openAssignId.set(null);
    }

    ngOnInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;

        this.dataSub = this.route.data.subscribe(async (data) => {
            const defLabel = typeof data['defaultLabel'] === 'string' ? data['defaultLabel'] : '';
            const locked = typeof data['lockedLabel'] === 'string' ? data['lockedLabel'] : null;
            this.labelId = defLabel;
            this.lockedLabel.set(locked);

            if (!this.ready()) {
                await this.initBoard();
            } else {
                await this.loadAll();
            }
        });
    }

    ngOnDestroy(): void {
        this.dataSub?.unsubscribe();
        if (this.searchTimer) clearTimeout(this.searchTimer);
        if (this.noticeTimer) clearTimeout(this.noticeTimer);
    }

    initials(name: string): string {
        return initialsFor(name);
    }

    toggleAssignMenu(event: Event, cardId: number | string): void {
        event.stopPropagation();
        this.openAssignId.update((cur) => (cur === cardId ? null : cardId));
    }

    private async initBoard(): Promise<void> {
        this.loadDistribution();
        try {
            const data = await firstValueFrom(
                this.http.get<{
                    projects: ProjectItem[];
                    users: AssignableUser[];
                    userNames: Record<string, string>;
                    defaultProjectId: string;
                }>('/api/kanban/init'),
            );
            this.projects.set(data.projects || []);
            this.users.set(data.users || []);
            this.userNames.set(data.userNames || {});
            this.projectId.set(data.defaultProjectId || 'all');
        } catch {
            this.toast.show('Impossible de charger la configuration.', 'danger');
        }
        this.ready.set(true);
        await this.loadAll();
    }

    async loadDistribution(): Promise<void> {
        this.distLoading.set(true);
        this.distError.set(null);
        try {
            const data = await firstValueFrom(
                this.http.get<{
                    rows: DistributionRow[];
                    unassigned: DistributionCounts;
                    totals: DistributionCounts;
                    grandTotal: number;
                }>('/api/distribution'),
            );
            this.distRows.set(data.rows || []);
            this.distUnassigned.set(data.unassigned || { en_attente: 0, en_cours: 0, cloture: 0, total: 0 });
            this.distTotals.set(data.totals || { en_attente: 0, en_cours: 0, cloture: 0 });
            this.distGrandTotal.set(data.grandTotal || 0);
        } catch (err) {
            this.distError.set(err instanceof Error ? err.message : 'Erreur');
        } finally {
            this.distLoading.set(false);
            this.distReady.set(true);
        }
    }

    private buildParams(extra: Record<string, string | number> = {}): HttpParams {
        let p = new HttpParams();
        if (this.projectId() && this.projectId() !== 'all') p = p.set('project_id', this.projectId());
        if (this.labelId) p = p.set('label_id', this.labelId);
        if (this.search.trim()) p = p.set('search', this.search.trim());
        if (this.mine()) p = p.set('mine', '1');
        if (this.userFilterId() !== null) p = p.set('user_id', String(this.userFilterId()));
        for (const [k, v] of Object.entries(extra)) {
            p = p.set(k, String(v));
        }
        return p;
    }

    async loadAll(): Promise<void> {
        if (!this.ready()) return;
        this.loadingBoard.set(true);
        try {
            const data = await firstValueFrom(
                this.http.get<{ columns: Record<string, KanbanColumnData> }>('/api/kanban/tickets', {
                    params: this.buildParams(),
                }),
            );
            this.columns.set(data.columns || {});
        } finally {
            this.loadingBoard.set(false);
        }
    }

    onSearchInput(): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
            this.loadAll();
        }, 350);
    }

    async loadMore(status: string): Promise<void> {
        const col = this.columns()[status];
        if (!col || col.page >= col.lastPage) return;
        const nextPage = col.page + 1;
        const data = await firstValueFrom(
            this.http.get<{ columns: Record<string, KanbanColumnData> }>('/api/kanban/tickets', {
                params: this.buildParams({ status, page: nextPage }),
            }),
        );
        const fetched = data.columns?.[status];
        if (fetched) {
            this.columns.update((cols) => ({
                ...cols,
                [status]: {
                    ...fetched,
                    tickets: [...col.tickets, ...fetched.tickets],
                },
            }));
        }
    }

    setProject(id: string): void {
        this.projectId.set(id);
        this.loadAll();
    }

    toggleMine(): void {
        this.mine.update((v) => !v);
        if (this.mine()) this.userFilterId.set(null);
        this.loadAll();
    }

    filterByUser(uid: number | null): void {
        this.userFilterId.set(uid);
        if (uid !== null) this.mine.set(false);
        this.loadAll();
    }

    openTicket(id: number | string): void {
        this.router.navigate(['/kanban/details', id]);
    }

    onDragOver(event: DragEvent, colKey: string): void {
        event.preventDefault();
        this.over.set(colKey);
    }

    onDragLeave(event: DragEvent, colKey: string): void {
        const current = event.currentTarget as HTMLElement | null;
        const related = event.relatedTarget as Node | null;
        if (current && related && current.contains(related)) return;
        if (this.over() === colKey) this.over.set(null);
    }

    async handleDrop(event: DragEvent, toStatus: string): Promise<void> {
        event.preventDefault();
        const id = this.dragging();
        const fromStatus = this.from();
        this.dragging.set(null);
        this.from.set(null);
        this.over.set(null);
        if (!id || !fromStatus || fromStatus === toStatus) return;

        this.mutating.set(true);
        try {
            await firstValueFrom(this.http.put(`/api/tickets/${id}/status`, { status: toStatus }));

            const currentCols = this.columns();
            const fromCol = currentCols[fromStatus];
            const toCol = currentCols[toStatus];
            const idx = fromCol?.tickets.findIndex((t) => String(t.id) === String(id)) ?? -1;
            if (idx !== -1 && fromCol && toCol) {
                const moved = fromCol.tickets[idx];
                this.columns.set({
                    ...currentCols,
                    [fromStatus]: {
                        ...fromCol,
                        tickets: fromCol.tickets.filter((_, i) => i !== idx),
                        total: Math.max(0, fromCol.total - 1),
                    },
                    [toStatus]: {
                        ...toCol,
                        tickets: [moved, ...toCol.tickets],
                        total: toCol.total + 1,
                    },
                });
                this.flashNotice(`Ticket ${moved.num || '#' + id} déplacé vers ${STATUSES[toStatus].title}`);
            }
            this.loadDistribution();
        } catch (err) {
            this.toast.show(err instanceof Error ? err.message : 'Erreur de mise à jour', 'danger');
        } finally {
            this.mutating.set(false);
        }
    }

    async takeTicket(card: TicketCard): Promise<void> {
        const me = this.auth.meId();
        if (me === null) return;
        await this.assignTicket(card, me);
    }

    async assignTicket(card: TicketCard, userId: number): Promise<void> {
        this.mutating.set(true);
        try {
            await firstValueFrom(this.http.put(`/api/tickets/${card.id}/assign`, { user_id: userId }));
            card.assignee_id = userId;
            card.assignee = this.userNames()[String(userId)] || 'Agent';
            this.flashNotice(`Ticket ${card.num || '#' + card.id} assigné à ${card.assignee}`);
            this.loadDistribution();
        } catch (err) {
            this.toast.show(err instanceof Error ? err.message : 'Erreur assignation', 'danger');
        } finally {
            this.mutating.set(false);
        }
    }

    private flashNotice(msg: string): void {
        this.notice.set(msg);
        if (this.noticeTimer) clearTimeout(this.noticeTimer);
        this.noticeTimer = setTimeout(() => this.notice.set(null), 2500);
    }
}
