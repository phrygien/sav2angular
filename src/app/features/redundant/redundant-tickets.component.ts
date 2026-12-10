import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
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
    imports: [
        FormsModule,
        MatCardModule,
        MatFormFieldModule,
        MatSelectModule,
        MatButtonModule,
        MatIconModule,
        MatTableModule,
        MatTooltipModule,
    ],
    styles: [`
        .redundant-wrap {
            max-width: 90rem;
            margin: 0 auto;
        }
        .toolbar {
            margin-top: 1.25rem;
            margin-bottom: 1.25rem;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.75rem;
        }
        .toolbar-right {
            margin-left: auto;
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
        .subjects-count {
            margin-bottom: 0.35rem;
            font-size: 0.75rem;
            color: var(--mat-sys-on-surface-variant);
        }
        .subjects-list {
            margin: 0;
            padding: 0;
            list-style: none;
            border: 1px solid var(--mat-sys-outline-variant);
            border-radius: var(--mat-sys-corner-small);
            overflow: hidden;
        }
        .subjects-list li {
            padding: 0.45rem 0.75rem;
            font-size: 0.78rem;
            border-bottom: 1px solid var(--mat-sys-outline-variant);
        }
        .subjects-list li:last-child {
            border-bottom: none;
        }
        .empty-cell {
            padding: 2rem;
            text-align: center;
            color: var(--mat-sys-on-surface-variant);
        }
    `],
    template: `
<div class="redundant-wrap">
    <div>
        <h1 class="page-title">Tickets redondants</h1>
        <p class="page-subtitle">
            Expéditeurs ayant généré plusieurs tickets similaires.
            @if (loaded()) {
                <span>({{ total() }} groupes)</span>
            }
        </p>
    </div>

    <div class="toolbar">
        <mat-form-field appearance="outline" class="mat-form-compact" style="width:11.5rem;">
            <mat-label>Statut</mat-label>
            <mat-select [(ngModel)]="status" (ngModelChange)="page = 1; load()">
                <mat-option value="all">Tous les statuts</mat-option>
            </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="mat-form-compact" style="width:10.5rem;">
            <mat-label>Période</mat-label>
            <mat-select [(ngModel)]="dateRange" (ngModelChange)="page = 1; load()">
                <mat-option value="1">Période : 1</mat-option>
            </mat-select>
        </mat-form-field>

        <div class="toolbar-right">
            <button mat-icon-button type="button" (click)="load()" matTooltip="Actualiser" aria-label="Actualiser">
                <mat-icon [class.is-spinning]="loading()">refresh</mat-icon>
            </button>
            <mat-form-field appearance="outline" class="mat-form-compact" style="width:7.5rem;">
                <mat-label>Par page</mat-label>
                <mat-select [(ngModel)]="perPage" (ngModelChange)="page = 1; load()">
                    <mat-option value="10">10</mat-option>
                    <mat-option value="25">25</mat-option>
                    <mat-option value="50">50</mat-option>
                    <mat-option value="100">100</mat-option>
                </mat-select>
            </mat-form-field>
        </div>
    </div>

    <mat-card appearance="outlined" class="mat-table-shell">
        @if (!loaded()) {
            <div class="empty-cell">Chargement…</div>
        } @else if (rows().length === 0) {
            <div class="empty-cell">Aucun ticket redondant.</div>
        } @else {
            <table mat-table [dataSource]="rows()">
                <ng-container matColumnDef="expand">
                    <th mat-header-cell *matHeaderCellDef style="width:3rem;"></th>
                    <td mat-cell *matCellDef="let group" style="vertical-align:top; padding-top:0.4rem;">
                        <button mat-icon-button type="button" (click)="toggleRow(keyFor(group))" aria-label="Développer">
                            <mat-icon>{{ isCollapsed(keyFor(group)) ? 'chevron_right' : 'expand_more' }}</mat-icon>
                        </button>
                    </td>
                </ng-container>

                <ng-container matColumnDef="mail">
                    <th mat-header-cell *matHeaderCellDef>Expéditeur</th>
                    <td mat-cell *matCellDef="let group" style="white-space:nowrap; vertical-align:top; padding-top:0.85rem; font-weight:700;">
                        {{ group.mail }}
                    </td>
                </ng-container>

                <ng-container matColumnDef="order">
                    <th mat-header-cell *matHeaderCellDef>N° commande</th>
                    <td mat-cell *matCellDef="let group" style="vertical-align:top; padding-top:0.75rem;">
                        <span class="mat-tag" [class]="group.order === 'inconnu' ? 'mat-tag-neutral' : 'mat-tag-green'">
                            {{ group.order }}
                        </span>
                    </td>
                </ng-container>

                <ng-container matColumnDef="count">
                    <th mat-header-cell *matHeaderCellDef style="text-align:right;">Tickets</th>
                    <td mat-cell *matCellDef="let group" style="text-align:right; vertical-align:top; padding-top:0.75rem;">
                        <span class="mat-tag mat-tag-red tabular-nums">{{ group.count }}</span>
                    </td>
                </ng-container>

                <ng-container matColumnDef="subjects">
                    <th mat-header-cell *matHeaderCellDef>Sujets</th>
                    <td mat-cell *matCellDef="let group" style="max-width:36rem; vertical-align:top; padding:0.75rem 1rem;">
                        @if (isCollapsed(keyFor(group))) {
                            <div class="truncate" style="font-size:0.8rem;">{{ group.subjects[0] || '' }}</div>
                        } @else {
                            <div>
                                <div class="subjects-count">{{ group.subjects.length }} sujet(s) distinct(s)</div>
                                <ul class="subjects-list">
                                    @for (s of group.subjects; track $index) {
                                        <li>{{ s }}</li>
                                    }
                                </ul>
                            </div>
                        }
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
export class RedundantTicketsComponent implements OnInit {
    private readonly http = inject(HttpClient);
    private readonly platformId = inject(PLATFORM_ID);

    readonly displayedColumns = ['expand', 'mail', 'order', 'count', 'subjects'];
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
