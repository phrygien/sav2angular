import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, OnDestroy, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatRippleModule } from '@angular/material/core';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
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
    imports: [
        FormsModule,
        MatCardModule,
        MatButtonModule,
        MatIconModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatButtonToggleModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        MatDividerModule,
        MatTooltipModule,
        MatRippleModule,
    ],
    styles: [`
        .kanban-wrap {
            max-width: 112rem;
            margin: 0 auto;
        }

        .top-controls-grid {
            display: grid;
            gap: 0.75rem;
            margin-bottom: 0.75rem;
        }

        .mat-section-card {
            background-color: var(--mat-sys-surface-container-low);
            border-radius: var(--mat-sys-corner-medium);
            overflow: hidden;
        }

        .section-card-head {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.65rem;
            padding: 0.5rem 0.9rem;
        }

        .panel-label {
            font-size: 0.75rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: var(--mat-sys-primary);
        }

        .dist-summary-row {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.75rem;
            font-size: 0.78rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .dist-stat-strong {
            font-weight: 700;
            color: var(--mat-sys-on-surface);
        }

        .dist-stat-item {
            display: inline-flex;
            align-items: center;
            gap: 0.3rem;
        }

        .dist-actions {
            margin-left: auto;
            display: flex;
            align-items: center;
            gap: 0.25rem;
        }

        .dist-grid-body {
            padding: 0.65rem;
            background-color: var(--mat-sys-surface);
        }

        .dist-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(15.5rem, 1fr));
            gap: 0.5rem;
        }

        .dist-agent-btn {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            width: 100%;
            padding: 0.45rem 0.6rem;
            border: 1px solid var(--mat-sys-outline-variant);
            border-radius: var(--mat-sys-corner-small);
            background-color: var(--mat-sys-surface-container-lowest);
            color: var(--mat-sys-on-surface);
            text-align: left;
            cursor: pointer;
            transition: background-color 140ms ease, border-color 140ms ease;
        }
        .dist-agent-btn:hover {
            background-color: var(--mat-sys-surface-container);
            border-color: var(--mat-sys-outline);
        }
        .dist-agent-btn.is-selected {
            border-color: var(--mat-sys-primary);
            background-color: var(--mat-sys-primary-container);
            color: var(--mat-sys-on-primary-container);
        }

        .dist-unassigned-card {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.45rem 0.6rem;
            border: 1px dashed var(--mat-sys-outline);
            border-radius: var(--mat-sys-corner-small);
            background-color: var(--mat-sys-surface-container-low);
        }

        .agent-avatar {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 1.65rem;
            height: 1.65rem;
            border-radius: 50%;
            background-color: var(--mat-sys-secondary-container);
            color: var(--mat-sys-on-secondary-container);
            font-size: 0.7rem;
            font-weight: 700;
            flex-shrink: 0;
        }

        .dist-agent-name {
            flex: 1;
            min-width: 0;
            font-size: 0.8rem;
            font-weight: 600;
        }

        .dist-unassigned-label {
            flex: 1;
            min-width: 0;
            font-size: 0.8rem;
            font-style: italic;
            color: var(--mat-sys-on-surface-variant);
        }

        .dist-mini-counts {
            display: flex;
            align-items: center;
            gap: 0.45rem;
            font-size: 0.75rem;
            flex-shrink: 0;
        }

        .dist-mini-num {
            display: inline-flex;
            align-items: center;
            gap: 0.2rem;
        }

        .dist-agent-total {
            padding-left: 0.5rem;
            border-left: 1px solid var(--mat-sys-outline-variant);
            font-size: 0.875rem;
            font-weight: 700;
            flex-shrink: 0;
        }

        .mine-card {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            align-self: flex-start;
            padding: 0.45rem;
            border-radius: var(--mat-sys-corner-medium);
            background-color: var(--mat-sys-surface-container-low);
        }

        .filters-card {
            margin-bottom: 0.75rem;
            background-color: var(--mat-sys-surface-container-low);
        }

        .filters-bar {
            display: flex;
            flex-direction: column;
            gap: 0.65rem;
            padding: 0.7rem 0.9rem;
            background-color: var(--mat-sys-surface);
        }

        .filters-left {
            display: flex;
            flex-wrap: wrap;
            flex: 1;
            min-width: 0;
            gap: 0.65rem;
        }

        .category-field {
            width: 12rem;
            flex-shrink: 0;
        }

        .search-field {
            flex: 1;
            min-width: 13rem;
        }

        .project-toggle-group {
            overflow-x: auto;
            max-width: 100%;
            height: 40px;
        }

        .status-strip {
            display: flex;
            align-items: center;
            height: 1.5rem;
            margin-bottom: 0.45rem;
            font-size: 0.8rem;
        }

        .status-msg {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
        }

        .status-msg mat-icon {
            font-size: 1.05rem;
            width: 1.05rem;
            height: 1.05rem;
        }

        .kanban-scroll {
            overflow-x: auto;
            padding-bottom: 0.5rem;
        }

        .kanban-columns {
            display: flex;
            gap: 1.15rem;
            height: calc(100dvh - 17rem);
            min-height: 24rem;
            width: max-content;
        }

        .kanban-col {
            display: flex;
            flex-direction: column;
            width: 20.5rem;
            height: 100%;
            flex-shrink: 0;
            padding: 0.6rem;
            border-radius: var(--mat-sys-corner-large);
            background-color: var(--mat-sys-surface-container-low);
            border: 1px solid var(--mat-sys-outline-variant);
            transition: border-color 140ms ease, background-color 140ms ease;
        }
        .kanban-col.is-over {
            border-color: var(--mat-sys-primary);
            background-color: var(--mat-sys-primary-container);
        }

        .col-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0.25rem 0.4rem 0.6rem;
        }

        .col-title-wrap {
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }

        .col-title {
            font-size: 0.95rem;
            font-weight: 700;
            color: var(--mat-sys-on-surface);
        }

        .col-count {
            padding: 0.15rem 0.55rem;
            border-radius: var(--mat-sys-corner-small);
            background-color: var(--mat-sys-surface-container-high);
            font-size: 0.75rem;
            font-weight: 700;
            color: var(--mat-sys-on-surface);
        }

        .col-list {
            flex: 1;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 0.6rem;
            padding-right: 2px;
        }

        .skeleton-card {
            padding: 0.85rem;
            background-color: var(--mat-sys-surface);
            border: 1px solid var(--mat-sys-outline-variant);
            border-radius: var(--mat-sys-corner-medium);
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
        }
        .skel-line { height: 0.75rem; background-color: var(--mat-sys-surface-container-high); border-radius: 4px; }
        .skel-w-30 { width: 35%; }
        .skel-w-75 { width: 75%; height: 1rem; }
        .skel-w-50 { width: 50%; }

        .col-empty {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 7rem;
            border: 1px dashed var(--mat-sys-outline);
            border-radius: var(--mat-sys-corner-medium);
            font-size: 0.84rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .ticket-card {
            padding: 0.75rem 0.85rem;
            border-radius: var(--mat-sys-corner-medium);
            background-color: var(--mat-sys-surface);
            cursor: pointer;
            transition: border-color 140ms ease, transform 120ms ease;
        }
        .ticket-card:hover {
            border-color: var(--mat-sys-primary);
        }

        .ticket-meta-top {
            display: flex;
            align-items: center;
            gap: 0.4rem;
            font-size: 0.74rem;
            color: var(--mat-sys-on-surface-variant);
            margin-bottom: 0.45rem;
            padding-bottom: 0.4rem;
            border-bottom: 1px solid var(--mat-sys-outline-variant);
        }

        .ticket-num {
            font-weight: 700;
            color: var(--mat-sys-primary);
        }

        .ticket-label-text {
            margin-left: auto;
            max-width: 8rem;
            font-size: 0.72rem;
            font-weight: 600;
            color: var(--mat-sys-on-surface-variant);
        }

        .ticket-body {
            display: flex;
            align-items: flex-start;
            gap: 0.5rem;
        }

        .ticket-info {
            flex: 1;
            min-width: 0;
        }

        .ticket-subject {
            font-size: 0.875rem;
            font-weight: 600;
            line-height: 1.35;
            color: var(--mat-sys-on-surface);
        }

        .ticket-client {
            margin-top: 0.2rem;
            font-size: 0.78rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .ticket-bottom-meta {
            margin-top: 0.45rem;
            display: flex;
            align-items: center;
            gap: 0.35rem;
            font-size: 0.74rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .ticket-order {
            font-weight: 700;
            color: var(--mat-sys-on-surface);
            flex-shrink: 0;
        }

        .ticket-actions {
            display: flex;
            align-items: center;
            gap: 0.15rem;
            flex-shrink: 0;
        }

        .mini-icon-btn {
            width: 1.85rem !important;
            height: 1.85rem !important;
            padding: 0.25rem !important;
        }

        .mini-icon-btn mat-icon {
            font-size: 1.05rem;
            width: 1.05rem;
            height: 1.05rem;
        }

        .load-more-btn {
            width: 100%;
        }

        @media (min-width: 640px) {
            .filters-bar {
                flex-direction: row;
                align-items: center;
            }
            .category-field {
                width: 15rem;
            }
            .project-toggle-group {
                margin-left: auto;
                flex-shrink: 0;
            }
            .kanban-columns {
                width: 100%;
            }
            .kanban-col {
                width: 0;
                flex: 1;
            }
        }

        @media (min-width: 1024px) {
            .top-controls-grid {
                grid-template-columns: minmax(0, 1fr) auto;
            }
        }
    `],
    template: `
<div class="kanban-wrap">
    <!-- En-tête : Répartition + Mes tickets -->
    <div class="top-controls-grid">
        <mat-card appearance="outlined" class="mat-section-card">
            <div class="section-card-head">
                <span class="panel-label">Répartition</span>
                @if (distReady() && !distError()) {
                    <div class="dist-summary-row tabular-nums">
                        <span>
                            <span class="dist-stat-strong">{{ distGrandTotal() }}</span> au total
                        </span>
                        <span class="dist-stat-item">
                            <span class="dot-indicator dot-sm bg-amber-500"></span>
                            <span class="dist-stat-strong text-status-amber">{{ distTotals().en_attente }}</span>
                            <span>En attente</span>
                        </span>
                        <span class="dist-stat-item">
                            <span class="dot-indicator dot-sm bg-blue-500"></span>
                            <span class="dist-stat-strong text-status-blue">{{ distTotals().en_cours }}</span>
                            <span>En cours</span>
                        </span>
                        <span class="dist-stat-item">
                            <span class="dot-indicator dot-sm bg-green-500"></span>
                            <span class="dist-stat-strong text-status-green">{{ distTotals().cloture }}</span>
                            <span>Clôturé</span>
                        </span>
                    </div>
                }
                <div class="dist-actions">
                    @if (userFilterId() !== null) {
                        <button mat-button type="button" (click)="filterByUser(null)">
                            <mat-icon>close</mat-icon>
                            <span>Retirer le filtre</span>
                        </button>
                    }
                    <button mat-icon-button type="button" (click)="loadDistribution()" matTooltip="Actualiser" aria-label="Actualiser la répartition">
                        <mat-icon [class.is-spinning]="distLoading()">refresh</mat-icon>
                    </button>
                    <button mat-icon-button type="button" (click)="distOpen.set(!distOpen())" matTooltip="Replier / Déplier" aria-label="Replier ou déplier la répartition">
                        <mat-icon>{{ distOpen() ? 'expand_less' : 'expand_more' }}</mat-icon>
                    </button>
                </div>
            </div>

            @if (distOpen()) {
                <mat-divider />
                <div class="dist-grid-body">
                    <div class="dist-grid">
                        @for (row of distRows(); track row.user_id) {
                            <button
                                type="button"
                                matRipple
                                (click)="filterByUser(userFilterId() === row.user_id ? null : row.user_id)"
                                class="dist-agent-btn"
                                [class.is-selected]="userFilterId() === row.user_id"
                            >
                                <span class="agent-avatar">{{ initials(row.name) }}</span>
                                <span class="dist-agent-name truncate">{{ row.name }}</span>
                                <span class="dist-mini-counts tabular-nums">
                                    <span class="dist-mini-num text-status-amber"><span class="dot-indicator dot-sm bg-amber-500"></span>{{ row.en_attente }}</span>
                                    <span class="dist-mini-num text-status-blue"><span class="dot-indicator dot-sm bg-blue-500"></span>{{ row.en_cours }}</span>
                                    <span class="dist-mini-num text-status-green"><span class="dot-indicator dot-sm bg-green-500"></span>{{ row.cloture }}</span>
                                </span>
                                <span class="dist-agent-total tabular-nums">{{ row.total }}</span>
                            </button>
                        }
                        <div class="dist-unassigned-card">
                            <span class="agent-avatar">
                                <mat-icon style="font-size:1rem; width:1rem; height:1rem;">person_off</mat-icon>
                            </span>
                            <span class="dist-unassigned-label truncate">Non assignés</span>
                            <span class="dist-mini-counts tabular-nums">
                                <span class="dist-mini-num text-status-amber"><span class="dot-indicator dot-sm bg-amber-500"></span>{{ distUnassigned().en_attente }}</span>
                                <span class="dist-mini-num text-status-blue"><span class="dot-indicator dot-sm bg-blue-500"></span>{{ distUnassigned().en_cours }}</span>
                                <span class="dist-mini-num text-status-green"><span class="dot-indicator dot-sm bg-green-500"></span>{{ distUnassigned().cloture }}</span>
                            </span>
                            <span class="dist-agent-total tabular-nums">{{ distUnassigned().total ?? 0 }}</span>
                        </div>
                    </div>
                </div>
            }
        </mat-card>

        <mat-card appearance="outlined" class="mine-card">
            @if (mine()) {
                <button mat-flat-button type="button" (click)="toggleMine()" [disabled]="!ready()">
                    <mat-icon>person</mat-icon>
                    <span>Mes tickets</span>
                </button>
            } @else {
                <button mat-stroked-button type="button" (click)="toggleMine()" [disabled]="!ready()">
                    <mat-icon>person</mat-icon>
                    <span>Mes tickets</span>
                </button>
            }
        </mat-card>
    </div>

    <!-- Panneau Filtres -->
    <mat-card appearance="outlined" class="filters-card">
        <div class="section-card-head">
            <span class="panel-label">Filtres</span>
        </div>
        <mat-divider />
        <div class="filters-bar">
            <div class="filters-left">
                <mat-form-field appearance="outline" class="mat-form-compact category-field">
                    <mat-label>Catégorie</mat-label>
                    <mat-select
                        [(ngModel)]="labelId"
                        (ngModelChange)="loadAll()"
                        [disabled]="lockedLabel() !== null"
                    >
                        <mat-option value="">Toutes catégories</mat-option>
                        @for (lbl of labelOptions; track lbl.id) {
                            <mat-option [value]="lbl.id">{{ lbl.name }}</mat-option>
                        }
                    </mat-select>
                </mat-form-field>

                <mat-form-field appearance="outline" class="mat-form-compact search-field">
                    <mat-label>Rechercher</mat-label>
                    <mat-icon matPrefix>search</mat-icon>
                    <input
                        matInput
                        type="text"
                        [(ngModel)]="search"
                        (ngModelChange)="onSearchInput()"
                        placeholder="Ticket, client, commande..."
                    />
                    @if (search) {
                        <button mat-icon-button matSuffix type="button" (click)="search = ''; loadAll()" aria-label="Effacer la recherche">
                            <mat-icon>close</mat-icon>
                        </button>
                    }
                </mat-form-field>
            </div>

            @if (ready() && (auth.isSuperAdmin() || projects().length > 1)) {
                <mat-button-toggle-group
                    [value]="projectId()"
                    (change)="setProject($event.value)"
                    [hideSingleSelectionIndicator]="true"
                    class="project-toggle-group"
                >
                    @if (auth.isSuperAdmin()) {
                        <mat-button-toggle value="all">Tous</mat-button-toggle>
                    }
                    @for (proj of projects(); track proj.id) {
                        <mat-button-toggle [value]="proj.id.toString()">{{ proj.name }}</mat-button-toggle>
                    }
                </mat-button-toggle-group>
            }
        </div>
    </mat-card>

    <!-- Barre de statut drag & drop / API -->
    <div class="status-strip" aria-live="polite">
        @if (dragging() !== null) {
            <div class="status-msg" style="color: var(--mat-sys-on-surface-variant)">
                <mat-icon>swap_horiz</mat-icon>
                <span>Déposez le ticket dans une colonne pour changer son statut</span>
            </div>
        } @else if (mutating()) {
            <div class="status-msg text-status-blue">
                <mat-spinner diameter="16" />
                <span>Mise à jour en cours…</span>
            </div>
        } @else if (notice()) {
            <div class="status-msg text-status-green">
                <mat-icon>check_circle</mat-icon>
                <span>{{ notice() }}</span>
            </div>
        }
    </div>

    <!-- Colonnes Kanban -->
    <div class="kanban-scroll">
        <div class="kanban-columns">
            @for (colKey of statusKeys; track colKey) {
                <div
                    class="kanban-col"
                    [class.is-over]="over() === colKey"
                    (dragover)="onDragOver($event, colKey)"
                    (dragleave)="onDragLeave($event, colKey)"
                    (drop)="handleDrop($event, colKey)"
                >
                    <div class="col-head">
                        <div class="col-title-wrap">
                            <span class="dot-indicator" [class]="statuses[colKey].dot"></span>
                            <h2 class="col-title">{{ statuses[colKey].title }}</h2>
                        </div>
                        <span class="col-count tabular-nums">{{ columns()[colKey]?.total ?? 0 }}</span>
                    </div>

                    <div class="col-list">
                        @if (!ready() || loadingBoard()) {
                            @for (idx of [1, 2, 3, 4]; track idx) {
                                <div class="skeleton-card">
                                    <div class="skel-line skel-w-30"></div>
                                    <div class="skel-line skel-w-75"></div>
                                    <div class="skel-line skel-w-50"></div>
                                </div>
                            }
                        } @else if (columns()[colKey]?.error) {
                            <div class="mat-alert mat-alert-danger">
                                {{ columns()[colKey]?.error }}
                            </div>
                        } @else if ((columns()[colKey]?.tickets?.length ?? 0) === 0) {
                            <div class="col-empty">Aucun ticket</div>
                        } @else {
                            @for (card of (columns()[colKey]?.tickets ?? []); track card.id) {
                                <mat-card
                                    appearance="outlined"
                                    matRipple
                                    draggable="true"
                                    (dragstart)="dragging.set(card.id); from.set(colKey)"
                                    (dragend)="dragging.set(null); from.set(null); over.set(null)"
                                    (click)="openTicket(card.id)"
                                    class="ticket-card"
                                >
                                    <div class="ticket-meta-top">
                                        <span class="font-mono ticket-num">{{ card.num || ('#' + card.id) }}</span>
                                        @if (card.attention) {
                                            <span class="dot-indicator bg-red-500" matTooltip="Réponse client en attente"></span>
                                        }
                                        @if (card.project) {
                                            <span class="truncate">· {{ card.project }}</span>
                                        }
                                        @if (card.label) {
                                            <span class="ticket-label-text truncate">{{ card.label }}</span>
                                        }
                                    </div>

                                    <div class="ticket-body">
                                        <div class="ticket-info">
                                            <div class="ticket-subject truncate" [title]="card.subject">
                                                {{ card.subject || '(sans objet)' }}
                                            </div>
                                            @if (card.client) {
                                                <div class="ticket-client truncate">{{ card.client }}</div>
                                            }
                                            <div class="ticket-bottom-meta tabular-nums">
                                                @if (card.order) {
                                                    <span class="ticket-order">Cmd {{ card.order }}</span>
                                                }
                                                @if (card.order && card.date) {
                                                    <span>·</span>
                                                }
                                                @if (card.date) {
                                                    <span class="truncate">{{ card.date }}{{ card.time ? ' ' + card.time : '' }}</span>
                                                }
                                            </div>
                                        </div>

                                        <div class="ticket-actions" (click)="$event.stopPropagation()">
                                            @if (card.assignee) {
                                                <span class="agent-avatar" [matTooltip]="'Assigné à ' + card.assignee">
                                                    {{ initials(card.assignee) }}
                                                </span>
                                            }
                                            @if (auth.meId() !== null) {
                                                <button
                                                    mat-icon-button
                                                    type="button"
                                                    (click)="takeTicket(card)"
                                                    [disabled]="card.assignee_id === auth.meId()"
                                                    [matTooltip]="card.assignee_id === auth.meId() ? 'Pris' : 'Prendre'"
                                                    class="mini-icon-btn"
                                                >
                                                    <mat-icon [class]="card.assignee_id === auth.meId() ? 'text-status-green' : ''">
                                                        {{ card.assignee_id === auth.meId() ? 'check_circle' : 'pan_tool' }}
                                                    </mat-icon>
                                                </button>
                                            }
                                            @if (auth.canAssign()) {
                                                <button
                                                    mat-icon-button
                                                    type="button"
                                                    [matMenuTriggerFor]="assignMenu"
                                                    matTooltip="Assigner"
                                                    class="mini-icon-btn"
                                                >
                                                    <mat-icon>person_add</mat-icon>
                                                </button>
                                                <mat-menu #assignMenu="matMenu">
                                                    <div style="padding:0.35rem 1rem; font-size:0.72rem; font-weight:700; text-transform:uppercase; color:var(--mat-sys-on-surface-variant);">
                                                        Assigner à
                                                    </div>
                                                    @for (u of users(); track u.id) {
                                                        <button
                                                            mat-menu-item
                                                            type="button"
                                                            (click)="assignTicket(card, u.id)"
                                                        >
                                                            @if (card.assignee_id === u.id) {
                                                                <mat-icon class="text-status-green">check</mat-icon>
                                                            } @else {
                                                                <mat-icon>person_outline</mat-icon>
                                                            }
                                                            <span>{{ u.name }}</span>
                                                        </button>
                                                    }
                                                </mat-menu>
                                            }
                                        </div>
                                    </div>
                                </mat-card>
                            }

                            @if (columns()[colKey] && columns()[colKey]!.page < columns()[colKey]!.lastPage) {
                                <button
                                    mat-stroked-button
                                    type="button"
                                    (click)="loadMore(colKey)"
                                    class="load-more-btn"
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
