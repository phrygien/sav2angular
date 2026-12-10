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
    imports: [FormsModule, RouterLink],
    template: `
<div class="mx-auto max-w-[90rem] space-y-6">
    @if (error()) {
        <div class="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {{ error() }}
        </div>
    } @else if (!loaded()) {
        <div class="animate-pulse space-y-4">
            <div class="h-10 w-56 rounded-xl bg-zinc-200 dark:bg-zinc-700"></div>
            <div class="grid gap-6 sm:grid-cols-[14rem_1fr]">
                <div class="space-y-2">
                    <div class="h-10 rounded-lg bg-zinc-200 dark:bg-zinc-700"></div>
                    <div class="h-10 rounded-lg bg-zinc-200 dark:bg-zinc-700"></div>
                    <div class="h-10 rounded-lg bg-zinc-200 dark:bg-zinc-700"></div>
                </div>
                <div class="h-96 rounded-2xl bg-zinc-200 dark:bg-zinc-700"></div>
            </div>
        </div>
    } @else {
        <div class="space-y-5">
            <!-- Barre supérieure -->
            <div class="flex flex-wrap items-center justify-between gap-3">
                <a routerLink="/kanban" class="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
                    <i class="hgi-stroke hgi-arrow-left-01"></i>
                    <span>Retour au Kanban</span>
                </a>

                <button
                    type="button"
                    (click)="openGroupDrawer()"
                    class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-xs hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                >
                    <i class="hgi-stroke hgi-folder-02"></i>
                    <span>Tickets associés</span>
                    @if (groupLoaded()) {
                        <span class="rounded-full bg-zinc-200 px-1.5 py-0.5 text-[10px] font-bold dark:bg-zinc-700">{{ groupTickets().length }}</span>
                    }
                </button>
            </div>

            <!-- Mobile tab select -->
            <div class="sm:hidden">
                <select
                    [ngModel]="activeTab()"
                    (ngModelChange)="setTab($event)"
                    class="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                >
                    <option value="description">Ticket - {{ detail()['num_ticket'] || ticketId() }}</option>
                    @if (detail()['conversation_chat_id']) {
                        <option value="chatbot">Conversation chatbot</option>
                    }
                    <option value="conversation">Conversation ({{ messages().length }})</option>
                    <option value="commentaire">Historique d'actions</option>
                </select>
            </div>

            <!-- Desktop Tabs + Contenu -->
            <div class="flex flex-col gap-6 sm:flex-row sm:items-start">
                <nav class="hidden w-56 shrink-0 flex-col gap-1 sm:flex">
                    <button
                        type="button"
                        (click)="setTab('description')"
                        class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition"
                        [class]="activeTab() === 'description' ? 'bg-white text-zinc-900 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-white dark:ring-zinc-700' : 'text-zinc-600 hover:bg-zinc-200/50 dark:text-zinc-400 dark:hover:bg-zinc-900/40'"
                    >
                        <i class="hgi-stroke hgi-file-01 text-base"></i>
                        <span class="truncate">Ticket - {{ detail()['num_ticket'] || ticketId() }}</span>
                    </button>

                    @if (detail()['conversation_chat_id']) {
                        <button
                            type="button"
                            (click)="setTab('chatbot')"
                            class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition"
                            [class]="activeTab() === 'chatbot' ? 'bg-white text-zinc-900 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-white dark:ring-zinc-700' : 'text-zinc-600 hover:bg-zinc-200/50 dark:text-zinc-400 dark:hover:bg-zinc-900/40'"
                        >
                            <i class="hgi-stroke hgi-message-01 text-base"></i>
                            <span>Conversation chatbot</span>
                        </button>
                    }

                    <button
                        type="button"
                        (click)="setTab('conversation')"
                        class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition"
                        [class]="activeTab() === 'conversation' ? 'bg-white text-zinc-900 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-white dark:ring-zinc-700' : 'text-zinc-600 hover:bg-zinc-200/50 dark:text-zinc-400 dark:hover:bg-zinc-900/40'"
                    >
                        <i class="hgi-stroke hgi-mail-01 text-base"></i>
                        <span>Conversation ({{ messages().length }})</span>
                    </button>

                    <button
                        type="button"
                        (click)="setTab('commentaire')"
                        class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition"
                        [class]="activeTab() === 'commentaire' ? 'bg-white text-zinc-900 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-white dark:ring-zinc-700' : 'text-zinc-600 hover:bg-zinc-200/50 dark:text-zinc-400 dark:hover:bg-zinc-900/40'"
                    >
                        <i class="hgi-stroke hgi-clock-01 text-base"></i>
                        <span>Historique d'actions</span>
                    </button>
                </nav>

                <div class="min-w-0 flex-1">
                    <!-- ONGLET 1 : DESCRIPTION -->
                    <div [class.hidden]="activeTab() !== 'description'" class="space-y-5">
                        <div class="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-zinc-900">
                            <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                                <div class="min-w-0 flex-1">
                                    <h1 class="truncate text-base font-semibold text-zinc-900 dark:text-white">
                                        {{ detail()['subject_ticket'] || '(Sans objet)' }}
                                    </h1>
                                    <p class="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                        <span>{{ detail()['project_name'] || 'Projet' }}</span>
                                        @if (createdFormatted()) {
                                            <span> • Créé le {{ createdFormatted() }}</span>
                                        }
                                    </p>
                                </div>
                                <div class="flex flex-wrap items-center gap-2">
                                    @if (detail()['need_attention']) {
                                        <button
                                            type="button"
                                            (click)="showReadModal.set(true)"
                                            class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                                        >
                                            <i class="hgi-stroke hgi-checkmark-circle-02"></i>
                                            <span>Marquer comme lu</span>
                                        </button>
                                    }
                                    <button
                                        type="button"
                                        (click)="openCompose()"
                                        class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                                    >
                                        <i class="hgi-stroke hgi-mail-send-01"></i>
                                        <span>Répondre</span>
                                    </button>
                                    <button
                                        type="button"
                                        (click)="updateStatus(nextStatusAction().next)"
                                        class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                                    >
                                        <span>{{ nextStatusAction().label }}</span>
                                    </button>
                                </div>
                            </div>

                            <div class="mx-1 mb-1 rounded-xl border border-zinc-300/70 bg-white p-4 dark:border-white/10 dark:bg-zinc-800">
                                <div class="grid grid-cols-3 gap-2">
                                    @for (stKey of statusKeys; track stKey) {
                                        <button type="button" (click)="updateStatus(stKey)" class="group cursor-pointer text-left">
                                            <div
                                                class="h-1.5 w-full rounded-full transition"
                                                [class]="statusStepReached(stKey) ? (stKey === 'cloture' ? 'bg-green-500' : stKey === 'en cours' ? 'bg-blue-500' : 'bg-amber-500') : 'bg-zinc-200 dark:bg-zinc-700'"
                                            ></div>
                                            <div
                                                class="mt-1.5 text-[11px] font-medium"
                                                [class]="detail()['status'] === stKey ? 'font-semibold text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'"
                                            >
                                                {{ statuses[stKey].title }}
                                            </div>
                                        </button>
                                    }
                                </div>
                            </div>
                        </div>

                        <!-- Infos client & Références -->
                        <div class="grid gap-5 md:grid-cols-2">
                            <div class="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-zinc-900">
                                <div class="px-4 py-3">
                                    <div class="text-sm font-semibold text-zinc-900 dark:text-white">Informations client</div>
                                </div>
                                <div class="mx-1 mb-1 divide-y divide-zinc-200/70 overflow-hidden rounded-xl border border-zinc-300/70 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-zinc-800">
                                    <div class="flex items-center justify-between gap-3 px-4 py-2.5">
                                        <span class="text-xs text-zinc-500 dark:text-zinc-400">Nom</span>
                                        <span class="truncate text-sm font-medium text-zinc-900 dark:text-white">{{ detail()['nom_client'] || 'Anonyme' }}</span>
                                    </div>
                                    <div class="flex items-center justify-between gap-3 px-4 py-2.5">
                                        <span class="text-xs text-zinc-500 dark:text-zinc-400">E-mail client</span>
                                        <span class="truncate text-sm font-medium text-zinc-900 dark:text-white">{{ detail()['original_client_mail'] || '—' }}</span>
                                    </div>
                                    <div class="flex items-center justify-between gap-3 px-4 py-2.5">
                                        <span class="text-xs text-zinc-500 dark:text-zinc-400">Boîte de réception</span>
                                        <span class="truncate text-sm font-medium text-zinc-900 dark:text-white">{{ detail()['reception_mail'] || '—' }}</span>
                                    </div>
                                </div>
                            </div>

                            <div class="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-zinc-900">
                                <div class="px-4 py-3">
                                    <div class="text-sm font-semibold text-zinc-900 dark:text-white">Références & Catégorie</div>
                                </div>
                                <div class="mx-1 mb-1 divide-y divide-zinc-200/70 overflow-hidden rounded-xl border border-zinc-300/70 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-zinc-800">
                                    <div class="flex items-center justify-between gap-3 px-4 py-2.5">
                                        <span class="text-xs text-zinc-500 dark:text-zinc-400">N° ticket</span>
                                        <button type="button" (click)="copyText(detail()['num_ticket'])" class="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-zinc-900 hover:underline dark:text-white">
                                            <span>{{ detail()['num_ticket'] || '—' }}</span>
                                            <i class="hgi-stroke hgi-copy-01 text-xs text-zinc-400"></i>
                                        </button>
                                    </div>
                                    <div class="flex items-center justify-between gap-3 px-4 py-2.5">
                                        <span class="text-xs text-zinc-500 dark:text-zinc-400">N° commande</span>
                                        <button type="button" (click)="copyText(detail()['num_commande'])" class="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-zinc-900 hover:underline dark:text-white">
                                            <span>{{ detail()['num_commande'] || '—' }}</span>
                                            <i class="hgi-stroke hgi-copy-01 text-xs text-zinc-400"></i>
                                        </button>
                                    </div>
                                    <div class="flex items-center justify-between gap-3 px-4 py-2.5">
                                        <span class="text-xs text-zinc-500 dark:text-zinc-400">Catégorie</span>
                                        <span class="truncate text-sm font-medium text-zinc-900 dark:text-white">{{ labelText() }}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- À faire -->
                        @if (todos().length > 0) {
                            <div class="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-zinc-900">
                                <div class="px-4 py-3">
                                    <div class="text-sm font-semibold text-zinc-900 dark:text-white">À faire</div>
                                </div>
                                <ul class="mx-1 mb-1 divide-y divide-zinc-200/70 overflow-hidden rounded-xl border border-zinc-300/70 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-zinc-800">
                                    @for (todo of todos(); track $index) {
                                        <li class="flex items-center gap-2.5 px-4 py-2.5 text-sm text-zinc-800 dark:text-zinc-200">
                                            <i class="hgi-stroke hgi-task-01 text-amber-500"></i>
                                            <span>{{ todo }}</span>
                                        </li>
                                    }
                                </ul>
                            </div>
                        }

                        <!-- Dernier message -->
                        @if (messages().length > 0) {
                            <div class="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-zinc-900">
                                <div class="flex items-center justify-between px-4 py-3">
                                    <div class="text-sm font-semibold text-zinc-900 dark:text-white">Dernier message</div>
                                    <button type="button" (click)="setTab('conversation')" class="cursor-pointer text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                                        Voir la conversation
                                    </button>
                                </div>
                                <div class="mx-1 mb-1 rounded-xl border border-zinc-300/70 bg-white p-4 dark:border-white/10 dark:bg-zinc-800">
                                    <div class="text-xs text-zinc-500 dark:text-zinc-400">
                                        {{ lastMessage()!.meta.name }} • {{ lastMessage()!.meta.date || '' }}
                                    </div>
                                    <p class="mt-2 line-clamp-3 text-sm text-zinc-700 dark:text-zinc-300">{{ lastMessage()!.meta.preview }}</p>
                                </div>
                            </div>
                        }

                        <!-- Note interne -->
                        <div id="note-card" class="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-zinc-900">
                            <div class="flex items-center justify-between px-4 py-3">
                                <div>
                                    <div class="text-sm font-semibold text-zinc-900 dark:text-white">Note interne</div>
                                    <div class="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">Visible uniquement par l'équipe SAV.</div>
                                </div>
                                <button
                                    type="button"
                                    (click)="saveNote()"
                                    [disabled]="savingNote()"
                                    class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900"
                                >
                                    <i class="hgi-stroke hgi-floppy-disk"></i>
                                    <span>{{ savingNote() ? 'Enregistrement…' : 'Enregistrer la note' }}</span>
                                </button>
                            </div>
                            <div class="mx-1 mb-1 overflow-hidden rounded-xl border border-zinc-300/70 bg-white p-2 dark:border-white/10 dark:bg-zinc-800">
                                <textarea #noteEditorEl id="jodit-note-editor"></textarea>
                            </div>
                        </div>
                    </div>

                    <!-- ONGLET 2 : CHATBOT -->
                    @if (activeTab() === 'chatbot') {
                        <div class="space-y-4">
                            <div class="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-zinc-900">
                                <h2 class="mb-4 text-base font-semibold text-zinc-900 dark:text-white">Conversation chatbot</h2>
                                @if (chatbotLoading()) {
                                    <div class="py-8 text-center text-sm text-zinc-500">Chargement…</div>
                                } @else if (chatbotMessages().length === 0) {
                                    <div class="py-8 text-center text-sm text-zinc-500">Aucun message chatbot.</div>
                                } @else {
                                    <div class="space-y-3">
                                        @for (m of chatbotMessages(); track $index) {
                                            <div class="flex" [class]="m.sender === 'user' ? 'justify-end' : 'justify-start'">
                                                <div
                                                    class="max-w-xl rounded-2xl px-4 py-2.5 text-sm"
                                                    [class]="m.sender === 'user' ? 'bg-blue-600 text-white' : 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'"
                                                >
                                                    <div [innerHTML]="safeHtml(m.html)"></div>
                                                    <div class="mt-1 text-[10px] opacity-70">{{ m.date || '' }}</div>
                                                </div>
                                            </div>
                                        }
                                    </div>
                                }
                            </div>
                        </div>
                    }

                    <!-- ONGLET 3 : CONVERSATION EMAIL -->
                    @if (activeTab() === 'conversation') {
                        <div class="grid gap-6 lg:h-[calc(100dvh-13rem)] lg:min-h-[38rem] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                            <div class="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-white/10 dark:bg-zinc-900">
                                <div class="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-white/10">
                                    <span class="text-sm font-semibold text-zinc-900 dark:text-white">Messages ({{ messages().length }})</span>
                                    <button type="button" (click)="openCompose()" class="cursor-pointer text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">
                                        + Répondre
                                    </button>
                                </div>
                                <div class="flex-1 divide-y divide-zinc-200 overflow-y-auto dark:divide-white/10">
                                    @for (msg of messages(); track $index) {
                                        <button
                                            type="button"
                                            (click)="selectMessage($index)"
                                            class="flex w-full cursor-pointer flex-col gap-1 px-4 py-3 text-left transition"
                                            [class]="selectedMessageIndex() === $index ? 'bg-blue-50/70 dark:bg-blue-500/10' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/60'"
                                        >
                                            <div class="flex items-center justify-between gap-2">
                                                <span class="truncate text-xs font-semibold text-zinc-900 dark:text-white">{{ msg.meta.name }}</span>
                                                <span class="shrink-0 text-[11px] text-zinc-400">{{ msg.meta.date || '' }}</span>
                                            </div>
                                            <div class="truncate text-xs font-medium text-zinc-700 dark:text-zinc-300">{{ msg.meta.subject }}</div>
                                            <div class="line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">{{ msg.meta.preview }}</div>
                                        </button>
                                    }
                                </div>
                            </div>

                            <div class="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-white/10 dark:bg-zinc-900">
                                @if (!selectedMessage()) {
                                    <div class="flex flex-1 items-center justify-center p-8 text-sm text-zinc-500">
                                        Sélectionnez un message pour le lire.
                                    </div>
                                } @else {
                                    <div class="flex h-full flex-col">
                                        <div class="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 px-5 py-4 dark:border-white/10">
                                            <div class="min-w-0 flex-1">
                                                <h3 class="text-sm font-semibold text-zinc-900 dark:text-white">{{ selectedMessage()!.meta.subject }}</h3>
                                                <div class="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                                                    De <span class="font-medium text-zinc-800 dark:text-zinc-200">{{ selectedMessage()!.meta.name }}</span>
                                                    → <span>{{ selectedMessage()!.meta.to }}</span>
                                                </div>
                                                <div class="mt-0.5 text-[11px] text-zinc-400">{{ selectedMessage()!.meta.date || '' }}</div>
                                            </div>
                                            <div class="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    (click)="translateSelected()"
                                                    class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                                                >
                                                    <i class="hgi-stroke hgi-translate"></i>
                                                    <span>{{ translatedHtml() ? 'Original' : 'Traduire' }}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    (click)="openCompose()"
                                                    class="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900"
                                                >
                                                    <i class="hgi-stroke hgi-mail-reply-01"></i>
                                                    <span>Répondre</span>
                                                </button>
                                            </div>
                                        </div>

                                        <div class="flex-1 space-y-4 overflow-y-auto p-5 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                                            @if (translatedHtml()) {
                                                <div class="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-500/30 dark:bg-blue-500/10" [innerHTML]="safeHtml(translatedHtml())"></div>
                                            } @else {
                                                <div class="space-y-4">
                                                    <div [innerHTML]="safeHtml(selectedMessage()!.presented.body)"></div>
                                                    @if (selectedMessage()!.presented.signature) {
                                                        <div class="border-t border-dashed border-zinc-200 pt-3 text-xs text-zinc-500 dark:border-zinc-700 dark:text-zinc-400" [innerHTML]="safeHtml(selectedMessage()!.presented.signature!)"></div>
                                                    }
                                                    @if (selectedMessage()!.presented.quoted) {
                                                        <details class="rounded-lg border border-zinc-200 p-3 text-xs text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
                                                            <summary class="cursor-pointer font-medium">Historique cité</summary>
                                                            <div class="mt-2" [innerHTML]="safeHtml(selectedMessage()!.presented.quoted!)"></div>
                                                        </details>
                                                    }
                                                </div>
                                            }

                                            @if (selectedMessage()!.attachments && selectedMessage()!.attachments!.length > 0) {
                                                <div class="border-t border-zinc-200 pt-4 dark:border-zinc-700">
                                                    <div class="mb-2 text-xs font-semibold text-zinc-500">Pièces jointes</div>
                                                    <div class="flex flex-wrap gap-2">
                                                        @for (att of selectedMessage()!.attachments!; track $index) {
                                                            <a
                                                                [href]="att.url || '#'"
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                class="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                                                            >
                                                                <i class="hgi-stroke hgi-attachment-01"></i>
                                                                <span>{{ att.name }}</span>
                                                                @if (att.size) {
                                                                    <span class="text-zinc-400">({{ att.size }})</span>
                                                                }
                                                            </a>
                                                        }
                                                    </div>
                                                </div>
                                            }
                                        </div>
                                    </div>
                                }
                            </div>
                        </div>
                    }

                    <!-- ONGLET 4 : HISTORIQUE -->
                    @if (activeTab() === 'commentaire') {
                        <div class="mx-auto max-w-4xl space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-white/10 dark:bg-zinc-900">
                            <div class="flex items-center justify-between gap-3">
                                <div>
                                    <h2 class="text-lg font-semibold text-zinc-900 dark:text-white">Historique d'actions</h2>
                                    <p class="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Suivez toutes les actions et mises à jour effectuées sur ce ticket.</p>
                                </div>
                                <span class="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                                    <i class="hgi-stroke hgi-clock-01"></i>
                                    <span>{{ comments().length }}</span>
                                </span>
                            </div>

                            @if (comments().length === 0) {
                                <div class="rounded-lg border border-dashed border-zinc-300 py-12 text-center text-sm text-zinc-500 dark:border-white/10">
                                    Aucune action n'a encore été enregistrée sur ce ticket.
                                </div>
                            } @else {
                                <ol class="relative space-y-6 border-s border-zinc-200 ps-6 dark:border-white/10">
                                    @for (c of comments(); track $index) {
                                        <li class="relative">
                                            <span
                                                class="absolute -start-[1.85rem] top-1.5 size-2.5 rounded-full ring-4 ring-white dark:ring-zinc-900"
                                                [class]="c.type === 'action' ? 'bg-blue-500' : 'bg-zinc-400'"
                                            ></span>
                                            <div class="flex flex-wrap items-center gap-2">
                                                <span
                                                    class="rounded px-2 py-0.5 text-[11px] font-semibold"
                                                    [class]="c.type === 'action' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300' : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'"
                                                >
                                                    {{ c.type === 'action' ? 'Action' : c.type === 'etat' ? 'État' : c.type }}
                                                </span>
                                                <span class="text-xs text-zinc-500 dark:text-zinc-400" [title]="c.ago || ''">{{ c.date || '' }}</span>
                                            </div>
                                            <p class="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-800 dark:text-zinc-200">{{ c.text }}</p>
                                        </li>
                                    }
                                </ol>
                            }
                        </div>
                    }
                </div>
            </div>
        </div>
    }

    <!-- Modal Marquer comme lu -->
    @if (showReadModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" (click)="showReadModal.set(false)">
            <div (click)="$event.stopPropagation()" class="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
                <h3 class="text-base font-semibold text-zinc-900 dark:text-white">Marquer les messages comme lus ?</h3>
                <p class="mt-2 text-sm text-zinc-500 dark:text-zinc-400">L'indicateur d'attention sera retiré pour ce ticket.</p>
                <div class="mt-5 flex justify-end gap-2">
                    <button type="button" (click)="showReadModal.set(false)" class="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
                        Annuler
                    </button>
                    <button type="button" (click)="confirmIgnoreClientResponse()" class="cursor-pointer rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900">
                        Confirmer
                    </button>
                </div>
            </div>
        </div>
    }

    <!-- Drawer Compose -->
    @if (composeOpen()) {
        <div class="fixed inset-0 z-40 flex justify-end">
            <div class="fixed inset-0 bg-black/40" (click)="closeCompose()"></div>
            <div class="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-zinc-200 bg-zinc-50 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
                <div class="flex items-center justify-between border-b border-zinc-200 bg-white px-5 py-3.5 dark:border-white/10 dark:bg-zinc-800">
                    <div>
                        <h3 class="text-sm font-bold text-zinc-900 dark:text-white">Répondre à l'e-mail</h3>
                        <p class="text-xs text-zinc-500 dark:text-zinc-400">Ticket {{ detail()['num_ticket'] || ticketId() }}</p>
                    </div>
                    <button type="button" (click)="closeCompose()" class="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700">
                        <i class="hgi-stroke hgi-cancel-01"></i>
                    </button>
                </div>

                <div class="flex-1 space-y-4 overflow-y-auto p-5">
                    <div>
                        <label class="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">Destinataire</label>
                        <input
                            type="email"
                            [(ngModel)]="compose.destinataire"
                            class="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label class="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">Objet</label>
                        <input
                            type="text"
                            [(ngModel)]="compose.subject"
                            class="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label class="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">Message</label>
                        <textarea
                            rows="10"
                            [(ngModel)]="compose.replyText"
                            placeholder="Rédigez votre réponse..."
                            class="w-full rounded-xl border border-zinc-300 bg-white p-3 text-sm text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                        ></textarea>
                    </div>
                </div>

                <div class="flex items-center gap-2 border-t border-zinc-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-zinc-800">
                    <button
                        type="button"
                        (click)="correctDraft()"
                        [disabled]="aiWorking()"
                        class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                        <i class="hgi-stroke hgi-sparkles"></i>
                        <span>Suggestion</span>
                    </button>
                    <button
                        type="button"
                        (click)="translateDraft()"
                        [disabled]="aiWorking()"
                        class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                        <i class="hgi-stroke hgi-translate"></i>
                        <span>Traduire</span>
                    </button>
                    <div class="flex-1"></div>
                    <button
                        type="button"
                        (click)="closeCompose()"
                        class="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                    >
                        Annuler
                    </button>
                    <button
                        type="button"
                        (click)="sendReply()"
                        [disabled]="sendingReply()"
                        class="cursor-pointer rounded-lg bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900"
                    >
                        {{ sendingReply() ? 'Envoi…' : 'Envoyer' }}
                    </button>
                </div>
            </div>
        </div>
    }

    <!-- Drawer Tickets associés -->
    @if (groupOpen()) {
        <div class="fixed inset-0 z-40 flex justify-end">
            <div class="fixed inset-0 bg-black/40" (click)="groupOpen.set(false)"></div>
            <div class="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
                <div class="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-700">
                    <div>
                        <h3 class="text-sm font-bold text-zinc-900 dark:text-white">Tickets associés</h3>
                        <p class="text-xs text-zinc-500 dark:text-zinc-400">Demandes liées à ce client ou cette commande</p>
                    </div>
                    <button type="button" (click)="groupOpen.set(false)" class="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                        <i class="hgi-stroke hgi-cancel-01"></i>
                    </button>
                </div>

                <div class="flex-1 space-y-2 overflow-y-auto p-4">
                    @if (!groupLoaded()) {
                        <div class="py-8 text-center text-sm text-zinc-500">Chargement du groupe…</div>
                    } @else {
                        @for (gt of groupTickets(); track gt.id) {
                            <a
                                [routerLink]="['/kanban/details', gt.id]"
                                (click)="groupOpen.set(false)"
                                class="block rounded-xl border p-3 transition"
                                [class]="gt.id.toString() === ticketId() ? 'border-blue-400 bg-blue-50/50 dark:border-blue-500/50 dark:bg-blue-500/10' : 'border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800'"
                            >
                                <div class="flex items-center justify-between gap-2 text-xs">
                                    <span class="font-mono font-semibold text-zinc-800 dark:text-zinc-200">{{ gt.num_ticket }}</span>
                                    <span class="rounded bg-zinc-200 px-2 py-0.5 text-[10px] font-semibold dark:bg-zinc-700">{{ gt.status }}</span>
                                </div>
                                <div class="mt-1 truncate text-sm font-medium text-zinc-900 dark:text-white">{{ gt.subject_ticket }}</div>
                                <div class="mt-1 text-[11px] text-zinc-500">{{ gt.created_at || '' }}</div>
                            </a>
                        }
                    }
                </div>

                <div class="border-t border-zinc-200 p-4 dark:border-zinc-700">
                    <button
                        type="button"
                        (click)="closeAllGroup()"
                        class="w-full cursor-pointer rounded-lg bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700"
                    >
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
