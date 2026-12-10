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
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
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
    imports: [
        FormsModule,
        MatCardModule,
        MatTabsModule,
        MatButtonModule,
        MatIconModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        MatDividerModule,
        MatTooltipModule,
    ],
    styles: [`
        .dash-wrap {
            max-width: 90rem;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
            gap: 1.75rem;
            padding: 0.5rem 0 2.5rem;
        }

        .dash-section {
            display: flex;
            flex-direction: column;
            gap: 1rem;
        }

        .section-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
        }

        .section-heading {
            font-size: 1rem;
            font-weight: 700;
            color: var(--mat-sys-on-surface);
        }

        .section-hint {
            font-size: 0.8rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .projects-grid {
            display: grid;
            gap: 1rem;
        }

        .project-card {
            padding: 1.25rem;
            background-color: var(--mat-sys-surface);
        }

        .project-card-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem;
        }

        .project-name {
            font-size: 1rem;
            font-weight: 700;
            color: var(--mat-sys-on-surface);
        }

        .project-kpis {
            margin-top: 1rem;
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 0.6rem;
            text-align: center;
        }

        .kpi-tile {
            padding: 0.6rem 0.4rem;
            border-radius: var(--mat-sys-corner-small);
        }
        .kpi-amber { background-color: var(--accent-amber-bg); }
        .kpi-blue { background-color: var(--mat-sys-primary-container); }
        .kpi-green { background-color: var(--accent-green-bg); }

        .kpi-val {
            font-size: 1.1rem;
            font-weight: 700;
        }
        .kpi-lbl {
            font-size: 0.72rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .analytics-card {
            background-color: var(--mat-sys-surface);
            overflow: hidden;
        }

        .analytics-body {
            min-height: 24rem;
            padding: 1.5rem;
        }

        .chart-toolbar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            margin-bottom: 1rem;
        }

        .chart-toolbar-end {
            justify-content: flex-end;
        }

        .chart-controls {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.6rem;
        }

        .chart-total {
            font-size: 0.875rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .chart-box {
            position: relative;
            height: 18rem;
        }

        .legend-list {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.75rem;
            font-size: 0.76rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .analytics-footer {
            background-color: var(--mat-sys-surface-container-low);
            padding: 0.75rem 1.25rem;
            font-size: 0.85rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .activity-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.78rem;
        }
        .activity-table th,
        .activity-table td {
            padding: 0.55rem 0.65rem;
            border-bottom: 1px solid var(--mat-sys-outline-variant);
            text-align: center;
        }
        .activity-table th:first-child,
        .activity-table td:first-child {
            text-align: left;
            white-space: nowrap;
        }
        .activity-table thead th {
            background-color: var(--mat-sys-surface-container-low);
            color: var(--mat-sys-on-surface-variant);
            font-weight: 700;
        }
        .activity-th-group {
            border-left: 1px solid var(--mat-sys-outline-variant);
        }
        .activity-td-group {
            border-left: 1px solid var(--mat-sys-outline-variant);
            font-weight: 700;
        }
        .activity-zero {
            color: var(--mat-sys-outline);
        }

        @media (min-width: 640px) {
            .projects-grid { grid-template-columns: repeat(2, 1fr); }
        }

        @media (min-width: 1024px) {
            .dash-wrap { padding: 0.5rem 1rem 2.5rem; }
            .projects-grid { grid-template-columns: repeat(3, 1fr); }
        }
    `],
    template: `
<div class="dash-wrap">
    <div>
        <h1 class="page-title">Dashboard</h1>
        <p class="page-subtitle">Vue d’ensemble de l’activité des tickets.</p>
    </div>

    <!-- Projets -->
    <section class="dash-section">
        <div class="section-head">
            <div>
                <h2 class="section-heading">Projets</h2>
                <p class="section-hint">Volume des tickets par boutique.</p>
            </div>
            <button mat-icon-button type="button" (click)="loadProjects()" matTooltip="Actualiser" aria-label="Actualiser les projets">
                <mat-icon [class.is-spinning]="loadingProjects()">refresh</mat-icon>
            </button>
        </div>

        <div class="projects-grid">
            @if (loadingProjects() && projects().length === 0) {
                @for (idx of [1, 2, 3]; track idx) {
                    <div class="skeleton-block" style="height: 8.5rem;"></div>
                }
            }
            @for (proj of projects(); track proj.id) {
                <mat-card appearance="outlined" class="project-card">
                    <div class="project-card-head">
                        <h3 class="project-name">{{ proj.name }}</h3>
                        <span class="mat-tag mat-tag-neutral tabular-nums">{{ proj.total }}</span>
                    </div>
                    <div class="project-kpis tabular-nums">
                        <div class="kpi-tile kpi-amber">
                            <div class="kpi-val text-status-amber">{{ proj.en_attente }}</div>
                            <div class="kpi-lbl">En attente</div>
                        </div>
                        <div class="kpi-tile kpi-blue">
                            <div class="kpi-val text-status-blue">{{ proj.en_cours }}</div>
                            <div class="kpi-lbl">En cours</div>
                        </div>
                        <div class="kpi-tile kpi-green">
                            <div class="kpi-val text-status-green">{{ proj.cloture }}</div>
                            <div class="kpi-lbl">Clôturé</div>
                        </div>
                    </div>
                </mat-card>
            }
        </div>
    </section>

    <mat-divider />

    <!-- Analyses -->
    <section class="dash-section">
        <div>
            <h2 class="section-heading">Analyses</h2>
            <p class="page-subtitle">Graphiques et détails de l’activité des tickets.</p>
        </div>

        <mat-card appearance="outlined" class="analytics-card">
            <mat-tab-group
                [selectedIndex]="selectedTabIndex()"
                (selectedIndexChange)="selectTabByIndex($event)"
                preserveContent
            >
                <!-- TAB 1: TICKETS -->
                <mat-tab label="Tickets">
                    <div class="analytics-body">
                        <div class="chart-toolbar">
                            <div class="chart-total">
                                Total sur la période : <strong class="tabular-nums">{{ ticketsTotal() }}</strong>
                            </div>
                            <div class="chart-controls">
                                <mat-form-field appearance="outline" class="mat-form-compact" style="width:11rem;">
                                    <mat-label>Période</mat-label>
                                    <mat-select [(ngModel)]="ticketsRange" (ngModelChange)="loadTicketsChart()">
                                        <mat-option value="7">7 derniers jours</mat-option>
                                        <mat-option value="14">14 derniers jours</mat-option>
                                        <mat-option value="30">30 derniers jours</mat-option>
                                    </mat-select>
                                </mat-form-field>
                                <mat-form-field appearance="outline" class="mat-form-compact" style="width:11rem;">
                                    <mat-label>Statut</mat-label>
                                    <mat-select [(ngModel)]="ticketsStatus" (ngModelChange)="loadTicketsChart()">
                                        <mat-option value="all">Tous les statuts</mat-option>
                                        <mat-option value="en attente">En attente</mat-option>
                                        <mat-option value="en cours">En cours</mat-option>
                                        <mat-option value="cloture">Clôturé</mat-option>
                                    </mat-select>
                                </mat-form-field>
                            </div>
                        </div>
                        <div class="chart-box"><canvas #ticketsCanvas></canvas></div>
                    </div>
                </mat-tab>

                <!-- TAB 2: PARTITION -->
                <mat-tab label="Partition">
                    <div class="analytics-body">
                        <div class="chart-toolbar">
                            <div class="chart-total">
                                Total réparti : <strong class="tabular-nums">{{ partitionTotal() }}</strong>
                            </div>
                            <mat-form-field appearance="outline" class="mat-form-compact" style="width:12rem;">
                                <mat-label>Projet</mat-label>
                                <mat-select [(ngModel)]="partitionProject" (ngModelChange)="loadPartitionChart()">
                                    <mat-option value="all">Tous les projets</mat-option>
                                    @for (p of projects(); track p.id) {
                                        <mat-option [value]="p.id.toString()">{{ p.name }}</mat-option>
                                    }
                                </mat-select>
                            </mat-form-field>
                        </div>
                        <div class="chart-box"><canvas #partitionCanvas></canvas></div>
                    </div>
                </mat-tab>

                <!-- TAB 3: REPARTITION DONUT -->
                <mat-tab label="Répartition">
                    <div class="analytics-body">
                        <div class="chart-toolbar">
                            <div class="chart-total">
                                Total catégories : <strong class="tabular-nums">{{ donutTotal() }}</strong>
                            </div>
                            <div class="chart-controls">
                                <mat-form-field appearance="outline" class="mat-form-compact" style="width:9.5rem;">
                                    <mat-label>Mois</mat-label>
                                    <mat-select [(ngModel)]="donutMonth" (ngModelChange)="loadDonutChart()">
                                        @for (m of monthOptions; track m.value) {
                                            <mat-option [value]="m.value">{{ m.label }}</mat-option>
                                        }
                                    </mat-select>
                                </mat-form-field>
                                <mat-form-field appearance="outline" class="mat-form-compact" style="width:7.5rem;">
                                    <mat-label>Année</mat-label>
                                    <mat-select [(ngModel)]="donutYear" (ngModelChange)="loadDonutChart()">
                                        @for (y of yearOptions; track y.value) {
                                            <mat-option [value]="y.value">{{ y.label }}</mat-option>
                                        }
                                    </mat-select>
                                </mat-form-field>
                            </div>
                        </div>
                        <div class="chart-box"><canvas #donutCanvas></canvas></div>
                    </div>
                </mat-tab>

                <!-- TAB 4: ACTIVITE -->
                <mat-tab label="Activité">
                    <div class="analytics-body">
                        <div class="chart-toolbar chart-toolbar-end">
                            <div class="chart-controls">
                                <mat-form-field appearance="outline" class="mat-form-compact" style="width:9.5rem;">
                                    <mat-label>Mois</mat-label>
                                    <mat-select [(ngModel)]="activityMonth" (ngModelChange)="loadActivityChart()">
                                        @for (m of monthOptions; track m.value) {
                                            <mat-option [value]="m.value">{{ m.label }}</mat-option>
                                        }
                                    </mat-select>
                                </mat-form-field>
                                <mat-form-field appearance="outline" class="mat-form-compact" style="width:7.5rem;">
                                    <mat-label>Année</mat-label>
                                    <mat-select [(ngModel)]="activityYear" (ngModelChange)="loadActivityChart()">
                                        @for (y of yearOptions; track y.value) {
                                            <mat-option [value]="y.value">{{ y.label }}</mat-option>
                                        }
                                    </mat-select>
                                </mat-form-field>
                            </div>
                        </div>
                        <div class="chart-box"><canvas #activityCanvas></canvas></div>
                    </div>
                </mat-tab>

                <!-- TAB 5: UTILISATEURS TABLE -->
                <mat-tab label="Utilisateurs">
                    <div class="analytics-body">
                        <div class="chart-toolbar">
                            <div class="legend-list">
                                @for (m of metrics; track m.key) {
                                    @if (m.hint) {
                                        <span>
                                            <strong [class]="metricColorClass(m.key)">{{ m.label }}</strong>: {{ m.hint }}
                                        </span>
                                    }
                                }
                            </div>
                            <div class="chart-controls">
                                <mat-form-field appearance="outline" class="mat-form-compact" style="width:10.5rem;">
                                    <mat-label>Début</mat-label>
                                    <input matInput type="date" [(ngModel)]="dateStart" (ngModelChange)="loadActivityTable()" />
                                </mat-form-field>
                                <mat-form-field appearance="outline" class="mat-form-compact" style="width:10.5rem;">
                                    <mat-label>Fin</mat-label>
                                    <input matInput type="date" [(ngModel)]="dateEnd" (ngModelChange)="loadActivityTable()" />
                                </mat-form-field>
                            </div>
                        </div>

                        <mat-card appearance="outlined" class="mat-table-shell">
                            <table class="activity-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        @for (agent of tableAgents(); track agent) {
                                            <th [attr.colspan]="metrics.length" class="activity-th-group">{{ agent }}</th>
                                        }
                                    </tr>
                                    <tr>
                                        <th></th>
                                        @for (agent of tableAgents(); track agent) {
                                            @for (m of metrics; track m.key; let mi = $index) {
                                                <th [class]="(mi === 0 ? 'activity-th-group ' : '') + metricColorClass(m.key)">
                                                    {{ m.label }}
                                                </th>
                                            }
                                        }
                                    </tr>
                                </thead>
                                <tbody>
                                    @for (row of tableRows(); track row.date) {
                                        <tr>
                                            <td style="font-weight:600;">{{ row.day }} {{ row.month }}</td>
                                            @for (cell of row.cells; track $index) {
                                                <td
                                                    class="tabular-nums"
                                                    [class.activity-td-group]="$index % metrics.length === 0"
                                                    [class.activity-zero]="cell === 0"
                                                >
                                                    {{ cell }}
                                                </td>
                                            }
                                        </tr>
                                    }
                                </tbody>
                            </table>
                        </mat-card>
                    </div>
                </mat-tab>
            </mat-tab-group>

            <mat-divider />
            <div class="analytics-footer">{{ currentTabHint() }}</div>
        </mat-card>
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
    readonly selectedTabIndex = signal(0);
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
        setTimeout(() => this.loadTicketsChart(), 50);
    }

    ngOnDestroy(): void {
        Object.values(this.charts).forEach((c) => c?.destroy());
        this.charts = {};
    }

    metricColorClass(key: string): string {
        switch (key) {
            case 'answer_mail': return 'text-metric-mail';
            case 'mark_as_read': return 'text-metric-read';
            case 'pending_ticket': return 'text-metric-pending';
            case 'in_progress_ticket': return 'text-metric-progress';
            case 'closed_ticket': return 'text-metric-closed';
            default: return 'text-metric-total';
        }
    }

    currentTabHint(): string {
        return this.tabList.find((t) => t.key === this.tab())?.hint || '';
    }

    selectTabByIndex(idx: number): void {
        const item = this.tabList[idx];
        if (!item) return;
        this.selectedTabIndex.set(idx);
        this.selectTab(item.key);
    }

    selectTab(key: DashboardTab): void {
        this.tab.set(key);
        setTimeout(() => {
            if (key === 'tickets') this.loadTicketsChart();
            if (key === 'partition') this.loadPartitionChart();
            if (key === 'repartition') this.loadDonutChart();
            if (key === 'activite') this.loadActivityChart();
            if (key === 'utilisateurs') this.loadActivityTable();
        }, 60);
    }

    private chartColors() {
        const dark = this.theme.isDark();
        return {
            text: dark ? '#9aa2b1' : '#4a5260',
            grid: dark ? 'rgba(154,162,177,0.14)' : 'rgba(74,82,96,0.1)',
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
