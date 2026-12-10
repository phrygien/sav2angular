import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
    Component,
    ElementRef,
    OnDestroy,
    OnInit,
    PLATFORM_ID,
    ViewChild,
    computed,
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
import { MatListModule } from '@angular/material/list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription, firstValueFrom } from 'rxjs';
import { LABELS, STATUSES, STATUS_KEYS } from '../../core/constants';
import { AuthService } from '../../core/services/auth.service';
import { TicketLockService } from '../../core/services/ticket-lock.service';
import { ToastService } from '../../core/services/toast.service';

interface TicketAttachment {
    name: string;
    size?: string | null;
    url?: string | null;
}

interface TicketMessage {
    message_id?: string | number;
    message?: string;
    plainText?: string;
    meta: {
        name: string;
        to: string;
        subject: string;
        date?: string | null;
        preview?: string;
    };
    presented: {
        body: string;
        signature?: string | null;
        quoted?: string | null;
    };
    attachments?: TicketAttachment[];
}

interface TicketComment {
    id: number | string | null;
    type: string;
    text: string;
    date?: string | null;
    ago?: string | null;
}

interface ChatbotMessage {
    sender: string;
    html: string;
    date?: string | null;
}

interface GroupTicketItem {
    id: number | string;
    num_ticket: string;
    subject_ticket: string;
    status: string;
    created_at?: string | null;
}

type DetailTab = 'description' | 'chatbot' | 'conversation' | 'commentaire';

@Component({
    selector: 'app-ticket-details',
    standalone: true,
    imports: [
        FormsModule,
        RouterLink,
        MatCardModule,
        MatButtonModule,
        MatIconModule,
        MatListModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatDividerModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
    ],
    styles: [`
        .details-wrap {
            max-width: 90rem;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
            gap: 1.25rem;
        }

        .top-bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
        }

        .skel-grid {
            display: grid;
            gap: 1.5rem;
        }
        .skel-title { height: 2.5rem; width: 14rem; }
        .skel-nav { display: flex; flex-direction: column; gap: 0.5rem; }
        .skel-nav-item { height: 2.5rem; }
        .skel-main { height: 24rem; }

        .mobile-tab-bar {
            display: block;
        }

        .workspace-layout {
            display: flex;
            flex-direction: column;
            gap: 1.5rem;
        }

        .side-tabs {
            display: none;
            width: 14.5rem;
            flex-shrink: 0;
        }

        .side-tabs mat-nav-list {
            padding-top: 0;
        }

        .side-tab-item {
            border-radius: var(--mat-sys-corner-medium);
            margin-bottom: 0.25rem;
        }

        .tab-panel-area {
            flex: 1;
            min-width: 0;
        }

        .stack-lg {
            display: flex;
            flex-direction: column;
            gap: 1.25rem;
        }

        .mat-card-block {
            background-color: var(--mat-sys-surface-container-low);
            overflow: hidden;
        }

        .card-head-bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            padding: 0.85rem 1.1rem;
        }

        .card-inner-surface {
            background-color: var(--mat-sys-surface);
        }

        .header-subject {
            font-size: 1.1rem;
            font-weight: 700;
            color: var(--mat-sys-on-surface);
        }

        .header-sub {
            margin-top: 0.2rem;
            font-size: 0.8rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .header-actions {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
        }

        .stepper-box {
            padding: 1rem 1.1rem;
        }

        .stepper-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 0.65rem;
        }

        .step-btn {
            background: none;
            border: none;
            padding: 0;
            font: inherit;
            text-align: left;
            cursor: pointer;
        }

        .step-bar {
            height: 0.42rem;
            width: 100%;
            border-radius: 4px;
            background-color: var(--mat-sys-surface-container-highest);
        }
        .step-bar.reached-amber { background-color: #f59e0b; }
        .step-bar.reached-blue { background-color: var(--mat-sys-primary); }
        .step-bar.reached-green { background-color: #22c55e; }

        .step-label {
            margin-top: 0.45rem;
            font-size: 0.78rem;
            font-weight: 500;
            color: var(--mat-sys-on-surface-variant);
        }
        .step-label.is-current {
            font-weight: 700;
            color: var(--mat-sys-on-surface);
        }

        .info-grid {
            display: grid;
            gap: 1.25rem;
        }

        .section-title {
            font-size: 0.92rem;
            font-weight: 700;
            color: var(--mat-sys-on-surface);
        }

        .section-sub {
            margin-top: 0.15rem;
            font-size: 0.78rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .kv-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            padding: 0.65rem 1.1rem;
        }

        .kv-key {
            font-size: 0.8rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .kv-val {
            font-size: 0.875rem;
            font-weight: 600;
            color: var(--mat-sys-on-surface);
        }

        .copy-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            background: none;
            border: none;
            padding: 0;
            font-size: 0.875rem;
            font-weight: 600;
            color: var(--mat-sys-primary);
            cursor: pointer;
        }
        .copy-btn:hover {
            text-decoration: underline;
        }

        .todo-item {
            display: flex;
            align-items: center;
            gap: 0.65rem;
            padding: 0.7rem 1.1rem;
            font-size: 0.875rem;
            color: var(--mat-sys-on-surface);
        }

        .last-msg-body {
            padding: 1rem 1.1rem;
        }

        .last-msg-meta {
            font-size: 0.78rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .last-msg-preview {
            margin-top: 0.45rem;
            font-size: 0.875rem;
            color: var(--mat-sys-on-surface);
            display: -webkit-box;
            -webkit-line-clamp: 3;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }

        .note-editor-box {
            padding: 0.5rem;
        }

        /* Chatbot Tab */
        .chatbot-card {
            padding: 1.35rem;
        }
        .chatbot-title {
            font-size: 1rem;
            font-weight: 700;
            margin-bottom: 1rem;
        }
        .chatbot-empty {
            padding: 2rem 0;
            text-align: center;
            color: var(--mat-sys-on-surface-variant);
        }
        .chatbot-feed {
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
        }
        .chat-row {
            display: flex;
        }
        .chat-row.from-user { justify-content: flex-end; }
        .chat-row.from-bot { justify-content: flex-start; }

        .chat-bubble {
            max-width: 36rem;
            padding: 0.75rem 1rem;
            border-radius: var(--mat-sys-corner-large);
            font-size: 0.875rem;
            background-color: var(--mat-sys-surface-container-high);
            color: var(--mat-sys-on-surface);
        }
        .chat-bubble.from-user {
            background-color: var(--mat-sys-primary);
            color: var(--mat-sys-on-primary);
        }
        .chat-time {
            margin-top: 0.25rem;
            font-size: 0.7rem;
            opacity: 0.78;
        }

        /* Conversation Split View */
        .conv-grid {
            display: grid;
            gap: 1.25rem;
        }

        .conv-pane {
            display: flex;
            flex-direction: column;
            overflow: hidden;
            background-color: var(--mat-sys-surface);
        }

        .conv-pane-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0.75rem 1rem;
            background-color: var(--mat-sys-surface-container-low);
        }

        .conv-list {
            flex: 1;
            overflow-y: auto;
        }

        .conv-list-item {
            display: flex;
            flex-direction: column;
            gap: 0.2rem;
            width: 100%;
            padding: 0.8rem 1rem;
            background: none;
            border: none;
            border-bottom: 1px solid var(--mat-sys-outline-variant);
            font: inherit;
            text-align: left;
            cursor: pointer;
            transition: background-color 140ms ease;
        }
        .conv-list-item:hover {
            background-color: var(--mat-sys-surface-container-low);
        }
        .conv-list-item.is-selected {
            background-color: var(--mat-sys-primary-container);
            color: var(--mat-sys-on-primary-container);
        }

        .conv-item-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem;
        }
        .conv-sender {
            font-size: 0.82rem;
            font-weight: 700;
        }
        .conv-date {
            font-size: 0.72rem;
            opacity: 0.78;
            flex-shrink: 0;
        }
        .conv-subj {
            font-size: 0.8rem;
            font-weight: 600;
        }
        .conv-prev {
            font-size: 0.78rem;
            opacity: 0.82;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }

        .reader-empty {
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 2rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .reader-head {
            display: flex;
            flex-wrap: wrap;
            align-items: flex-start;
            justify-content: space-between;
            gap: 0.75rem;
            padding: 1rem 1.25rem;
            background-color: var(--mat-sys-surface-container-low);
        }
        .reader-subject {
            font-size: 0.98rem;
            font-weight: 700;
        }
        .reader-meta {
            margin-top: 0.25rem;
            font-size: 0.78rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .reader-body {
            flex: 1;
            overflow-y: auto;
            padding: 1.25rem;
            display: flex;
            flex-direction: column;
            gap: 1rem;
            font-size: 0.9rem;
            line-height: 1.6;
        }

        .translated-box {
            padding: 1rem;
            border-radius: var(--mat-sys-corner-medium);
            background-color: var(--mat-sys-primary-container);
            color: var(--mat-sys-on-primary-container);
        }

        .msg-signature {
            padding-top: 0.75rem;
            border-top: 1px dashed var(--mat-sys-outline-variant);
            font-size: 0.8rem;
            color: var(--mat-sys-on-surface-variant);
        }

        .msg-quoted {
            padding: 0.75rem;
            border: 1px solid var(--mat-sys-outline-variant);
            border-radius: var(--mat-sys-corner-small);
            font-size: 0.8rem;
            color: var(--mat-sys-on-surface-variant);
        }
        .msg-quoted summary {
            cursor: pointer;
            font-weight: 600;
        }

        .attachments-box {
            padding-top: 1rem;
            border-top: 1px solid var(--mat-sys-outline-variant);
        }
        .attachments-label {
            margin-bottom: 0.5rem;
            font-size: 0.78rem;
            font-weight: 700;
            color: var(--mat-sys-on-surface-variant);
        }
        .attachments-list {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
        }

        /* History Tab */
        .history-card {
            max-width: 56rem;
            margin: 0 auto;
            padding: 1.5rem;
            display: flex;
            flex-direction: column;
            gap: 1.25rem;
        }

        .timeline {
            position: relative;
            border-left: 2px solid var(--mat-sys-outline-variant);
            padding-left: 1.5rem;
            margin: 0;
            list-style: none;
            display: flex;
            flex-direction: column;
            gap: 1.25rem;
        }

        .timeline-item {
            position: relative;
        }

        .timeline-dot {
            position: absolute;
            left: -1.87rem;
            top: 0.35rem;
            width: 0.65rem;
            height: 0.65rem;
            border-radius: 50%;
            border: 2px solid var(--mat-sys-surface);
        }

        .timeline-text {
            margin-top: 0.35rem;
            white-space: pre-wrap;
            word-break: break-word;
            font-size: 0.875rem;
            color: var(--mat-sys-on-surface);
        }

        .col-empty {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 7rem;
            border: 1px dashed var(--mat-sys-outline);
            border-radius: var(--mat-sys-corner-medium);
            font-size: 0.85rem;
            color: var(--mat-sys-on-surface-variant);
        }

        /* Drawers */
        .drawer-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 1rem 1.25rem;
        }
        .drawer-body {
            flex: 1;
            overflow-y: auto;
            padding: 1.25rem;
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
        }
        .drawer-foot {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
            padding: 0.9rem 1.25rem;
        }

        .group-ticket-link {
            display: block;
            padding: 0.85rem;
            border: 1px solid var(--mat-sys-outline-variant);
            border-radius: var(--mat-sys-corner-medium);
            background-color: var(--mat-sys-surface);
            transition: background-color 140ms ease, border-color 140ms ease;
        }
        .group-ticket-link:hover {
            background-color: var(--mat-sys-surface-container);
        }
        .group-ticket-link.is-current {
            border-color: var(--mat-sys-primary);
            background-color: var(--mat-sys-primary-container);
            color: var(--mat-sys-on-primary-container);
        }

        @media (min-width: 640px) {
            .mobile-tab-bar { display: none; }
            .workspace-layout { flex-direction: row; align-items: flex-start; }
            .side-tabs { display: block; }
            .skel-grid { grid-template-columns: 14.5rem 1fr; }
        }

        @media (min-width: 768px) {
            .info-grid { grid-template-columns: 1fr 1fr; }
        }

        @media (min-width: 1024px) {
            .conv-grid {
                height: calc(100dvh - 13rem);
                min-height: 38rem;
                grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
            }
        }
    `],
    template: `
<div class="details-wrap">
    @if (error()) {
        <div class="mat-alert mat-alert-danger">
            <mat-icon>error_outline</mat-icon>
            <span>{{ error() }}</span>
        </div>
    } @else if (!loaded()) {
        <div style="display:flex; flex-direction:column; gap:1rem;">
            <div class="skeleton-block skel-title"></div>
            <div class="skel-grid">
                <div class="skel-nav">
                    <div class="skeleton-block skel-nav-item"></div>
                    <div class="skeleton-block skel-nav-item"></div>
                    <div class="skeleton-block skel-nav-item"></div>
                </div>
                <div class="skeleton-block skel-main"></div>
            </div>
        </div>
    } @else {
        <div class="top-bar">
            <a mat-button routerLink="/kanban">
                <mat-icon>arrow_back</mat-icon>
                <span>Retour au Kanban</span>
            </a>

            <button mat-stroked-button type="button" (click)="openGroupDrawer()">
                <mat-icon>folder_open</mat-icon>
                <span>Tickets associés</span>
                @if (groupLoaded()) {
                    <span class="mat-tag mat-tag-neutral tabular-nums" style="margin-left:0.35rem;">{{ groupTickets().length }}</span>
                }
            </button>
        </div>

        <div class="mobile-tab-bar">
            <mat-form-field appearance="outline" class="mat-form-compact" style="width:100%;">
                <mat-label>Vue</mat-label>
                <mat-select [ngModel]="activeTab()" (ngModelChange)="setTab($event)">
                    <mat-option value="description">Ticket - {{ detail()['num_ticket'] || ticketId() }}</mat-option>
                    @if (detail()['conversation_chat_id']) {
                        <mat-option value="chatbot">Conversation chatbot</mat-option>
                    }
                    <mat-option value="conversation">Conversation ({{ messages().length }})</mat-option>
                    <mat-option value="commentaire">Historique d'actions</mat-option>
                </mat-select>
            </mat-form-field>
        </div>

        <div class="workspace-layout">
            <aside class="side-tabs">
                <mat-nav-list>
                    <a
                        mat-list-item
                        (click)="setTab('description')"
                        class="side-tab-item"
                        [class.mat-nav-active]="activeTab() === 'description'"
                    >
                        <mat-icon matListItemIcon>description</mat-icon>
                        <span matListItemTitle class="truncate">Ticket - {{ detail()['num_ticket'] || ticketId() }}</span>
                    </a>

                    @if (detail()['conversation_chat_id']) {
                        <a
                            mat-list-item
                            (click)="setTab('chatbot')"
                            class="side-tab-item"
                            [class.mat-nav-active]="activeTab() === 'chatbot'"
                        >
                            <mat-icon matListItemIcon>forum</mat-icon>
                            <span matListItemTitle>Conversation chatbot</span>
                        </a>
                    }

                    <a
                        mat-list-item
                        (click)="setTab('conversation')"
                        class="side-tab-item"
                        [class.mat-nav-active]="activeTab() === 'conversation'"
                    >
                        <mat-icon matListItemIcon>mail</mat-icon>
                        <span matListItemTitle>Conversation ({{ messages().length }})</span>
                    </a>

                    <a
                        mat-list-item
                        (click)="setTab('commentaire')"
                        class="side-tab-item"
                        [class.mat-nav-active]="activeTab() === 'commentaire'"
                    >
                        <mat-icon matListItemIcon>history</mat-icon>
                        <span matListItemTitle>Historique d'actions</span>
                    </a>
                </mat-nav-list>
            </aside>

            <div class="tab-panel-area">
                <!-- ONGLET 1 : DESCRIPTION -->
                <div [class.sr-hidden]="activeTab() !== 'description'" class="stack-lg">
                    <mat-card appearance="outlined" class="mat-card-block">
                        <div class="card-head-bar">
                            <div style="flex:1; min-width:0;">
                                <h1 class="header-subject truncate">{{ detail()['subject_ticket'] || '(Sans objet)' }}</h1>
                                <p class="header-sub">
                                    <span>{{ detail()['project_name'] || 'Projet' }}</span>
                                    @if (createdFormatted()) {
                                        <span> · Créé le {{ createdFormatted() }}</span>
                                    }
                                </p>
                            </div>
                            <div class="header-actions">
                                @if (detail()['need_attention']) {
                                    <button mat-tonal-button type="button" (click)="showReadModal.set(true)">
                                        <mat-icon>mark_email_read</mat-icon>
                                        <span>Marquer comme lu</span>
                                    </button>
                                }
                                <button mat-flat-button type="button" (click)="openCompose()">
                                    <mat-icon>send</mat-icon>
                                    <span>Répondre</span>
                                </button>
                                <button mat-stroked-button type="button" (click)="updateStatus(nextStatusAction().next)">
                                    <span>{{ nextStatusAction().label }}</span>
                                </button>
                            </div>
                        </div>

                        <mat-divider />

                        <div class="card-inner-surface stepper-box">
                            <div class="stepper-grid">
                                @for (stKey of statusKeys; track stKey) {
                                    <button type="button" (click)="updateStatus(stKey)" class="step-btn">
                                        <div
                                            class="step-bar"
                                            [class]="statusStepReached(stKey) ? (stKey === 'cloture' ? 'reached-green' : stKey === 'en cours' ? 'reached-blue' : 'reached-amber') : ''"
                                        ></div>
                                        <div class="step-label" [class.is-current]="detail()['status'] === stKey">
                                            {{ statuses[stKey].title }}
                                        </div>
                                    </button>
                                }
                            </div>
                        </div>
                    </mat-card>

                    <div class="info-grid">
                        <mat-card appearance="outlined" class="mat-card-block">
                            <div class="card-head-bar">
                                <div class="section-title">Informations client</div>
                            </div>
                            <mat-divider />
                            <div class="card-inner-surface">
                                <div class="kv-row">
                                    <span class="kv-key">Nom</span>
                                    <span class="kv-val truncate">{{ detail()['nom_client'] || 'Anonyme' }}</span>
                                </div>
                                <mat-divider />
                                <div class="kv-row">
                                    <span class="kv-key">E-mail client</span>
                                    <span class="kv-val truncate">{{ detail()['original_client_mail'] || '—' }}</span>
                                </div>
                                <mat-divider />
                                <div class="kv-row">
                                    <span class="kv-key">Boîte de réception</span>
                                    <span class="kv-val truncate">{{ detail()['reception_mail'] || '—' }}</span>
                                </div>
                            </div>
                        </mat-card>

                        <mat-card appearance="outlined" class="mat-card-block">
                            <div class="card-head-bar">
                                <div class="section-title">Références &amp; Catégorie</div>
                            </div>
                            <mat-divider />
                            <div class="card-inner-surface">
                                <div class="kv-row">
                                    <span class="kv-key">N° ticket</span>
                                    <button type="button" (click)="copyText(detail()['num_ticket'])" class="copy-btn font-mono" matTooltip="Copier">
                                        <span>{{ detail()['num_ticket'] || '—' }}</span>
                                        <mat-icon style="font-size:1rem; width:1rem; height:1rem;">content_copy</mat-icon>
                                    </button>
                                </div>
                                <mat-divider />
                                <div class="kv-row">
                                    <span class="kv-key">N° commande</span>
                                    <button type="button" (click)="copyText(detail()['num_commande'])" class="copy-btn font-mono" matTooltip="Copier">
                                        <span>{{ detail()['num_commande'] || '—' }}</span>
                                        <mat-icon style="font-size:1rem; width:1rem; height:1rem;">content_copy</mat-icon>
                                    </button>
                                </div>
                                <mat-divider />
                                <div class="kv-row">
                                    <span class="kv-key">Catégorie</span>
                                    <span class="kv-val truncate">{{ labelText() }}</span>
                                </div>
                            </div>
                        </mat-card>
                    </div>

                    @if (todos().length > 0) {
                        <mat-card appearance="outlined" class="mat-card-block">
                            <div class="card-head-bar">
                                <div class="section-title">À faire</div>
                            </div>
                            <mat-divider />
                            <div class="card-inner-surface">
                                @for (todo of todos(); track $index; let last = $last) {
                                    <div class="todo-item">
                                        <mat-icon class="text-status-amber">task_alt</mat-icon>
                                        <span>{{ todo }}</span>
                                    </div>
                                    @if (!last) { <mat-divider /> }
                                }
                            </div>
                        </mat-card>
                    }

                    @if (messages().length > 0) {
                        <mat-card appearance="outlined" class="mat-card-block">
                            <div class="card-head-bar">
                                <div class="section-title">Dernier message</div>
                                <button mat-button type="button" (click)="setTab('conversation')">
                                    Voir la conversation
                                </button>
                            </div>
                            <mat-divider />
                            <div class="card-inner-surface last-msg-body">
                                <div class="last-msg-meta">{{ lastMessage()!.meta.name }} · {{ lastMessage()!.meta.date || '' }}</div>
                                <p class="last-msg-preview">{{ lastMessage()!.meta.preview }}</p>
                            </div>
                        </mat-card>
                    }

                    <mat-card id="note-card" appearance="outlined" class="mat-card-block">
                        <div class="card-head-bar">
                            <div>
                                <div class="section-title">Note interne</div>
                                <div class="section-sub">Visible uniquement par l'équipe SAV.</div>
                            </div>
                            <button mat-flat-button type="button" (click)="saveNote()" [disabled]="savingNote()">
                                <mat-icon>save</mat-icon>
                                <span>{{ savingNote() ? 'Enregistrement…' : 'Enregistrer la note' }}</span>
                            </button>
                        </div>
                        <mat-divider />
                        <div class="card-inner-surface note-editor-box">
                            <textarea #noteEditorEl id="jodit-note-editor"></textarea>
                        </div>
                    </mat-card>
                </div>

                <!-- ONGLET 2 : CHATBOT -->
                @if (activeTab() === 'chatbot') {
                    <mat-card appearance="outlined" class="chatbot-card">
                        <h2 class="chatbot-title">Conversation chatbot</h2>
                        @if (chatbotLoading()) {
                            <div class="chatbot-empty">Chargement…</div>
                        } @else if (chatbotMessages().length === 0) {
                            <div class="chatbot-empty">Aucun message chatbot.</div>
                        } @else {
                            <div class="chatbot-feed">
                                @for (m of chatbotMessages(); track $index) {
                                    <div class="chat-row" [class]="m.sender === 'user' ? 'from-user' : 'from-bot'">
                                        <div class="chat-bubble" [class.from-user]="m.sender === 'user'">
                                            <div [innerHTML]="safeHtml(m.html)"></div>
                                            <div class="chat-time">{{ m.date || '' }}</div>
                                        </div>
                                    </div>
                                }
                            </div>
                        }
                    </mat-card>
                }

                <!-- ONGLET 3 : CONVERSATION EMAIL -->
                @if (activeTab() === 'conversation') {
                    <div class="conv-grid">
                        <mat-card appearance="outlined" class="conv-pane">
                            <div class="conv-pane-head">
                                <span class="section-title">Messages ({{ messages().length }})</span>
                                <button mat-button type="button" (click)="openCompose()">
                                    <mat-icon>add</mat-icon>
                                    <span>Répondre</span>
                                </button>
                            </div>
                            <mat-divider />
                            <div class="conv-list">
                                @for (msg of messages(); track $index) {
                                    <button
                                        type="button"
                                        (click)="selectMessage($index)"
                                        class="conv-list-item"
                                        [class.is-selected]="selectedMessageIndex() === $index"
                                    >
                                        <div class="conv-item-top">
                                            <span class="conv-sender truncate">{{ msg.meta.name }}</span>
                                            <span class="conv-date">{{ msg.meta.date || '' }}</span>
                                        </div>
                                        <div class="conv-subj truncate">{{ msg.meta.subject }}</div>
                                        <div class="conv-prev">{{ msg.meta.preview }}</div>
                                    </button>
                                }
                            </div>
                        </mat-card>

                        <mat-card appearance="outlined" class="conv-pane">
                            @if (!selectedMessage()) {
                                <div class="reader-empty">Sélectionnez un message pour le lire.</div>
                            } @else {
                                <div class="reader-head">
                                    <div style="flex:1; min-width:0;">
                                        <h3 class="reader-subject">{{ selectedMessage()!.meta.subject }}</h3>
                                        <div class="reader-meta">
                                            De <strong style="color: var(--mat-sys-on-surface)">{{ selectedMessage()!.meta.name }}</strong>
                                            → {{ selectedMessage()!.meta.to }}
                                        </div>
                                        <div class="reader-meta">{{ selectedMessage()!.meta.date || '' }}</div>
                                    </div>
                                    <div class="header-actions">
                                        <button mat-stroked-button type="button" (click)="translateSelected()">
                                            <mat-icon>translate</mat-icon>
                                            <span>{{ translatedHtml() ? 'Original' : 'Traduire' }}</span>
                                        </button>
                                        <button mat-flat-button type="button" (click)="openCompose()">
                                            <mat-icon>reply</mat-icon>
                                            <span>Répondre</span>
                                        </button>
                                    </div>
                                </div>
                                <mat-divider />

                                <div class="reader-body">
                                    @if (translatedHtml()) {
                                        <div class="translated-box" [innerHTML]="safeHtml(translatedHtml())"></div>
                                    } @else {
                                        <div [innerHTML]="safeHtml(selectedMessage()!.presented.body)"></div>
                                        @if (selectedMessage()!.presented.signature) {
                                            <div class="msg-signature" [innerHTML]="safeHtml(selectedMessage()!.presented.signature!)"></div>
                                        }
                                        @if (selectedMessage()!.presented.quoted) {
                                            <details class="msg-quoted">
                                                <summary>Historique cité</summary>
                                                <div style="margin-top:0.5rem;" [innerHTML]="safeHtml(selectedMessage()!.presented.quoted!)"></div>
                                            </details>
                                        }
                                    }

                                    @if (selectedMessage()!.attachments && selectedMessage()!.attachments!.length > 0) {
                                        <div class="attachments-box">
                                            <div class="attachments-label">Pièces jointes</div>
                                            <div class="attachments-list">
                                                @for (att of selectedMessage()!.attachments!; track $index) {
                                                    <a mat-stroked-button [href]="att.url || '#'" target="_blank" rel="noopener noreferrer">
                                                        <mat-icon>attach_file</mat-icon>
                                                        <span>{{ att.name }}</span>
                                                        @if (att.size) {
                                                            <span style="opacity:0.7;">({{ att.size }})</span>
                                                        }
                                                    </a>
                                                }
                                            </div>
                                        </div>
                                    }
                                </div>
                            }
                        </mat-card>
                    </div>
                }

                <!-- ONGLET 4 : HISTORIQUE -->
                @if (activeTab() === 'commentaire') {
                    <mat-card appearance="outlined" class="history-card">
                        <div class="top-bar">
                            <div>
                                <h2 class="section-title">Historique d'actions</h2>
                                <p class="section-sub">Suivez toutes les actions et mises à jour effectuées sur ce ticket.</p>
                            </div>
                            <span class="mat-tag mat-tag-blue tabular-nums">
                                <mat-icon style="font-size:0.95rem; width:0.95rem; height:0.95rem;">schedule</mat-icon>
                                <span>{{ comments().length }}</span>
                            </span>
                        </div>

                        @if (comments().length === 0) {
                            <div class="col-empty">Aucune action n'a encore été enregistrée sur ce ticket.</div>
                        } @else {
                            <ol class="timeline">
                                @for (c of comments(); track $index) {
                                    <li class="timeline-item">
                                        <span class="timeline-dot" [class]="c.type === 'action' ? 'bg-blue-500' : 'bg-zinc-400'"></span>
                                        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem;">
                                            <span class="mat-tag" [class]="c.type === 'action' ? 'mat-tag-blue' : 'mat-tag-neutral'">
                                                {{ c.type === 'action' ? 'Action' : c.type === 'etat' ? 'État' : c.type }}
                                            </span>
                                            <span class="kv-key" [title]="c.ago || ''">{{ c.date || '' }}</span>
                                        </div>
                                        <p class="timeline-text">{{ c.text }}</p>
                                    </li>
                                }
                            </ol>
                        }
                    </mat-card>
                }
            </div>
        </div>
    }

    <!-- Modal Marquer comme lu -->
    @if (showReadModal()) {
        <div class="mat-overlay-backdrop" (click)="showReadModal.set(false)">
            <div class="mat-overlay-dialog" (click)="$event.stopPropagation()">
                <h3 class="section-title" style="font-size:1.15rem;">Marquer les messages comme lus ?</h3>
                <p class="page-subtitle">L'indicateur d'attention sera retiré pour ce ticket.</p>
                <div style="margin-top:1.5rem; display:flex; justify-content:flex-end; gap:0.5rem;">
                    <button mat-button type="button" (click)="showReadModal.set(false)">Annuler</button>
                    <button mat-flat-button type="button" (click)="confirmIgnoreClientResponse()">Confirmer</button>
                </div>
            </div>
        </div>
    }

    <!-- Drawer Compose -->
    @if (composeOpen()) {
        <div class="mat-drawer-root">
            <div class="mat-drawer-backdrop" (click)="closeCompose()"></div>
            <div class="mat-drawer-sheet mat-drawer-lg">
                <div class="drawer-head">
                    <div>
                        <h3 class="section-title">Répondre à l'e-mail</h3>
                        <p class="section-sub">Ticket {{ detail()['num_ticket'] || ticketId() }}</p>
                    </div>
                    <button mat-icon-button type="button" (click)="closeCompose()" aria-label="Fermer">
                        <mat-icon>close</mat-icon>
                    </button>
                </div>
                <mat-divider />

                <div class="drawer-body">
                    <mat-form-field appearance="outline" style="width:100%;">
                        <mat-label>Destinataire</mat-label>
                        <input matInput type="email" [(ngModel)]="compose.destinataire" />
                    </mat-form-field>

                    <mat-form-field appearance="outline" style="width:100%;">
                        <mat-label>Objet</mat-label>
                        <input matInput type="text" [(ngModel)]="compose.subject" />
                    </mat-form-field>

                    <mat-form-field appearance="outline" style="width:100%;">
                        <mat-label>Message</mat-label>
                        <textarea matInput rows="10" [(ngModel)]="compose.replyText" placeholder="Rédigez votre réponse..."></textarea>
                    </mat-form-field>
                </div>

                <mat-divider />
                <div class="drawer-foot">
                    <button mat-stroked-button type="button" (click)="correctDraft()" [disabled]="aiWorking()">
                        <mat-icon>auto_fix_high</mat-icon>
                        <span>Suggestion</span>
                    </button>
                    <button mat-stroked-button type="button" (click)="translateDraft()" [disabled]="aiWorking()">
                        <mat-icon>translate</mat-icon>
                        <span>Traduire</span>
                    </button>
                    <div style="flex:1"></div>
                    <button mat-button type="button" (click)="closeCompose()">Annuler</button>
                    <button mat-flat-button type="button" (click)="sendReply()" [disabled]="sendingReply()">
                        <mat-icon>send</mat-icon>
                        <span>{{ sendingReply() ? 'Envoi…' : 'Envoyer' }}</span>
                    </button>
                </div>
            </div>
        </div>
    }

    <!-- Drawer Tickets associés -->
    @if (groupOpen()) {
        <div class="mat-drawer-root">
            <div class="mat-drawer-backdrop" (click)="groupOpen.set(false)"></div>
            <div class="mat-drawer-sheet mat-drawer-md">
                <div class="drawer-head">
                    <div>
                        <h3 class="section-title">Tickets associés</h3>
                        <p class="section-sub">Demandes liées à ce client ou cette commande</p>
                    </div>
                    <button mat-icon-button type="button" (click)="groupOpen.set(false)" aria-label="Fermer">
                        <mat-icon>close</mat-icon>
                    </button>
                </div>
                <mat-divider />

                <div class="drawer-body">
                    @if (!groupLoaded()) {
                        <div class="chatbot-empty">Chargement du groupe…</div>
                    } @else {
                        @for (gt of groupTickets(); track gt.id) {
                            <a
                                [routerLink]="['/kanban/details', gt.id]"
                                (click)="groupOpen.set(false)"
                                class="group-ticket-link"
                                [class.is-current]="gt.id.toString() === ticketId()"
                            >
                                <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem;">
                                    <span class="font-mono" style="font-size:0.8rem; font-weight:700;">{{ gt.num_ticket }}</span>
                                    <span class="mat-tag mat-tag-neutral">{{ gt.status }}</span>
                                </div>
                                <div class="truncate" style="margin-top:0.35rem; font-size:0.875rem; font-weight:600;">{{ gt.subject_ticket }}</div>
                                <div style="margin-top:0.25rem; font-size:0.75rem; opacity:0.75;">{{ gt.created_at || '' }}</div>
                            </a>
                        }
                    }
                </div>

                <mat-divider />
                <div class="drawer-foot">
                    <button mat-flat-button type="button" (click)="closeAllGroup()" style="width:100%; background-color:var(--mat-sys-error); color:var(--mat-sys-on-error);">
                        Clôturer tout le groupe
                    </button>
                </div>
            </div>
        </div>
    }
</div>
    `,
})
export class TicketDetailsComponent implements OnInit, OnDestroy {
    private readonly http = inject(HttpClient);
    private readonly route = inject(ActivatedRoute);
    private readonly auth = inject(AuthService);
    private readonly lockService = inject(TicketLockService);
    private readonly toast = inject(ToastService);
    private readonly sanitizer = inject(DomSanitizer);
    private readonly platformId = inject(PLATFORM_ID);

    @ViewChild('noteEditorEl') noteEditorEl?: ElementRef<HTMLTextAreaElement>;

    readonly statuses = STATUSES;
    readonly statusKeys = STATUS_KEYS;

    readonly ticketId = signal<string>('');
    readonly loaded = signal(false);
    readonly error = signal<string | null>(null);
    readonly detail = signal<Record<string, unknown>>({});
    readonly messages = signal<TicketMessage[]>([]);
    readonly comments = signal<TicketComment[]>([]);
    readonly note = signal('');
    readonly hasNote = signal(false);
    readonly createdFormatted = signal<string | null>(null);

    readonly activeTab = signal<DetailTab>('description');
    readonly selectedMessageIndex = signal(0);
    readonly translatedHtml = signal('');
    readonly showReadModal = signal(false);
    readonly savingNote = signal(false);

    readonly chatbotLoaded = signal(false);
    readonly chatbotLoading = signal(false);
    readonly chatbotMessages = signal<ChatbotMessage[]>([]);

    readonly composeOpen = signal(false);
    readonly sendingReply = signal(false);
    readonly aiWorking = signal(false);
    compose = { destinataire: '', subject: '', replyText: '' };

    readonly groupOpen = signal(false);
    readonly groupLoaded = signal(false);
    readonly groupTickets = signal<GroupTicketItem[]>([]);

    readonly selectedMessage = computed(() => this.messages()[this.selectedMessageIndex()] ?? null);
    readonly lastMessage = computed(() => {
        const list = this.messages();
        return list.length > 0 ? list[list.length - 1] : null;
    });

    readonly todos = computed(() =>
        String(this.detail()['to_do'] || '')
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean),
    );

    readonly labelText = computed(() => {
        const d = this.detail();
        if (d['label']) return String(d['label']);
        const lid = Number(d['label_id']);
        return LABELS[lid] || '—';
    });

    readonly nextStatusAction = computed(() => {
        switch (this.detail()['status']) {
            case 'en attente':
                return { label: 'Mettre en cours', next: 'en cours' };
            case 'en cours':
                return { label: 'Clôturer le ticket', next: 'cloture' };
            case 'cloture':
                return { label: 'Réouvrir (en attente)', next: 'en attente' };
            default:
                return { label: 'Mettre en attente', next: 'en attente' };
        }
    });

    private paramSub: Subscription | null = null;
    private joditInstance: { value: string; destruct: () => void } | null = null;

    ngOnInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;

        this.paramSub = this.route.paramMap.subscribe(async (params) => {
            const id = params.get('id') || '';
            this.ticketId.set(id);
            this.resetTicketState();

            if (this.auth.ticketLockUrl()) {
                this.lockService.connect({
                    url: this.auth.ticketLockUrl(),
                    token: this.auth.ticketLockToken(),
                    ticketId: id,
                    me: this.auth.meId() ?? this.auth.userName(),
                });
            }

            await this.fetchDetails();
            setTimeout(() => this.initJodit(), 0);
        });
    }

    ngOnDestroy(): void {
        this.paramSub?.unsubscribe();
        this.lockService.disconnect();
        this.destroyJodit();
    }

    safeHtml(html: string): SafeHtml {
        return this.sanitizer.bypassSecurityTrustHtml(html);
    }

    statusStepReached(key: string): boolean {
        const order = ['en attente', 'en cours', 'cloture'];
        const current = order.indexOf(String(this.detail()['status'] || 'en attente'));
        return order.indexOf(key) <= current;
    }

    private resetTicketState(): void {
        this.loaded.set(false);
        this.error.set(null);
        this.activeTab.set('description');
        this.selectedMessageIndex.set(0);
        this.translatedHtml.set('');
        this.chatbotLoaded.set(false);
        this.chatbotMessages.set([]);
        this.groupLoaded.set(false);
        this.groupTickets.set([]);
        this.compose = { destinataire: '', subject: '', replyText: '' };
        this.destroyJodit();
    }

    private destroyJodit(): void {
        if (this.joditInstance) {
            try {
                this.joditInstance.destruct();
            } catch {
                // ignore
            }
            this.joditInstance = null;
        }
    }

    private initJodit(): void {
        if (!isPlatformBrowser(this.platformId) || this.joditInstance) return;
        const el = this.noteEditorEl?.nativeElement;
        const JoditCtor = (window as unknown as { Jodit?: { make: (el: HTMLElement, cfg: Record<string, unknown>) => { value: string; destruct: () => void } } }).Jodit;
        if (!el || !JoditCtor) return;
        this.joditInstance = JoditCtor.make(el, {
            minHeight: 220,
            toolbarAdaptive: false,
            placeholder: 'Ajouter une note interne...',
        });
        this.joditInstance.value = this.note() || '';
    }

    async fetchDetails(): Promise<void> {
        try {
            const data = await firstValueFrom(
                this.http.get<{
                    detail: Record<string, unknown>;
                    messages: TicketMessage[];
                    comments: TicketComment[];
                    note: string;
                    hasNote: boolean;
                    createdFormatted: string | null;
                }>(`/api/tickets/${this.ticketId()}`),
            );
            this.detail.set(data.detail || {});
            this.messages.set(data.messages || []);
            this.comments.set(data.comments || []);
            this.note.set(data.note || '');
            this.hasNote.set(Boolean(data.hasNote));
            this.createdFormatted.set(data.createdFormatted);
            if (this.messages().length > 0 && this.selectedMessageIndex() >= this.messages().length) {
                this.selectedMessageIndex.set(0);
            }
            if (this.joditInstance) {
                this.joditInstance.value = this.note() || '';
            }
            this.loaded.set(true);
        } catch (err) {
            this.error.set(err instanceof Error ? err.message : 'Ticket introuvable');
        }
    }

    async saveNote(): Promise<void> {
        const content = this.joditInstance ? this.joditInstance.value : this.note();
        this.savingNote.set(true);
        try {
            const data = await firstValueFrom(
                this.http.post<{ ok: boolean; note: string }>(`/api/tickets/${this.ticketId()}/note`, {
                    content,
                    hasNote: this.hasNote(),
                }),
            );
            this.hasNote.set(true);
            this.note.set(data.note);
            this.toast.show('Note enregistrée', 'success');
        } catch (err) {
            this.toast.show(err instanceof Error ? err.message : 'Erreur enregistrement note', 'danger');
        } finally {
            this.savingNote.set(false);
        }
    }

    setTab(tab: DetailTab): void {
        this.activeTab.set(tab);
        if (tab === 'chatbot' && !this.chatbotLoaded() && this.detail()['conversation_chat_id']) {
            this.loadChatbot();
        }
    }

    private async loadChatbot(): Promise<void> {
        this.chatbotLoading.set(true);
        try {
            const data = await firstValueFrom(
                this.http.post<{ messages: ChatbotMessage[] }>(`/api/tickets/${this.ticketId()}/chatbot`, {
                    conversation_chat_id: this.detail()['conversation_chat_id'],
                }),
            );
            this.chatbotMessages.set(data.messages || []);
            this.chatbotLoaded.set(true);
        } finally {
            this.chatbotLoading.set(false);
        }
    }

    async updateStatus(newStatus: string): Promise<void> {
        try {
            await firstValueFrom(this.http.put(`/api/tickets/${this.ticketId()}/status`, { status: newStatus }));
            this.toast.show(`Le ticket est maintenant en statut : ${newStatus}`, 'success');
            await this.fetchDetails();
        } catch (err) {
            this.toast.show(err instanceof Error ? err.message : 'Erreur', 'danger');
        }
    }

    async confirmIgnoreClientResponse(): Promise<void> {
        try {
            await firstValueFrom(this.http.post(`/api/tickets/${this.ticketId()}/ignore-client-response`, {}));
            this.showReadModal.set(false);
            this.toast.show('Tous les messages ont été marqués comme lus', 'success');
            await this.fetchDetails();
        } catch (err) {
            this.toast.show(err instanceof Error ? err.message : 'Erreur', 'danger');
        }
    }

    selectMessage(idx: number): void {
        this.selectedMessageIndex.set(idx);
        this.translatedHtml.set('');
    }

    async translateSelected(): Promise<void> {
        if (this.translatedHtml()) {
            this.translatedHtml.set('');
            return;
        }
        const msg = this.selectedMessage();
        if (!msg) return;
        try {
            const data = await firstValueFrom(
                this.http.post<{ formatted_html: string }>(`/api/tickets/${this.ticketId()}/translate`, {
                    text: msg.plainText || msg.message || '',
                    target: 'fr',
                }),
            );
            this.translatedHtml.set(data.formatted_html || 'Erreur de traduction');
        } catch {
            this.translatedHtml.set('Erreur de traduction');
        }
    }

    async openCompose(): Promise<void> {
        if (this.auth.ticketLockUrl()) {
            const ok = await this.lockService.acquire();
            if (!ok) {
                this.toast.show(`Verrouillé par ${this.lockService.lockedBy() || 'un agent'}`, 'warning');
                return;
            }
        }
        if (!this.compose.destinataire) {
            this.compose.destinataire = String(this.detail()['original_client_mail'] || '');
        }
        if (!this.compose.subject) {
            this.compose.subject = this.messages()[0]?.meta?.subject || String(this.detail()['subject_ticket'] || '');
        }
        this.composeOpen.set(true);
    }

    closeCompose(): void {
        this.composeOpen.set(false);
        this.lockService.release();
    }

    async correctDraft(): Promise<void> {
        if (!this.compose.replyText.trim()) return;
        this.aiWorking.set(true);
        try {
            const data = await firstValueFrom(
                this.http.post<{ corrected_text?: string }>(`/api/tickets/${this.ticketId()}/correct`, {
                    text: this.compose.replyText,
                }),
            );
            if (data.corrected_text) {
                this.compose.replyText = data.corrected_text;
                this.toast.show('Suggestion appliquée', 'success');
            }
        } finally {
            this.aiWorking.set(false);
        }
    }

    async translateDraft(): Promise<void> {
        if (!this.compose.replyText.trim()) return;
        this.aiWorking.set(true);
        try {
            const data = await firstValueFrom(
                this.http.post<{ translated_text?: string }>(`/api/tickets/${this.ticketId()}/translate`, {
                    text: this.compose.replyText,
                    target: 'fr',
                }),
            );
            if (data.translated_text) {
                this.compose.replyText = data.translated_text;
                this.toast.show('Traduction appliquée', 'success');
            }
        } finally {
            this.aiWorking.set(false);
        }
    }

    async sendReply(): Promise<void> {
        this.sendingReply.set(true);
        try {
            await firstValueFrom(
                this.http.post(`/api/tickets/${this.ticketId()}/reply`, {
                    ...this.compose,
                    messages_count: this.messages().length,
                    first_message_id: this.messages()[0]?.message_id ?? null,
                }),
            );
            this.compose.replyText = '';
            this.closeCompose();
            this.toast.show('E-mail envoyé avec succès', 'success');
            await this.fetchDetails();
        } catch (err) {
            this.toast.show(err instanceof Error ? err.message : 'Erreur envoi', 'danger');
        } finally {
            this.sendingReply.set(false);
        }
    }

    async openGroupDrawer(): Promise<void> {
        this.groupOpen.set(true);
        if (!this.groupLoaded()) {
            const data = await firstValueFrom(
                this.http.post<{ tickets: GroupTicketItem[] }>(`/api/tickets/${this.ticketId()}/group`, {}),
            );
            this.groupTickets.set(data.tickets || []);
            this.groupLoaded.set(true);
        }
    }

    async closeAllGroup(): Promise<void> {
        try {
            await firstValueFrom(this.http.put(`/api/tickets/${this.ticketId()}/group/close-all`, {}));
            this.toast.show('Tous les tickets du groupe ont été clôturés', 'success');
            this.groupLoaded.set(false);
            await this.openGroupDrawer();
            await this.fetchDetails();
        } catch (err) {
            this.toast.show(err instanceof Error ? err.message : 'Erreur', 'danger');
        }
    }

    copyText(val: unknown): void {
        if (!val || !isPlatformBrowser(this.platformId)) return;
        navigator.clipboard?.writeText(String(val));
        this.toast.show('Copié dans le presse-papiers', 'success');
    }
}
