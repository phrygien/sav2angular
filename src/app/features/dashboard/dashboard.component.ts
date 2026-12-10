import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
    Component,
    ElementRef,
    OnDestroy,
    OnInit,
    PLATFORM_ID,
    ViewChild,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import Chart from 'chart.js/auto';
import { firstValueFrom } from 'rxjs';
import { ACTIVITY_METRICS, MONTH_OPTIONS, buildYearOptions } from '../../core/constants';
import { ThemeService } from '../../core/services/theme.service';

interface ProjectSummary {
    id: number | string;
    name: string;
    en_attente: number;
    en_cours: number;
    cloture: number;
    total: number;
}

interface ActivityRow {
    date: string;
    day: string;
    month: string;
    active: boolean;
    cells: number[];
}

type DashboardTab = 'tickets' | 'partition' | 'repartition' | 'activite' | 'utilisateurs';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [FormsModule],
    template: `
<div class="mx-auto flex max-w-[90rem] flex-1 flex-col gap-8 pb-10 pt-2 lg:px-4">
    <div class="space-y-1">
        <h1 class="text-2xl font-medium text-zinc-900 dark:text-white">Dashboard</h1>
        <p class="text-sm text-zinc-500 dark:text-zinc-400">Vue d’ensemble de l’activité des tickets.</p>
    </div>

    <!-- Projets -->
    <section class="space-y-4">
        <div class="flex items-center justify-between">
            <div>
                <h2 class="text-sm font-medium text-zinc-900 dark:text-white">Projets</h2>
                <p class="text-xs text-zinc-500 dark:text-zinc-400">Volume des tickets par boutique.</p>
            </div>
            <button
                type="button"
                (click)="loadProjects()"
                class="cursor-pointer rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:bg-zinc-700"
                title="Actualiser"
            >
                <i class="hgi-stroke hgi-refresh" [class.animate-spin]="loadingProjects()"></i>
            </button>
        </div>

        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @if (loadingProjects() && projects().length === 0) {
                @for (idx of [1, 2, 3]; track idx) {
                    <div class="h-32 animate-pulse rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"></div>
                }
            }
            @for (proj of projects(); track proj.id) {
                <div class="rounded-xl border border-zinc-300/70 bg-white p-5 shadow-2xs dark:border-zinc-700 dark:bg-zinc-800">
                    <div class="flex items-center justify-between">
                        <h3 class="text-base font-semibold text-zinc-900 dark:text-white">{{ proj.name }}</h3>
                        <span class="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-zinc-800 dark:bg-zinc-700 dark:text-zinc-100">
                            {{ proj.total }}
                        </span>
                    </div>
                    <div class="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                        <div class="rounded-lg bg-amber-50 p-2 dark:bg-amber-500/10">
                            <div class="font-bold tabular-nums text-amber-600 dark:text-amber-400">{{ proj.en_attente }}</div>
                            <div class="text-[11px] text-zinc-500 dark:text-zinc-400">En attente</div>
                        </div>
                        <div class="rounded-lg bg-blue-50 p-2 dark:bg-blue-500/10">
                            <div class="font-bold tabular-nums text-blue-600 dark:text-blue-400">{{ proj.en_cours }}</div>
                            <div class="text-[11px] text-zinc-500 dark:text-zinc-400">En cours</div>
                        </div>
                        <div class="rounded-lg bg-green-50 p-2 dark:bg-green-500/10">
                            <div class="font-bold tabular-nums text-green-600 dark:text-green-400">{{ proj.cloture }}</div>
                            <div class="text-[11px] text-zinc-500 dark:text-zinc-400">Clôturé</div>
                        </div>
                    </div>
                </div>
            }
        </div>
    </section>

    <div class="border-t border-dashed border-zinc-300 dark:border-zinc-700"></div>

    <!-- Analyses -->
    <section class="space-y-4">
        <div class="space-y-1">
            <h2 class="text-sm font-medium text-zinc-900 dark:text-white">Analyses</h2>
            <p class="text-sm text-zinc-500 dark:text-zinc-400">Graphiques et détails de l’activité des tickets.</p>
        </div>

        <div class="overflow-hidden rounded-xl border border-zinc-300/70 bg-white dark:border-zinc-700 dark:bg-zinc-800">
            <!-- Onglets -->
            <div class="grid grid-cols-2 divide-x divide-zinc-200 border-b border-zinc-200 md:grid-cols-5 dark:divide-zinc-700 dark:border-zinc-700">
                @for (t of tabList; track t.key) {
                    <button
                        type="button"
                        (click)="selectTab(t.key)"
                        class="-mb-px cursor-pointer border-b-2 px-5 py-3 text-left transition"
                        [class]="tab() === t.key ? 'border-zinc-900 bg-white text-zinc-900 dark:border-white dark:bg-zinc-800 dark:text-white' : 'border-transparent bg-zinc-50 text-zinc-500 hover:text-zinc-900 dark:bg-zinc-900/60 dark:text-zinc-400 dark:hover:text-white'"
                    >
                        <div class="text-xs font-semibold">{{ t.label }}</div>
                        <div class="mt-0.5 truncate text-xs opacity-70">{{ t.hint }}</div>
                    </button>
                }
            </div>

            <!-- Contenu -->
            <div class="min-h-[24rem] p-6">
                <!-- TAB 1: TICKETS -->
                <div [class.hidden]="tab() !== 'tickets'" class="space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div class="text-sm text-zinc-600 dark:text-zinc-300">
                            Total sur la période : <span class="font-bold">{{ ticketsTotal() }}</span>
                        </div>
                        <div class="flex items-center gap-2">
                            <select
                                [(ngModel)]="ticketsRange"
                                (ngModelChange)="loadTicketsChart()"
                                class="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                            >
                                <option value="7">7 derniers jours</option>
                                <option value="14">14 derniers jours</option>
                                <option value="30">30 derniers jours</option>
                            </select>
                            <select
                                [(ngModel)]="ticketsStatus"
                                (ngModelChange)="loadTicketsChart()"
                                class="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                            >
                                <option value="all">Tous les statuts</option>
                                <option value="en attente">En attente</option>
                                <option value="en cours">En cours</option>
                                <option value="cloture">Clôturé</option>
                            </select>
                        </div>
                    </div>
                    <div class="relative h-72"><canvas #ticketsCanvas></canvas></div>
                </div>

                <!-- TAB 2: PARTITION -->
                <div [class.hidden]="tab() !== 'partition'" class="space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div class="text-sm text-zinc-600 dark:text-zinc-300">
                            Total réparti : <span class="font-bold">{{ partitionTotal() }}</span>
                        </div>
                        <select
                            [(ngModel)]="partitionProject"
                            (ngModelChange)="loadPartitionChart()"
                            class="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        >
                            <option value="all">Tous les projets</option>
                            @for (p of projects(); track p.id) {
                                <option [value]="p.id.toString()">{{ p.name }}</option>
                            }
                        </select>
                    </div>
                    <div class="relative h-72"><canvas #partitionCanvas></canvas></div>
                </div>

                <!-- TAB 3: REPARTITION DONUT -->
                <div [class.hidden]="tab() !== 'repartition'" class="space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div class="text-sm text-zinc-600 dark:text-zinc-300">
                            Total catégories : <span class="font-bold">{{ donutTotal() }}</span>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <select
                                [(ngModel)]="donutMonth"
                                (ngModelChange)="loadDonutChart()"
                                class="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                            >
                                @for (m of monthOptions; track m.value) {
                                    <option [value]="m.value">{{ m.label }}</option>
                                }
                            </select>
                            <select
                                [(ngModel)]="donutYear"
                                (ngModelChange)="loadDonutChart()"
                                class="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                            >
                                @for (y of yearOptions; track y.value) {
                                    <option [value]="y.value">{{ y.label }}</option>
                                }
                            </select>
                        </div>
                    </div>
                    <div class="relative h-72"><canvas #donutCanvas></canvas></div>
                </div>

                <!-- TAB 4: ACTIVITE -->
                <div [class.hidden]="tab() !== 'activite'" class="space-y-4">
                    <div class="flex flex-wrap items-center justify-end gap-2">
                        <select
                            [(ngModel)]="activityMonth"
                            (ngModelChange)="loadActivityChart()"
                            class="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        >
                            @for (m of monthOptions; track m.value) {
                                <option [value]="m.value">{{ m.label }}</option>
                            }
                        </select>
                        <select
                            [(ngModel)]="activityYear"
                            (ngModelChange)="loadActivityChart()"
                            class="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        >
                            @for (y of yearOptions; track y.value) {
                                <option [value]="y.value">{{ y.label }}</option>
                            }
                        </select>
                    </div>
                    <div class="relative h-72"><canvas #activityCanvas></canvas></div>
                </div>

                <!-- TAB 5: UTILISATEURS TABLE -->
                <div [class.hidden]="tab() !== 'utilisateurs'" class="space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div class="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                            @for (m of metrics; track m.key) {
                                @if (m.hint) {
                                    <span class="inline-flex items-center gap-1">
                                        <span class="font-semibold" [class]="m.color">{{ m.label }}</span>:
                                        <span>{{ m.hint }}</span>
                                    </span>
                                }
                            }
                        </div>
                        <div class="flex items-center gap-2">
                            <input
                                type="date"
                                [(ngModel)]="dateStart"
                                (ngModelChange)="loadActivityTable()"
                                class="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                            />
                            <input
                                type="date"
                                [(ngModel)]="dateEnd"
                                (ngModelChange)="loadActivityTable()"
                                class="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                            />
                        </div>
                    </div>

                    <div class="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-700">
                        <table class="min-w-full divide-y divide-zinc-200 text-xs dark:divide-zinc-700">
                            <thead class="bg-zinc-50 dark:bg-zinc-900/70">
                                <tr>
                                    <th class="px-3 py-2 text-left font-semibold">Date</th>
                                    @for (agent of tableAgents(); track agent) {
                                        <th [attr.colspan]="metrics.length" class="border-l border-zinc-200 px-3 py-2 text-center font-semibold dark:border-zinc-700">
                                            {{ agent }}
                                        </th>
                                    }
                                </tr>
                                <tr class="border-t border-zinc-200 dark:border-zinc-700">
                                    <th class="px-3 py-1.5"></th>
                                    @for (agent of tableAgents(); track agent) {
                                        @for (m of metrics; track m.key; let mi = $index) {
                                            <th
                                                class="px-2 py-1.5 text-center text-[10px] font-semibold"
                                                [class]="(mi === 0 ? 'border-l border-zinc-200 dark:border-zinc-700 ' : '') + m.color"
                                            >
                                                {{ m.label }}
                                            </th>
                                        }
                                    }
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-zinc-200 dark:divide-zinc-700">
                                @for (row of tableRows(); track row.date) {
                                    <tr class="hover:bg-zinc-50 dark:hover:bg-zinc-700/40">
                                        <td class="whitespace-nowrap px-3 py-2 font-medium">{{ row.day }} {{ row.month }}</td>
                                        @for (cell of row.cells; track $index) {
                                            <td
                                                class="px-2 py-2 text-center tabular-nums"
                                                [class]="($index % metrics.length === 0 ? 'border-l border-zinc-200 dark:border-zinc-700 font-semibold ' : '') + (cell === 0 ? 'text-zinc-300 dark:text-zinc-600' : '')"
                                            >
                                                {{ cell }}
                                            </td>
                                        }
                                    </tr>
                                }
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div class="border-t border-zinc-200 bg-zinc-50 px-5 py-3 text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-400">
                {{ currentTabHint() }}
            </div>
        </div>
    </section>
</div>
    `,
})
export class DashboardComponent implements OnInit, OnDestroy {
    private readonly http = inject(HttpClient);
    private readonly theme = inject(ThemeService);
    private readonly platformId = inject(PLATFORM_ID);

    @ViewChild('ticketsCanvas') ticketsCanvas?: ElementRef<HTMLCanvasElement>;
    @ViewChild('partitionCanvas') partitionCanvas?: ElementRef<HTMLCanvasElement>;
    @ViewChild('donutCanvas') donutCanvas?: ElementRef<HTMLCanvasElement>;
    @ViewChild('activityCanvas') activityCanvas?: ElementRef<HTMLCanvasElement>;

    readonly tabList: Array<{ key: DashboardTab; label: string; hint: string }> = [
        { key: 'tickets', label: 'Tickets', hint: 'Évolution des tickets sur la période.' },
        { key: 'partition', label: 'Partition', hint: 'Répartition des tickets.' },
        { key: 'repartition', label: 'Répartition', hint: 'Part de chaque catégorie.' },
        { key: 'activite', label: 'Activité', hint: 'Activité des utilisateurs.' },
        { key: 'utilisateurs', label: 'Utilisateurs', hint: 'Détail de l’activité par utilisateur.' },
    ];

    readonly monthOptions = MONTH_OPTIONS;
    readonly yearOptions = buildYearOptions();
    readonly metrics = ACTIVITY_METRICS;

    readonly tab = signal<DashboardTab>('tickets');
    readonly projects = signal<ProjectSummary[]>([]);
    readonly loadingProjects = signal(false);
    readonly ticketsTotal = signal(0);
    readonly partitionTotal = signal(0);
    readonly donutTotal = signal(0);
    readonly tableAgents = signal<string[]>([]);
    readonly tableRows = signal<ActivityRow[]>([]);

    ticketsRange = '14';
    ticketsStatus = 'all';
    partitionProject = 'all';
    donutMonth: string;
    donutYear: string;
    activityMonth: string;
    activityYear: string;
    dateStart: string;
    dateEnd: string;

    private charts: Partial<Record<string, Chart>> = {};

    constructor() {
        const now = new Date();
        const curMonth = String(now.getMonth() + 1);
        const curYear = String(now.getFullYear());
        const end = now.toISOString().slice(0, 10);
        const startDate = new Date(now.getTime() - 13 * 86400_000).toISOString().slice(0, 10);
        this.donutMonth = curMonth;
        this.donutYear = curYear;
        this.activityMonth = curMonth;
        this.activityYear = curYear;
        this.dateStart = startDate;
        this.dateEnd = end;
    }

    ngOnInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;
        this.loadProjects();
        setTimeout(() => this.loadTicketsChart(), 0);
    }

    ngOnDestroy(): void {
        Object.values(this.charts).forEach((c) => c?.destroy());
        this.charts = {};
    }

    currentTabHint(): string {
        return this.tabList.find((t) => t.key === this.tab())?.hint || '';
    }

    selectTab(key: DashboardTab): void {
        this.tab.set(key);
        setTimeout(() => {
            if (key === 'tickets') this.loadTicketsChart();
            if (key === 'partition') this.loadPartitionChart();
            if (key === 'repartition') this.loadDonutChart();
            if (key === 'activite') this.loadActivityChart();
            if (key === 'utilisateurs') this.loadActivityTable();
        }, 0);
    }

    private chartColors() {
        const dark = this.theme.isDark();
        return {
            text: dark ? '#a1a1aa' : '#52525b',
            grid: dark ? 'rgba(161,161,170,0.15)' : 'rgba(82,82,91,0.10)',
        };
    }

    async loadProjects(): Promise<void> {
        this.loadingProjects.set(true);
        try {
            const data = await firstValueFrom(
                this.http.get<{ projects: ProjectSummary[] }>('/api/dashboard/projects'),
            );
            this.projects.set(data.projects || []);
        } finally {
            this.loadingProjects.set(false);
        }
    }

    async loadTicketsChart(): Promise<void> {
        const canvas = this.ticketsCanvas?.nativeElement;
        if (!canvas) return;
        const data = await firstValueFrom(
            this.http.post<{ labels: string[]; values: number[]; total: number }>('/api/dashboard/tickets-summary', {
                range: Number(this.ticketsRange),
                status: this.ticketsStatus,
            }),
        );
        this.ticketsTotal.set(data.total || 0);
        const c = this.chartColors();
        this.charts['tickets']?.destroy();
        this.charts['tickets'] = new Chart(canvas, {
            type: 'line',
            data: {
                labels: data.labels || [],
                datasets: [
                    {
                        label: 'Tickets',
                        data: data.values || [],
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59,130,246,0.12)',
                        borderWidth: 1.5,
                        fill: true,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { color: c.text } } },
                scales: {
                    x: { ticks: { color: c.text }, grid: { display: false } },
                    y: { beginAtZero: true, ticks: { color: c.text, precision: 0 }, grid: { color: c.grid } },
                },
            },
        });
    }

    async loadPartitionChart(): Promise<void> {
        const canvas = this.partitionCanvas?.nativeElement;
        if (!canvas) return;
        const data = await firstValueFrom(
            this.http.post<{
                chart?: { labels: string[]; series: Array<{ name: string; color: string; data: number[] }> };
                total: number;
            }>('/api/dashboard/partition-summary', { project_id: this.partitionProject }),
        );
        this.partitionTotal.set(data.total || 0);
        const c = this.chartColors();
        this.charts['partition']?.destroy();
        this.charts['partition'] = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: data.chart?.labels || [],
                datasets: (data.chart?.series || []).map((s) => ({
                    label: s.name,
                    data: s.data,
                    backgroundColor: s.color,
                })),
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { color: c.text } } },
                scales: {
                    x: { stacked: true, ticks: { color: c.text }, grid: { display: false } },
                    y: { stacked: true, beginAtZero: true, ticks: { color: c.text, precision: 0 }, grid: { color: c.grid } },
                },
            },
        });
    }

    async loadDonutChart(): Promise<void> {
        const canvas = this.donutCanvas?.nativeElement;
        if (!canvas) return;
        const data = await firstValueFrom(
            this.http.post<{
                chart?: { labels: string[]; values: number[]; colors: string[] };
                total: number;
            }>('/api/dashboard/donut-summary', { month: this.donutMonth, year: this.donutYear }),
        );
        this.donutTotal.set(data.total || 0);
        const c = this.chartColors();
        this.charts['donut']?.destroy();
        this.charts['donut'] = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels: data.chart?.labels || [],
                datasets: [
                    {
                        data: data.chart?.values || [],
                        backgroundColor: data.chart?.colors || [],
                        borderWidth: 0,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'right', labels: { color: c.text } } },
            },
        });
    }

    async loadActivityChart(): Promise<void> {
        const canvas = this.activityCanvas?.nativeElement;
        if (!canvas) return;
        const data = await firstValueFrom(
            this.http.post<{
                chart?: { labels: string[]; series: Array<{ name: string; color: string; data: number[] }> };
            }>('/api/dashboard/user-activity-chart', { month: this.activityMonth, year: this.activityYear }),
        );
        const c = this.chartColors();
        this.charts['activity']?.destroy();
        this.charts['activity'] = new Chart(canvas, {
            type: 'line',
            data: {
                labels: data.chart?.labels || [],
                datasets: (data.chart?.series || []).map((s) => ({
                    label: s.name,
                    data: s.data,
                    borderColor: s.color,
                    backgroundColor: s.color,
                    borderWidth: 2,
                    tension: 0.25,
                })),
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { color: c.text } } },
                scales: {
                    x: { ticks: { color: c.text }, grid: { display: false } },
                    y: { beginAtZero: true, ticks: { color: c.text, precision: 0 }, grid: { color: c.grid } },
                },
            },
        });
    }

    async loadActivityTable(): Promise<void> {
        const data = await firstValueFrom(
            this.http.post<{ agents: string[]; rows: ActivityRow[] }>('/api/dashboard/user-activity-table', {
                dateStart: this.dateStart,
                dateEnd: this.dateEnd,
            }),
        );
        this.tableAgents.set(data.agents || []);
        this.tableRows.set(data.rows || []);
    }
}
