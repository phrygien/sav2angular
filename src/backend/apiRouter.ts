import { Router } from 'express';
import {
    ACTIVITY_METRICS,
    CHART_PALETTE,
    LABELS,
    STATUSES,
    colorForName,
} from './constants';
import { CosmiaApiError, cosmiaApi, isRemoteCosmiaConfigured } from './cosmiaApi';
import * as mailText from './mailText';
import {
    canAssignTickets,
    currentUserId,
    destroySession,
    isSuperAdmin,
    isTokenExpired,
    requireAuth,
    requireSuperAdmin,
    type SessionData,
} from './session';

export const apiRouter = Router();

function getErr(err: unknown): { status: number; message: string } {
    if (err instanceof CosmiaApiError) {
        return { status: err.status, message: err.message };
    }
    if (err instanceof Error) {
        return { status: 500, message: err.message };
    }
    return { status: 500, message: 'Erreur inattendue.' };
}

// ── AUTH ENDPOINTS ────────────────────────────────────────────────────────────

apiRouter.get('/auth/me', (_req, res) => {
    const session = res.locals['session'] as SessionData;
    const authenticated = Boolean(session.cosmia_token && !isTokenExpired(session.cosmia_token));
    if (!authenticated) {
        session.cosmia_token = undefined;
        session.cosmia_user = undefined;
        session.cosmia_role = undefined;
    }
    res.json({
        authenticated,
        user: authenticated ? session.cosmia_user ?? null : null,
        meId: authenticated ? currentUserId(session) : null,
        isSuperAdmin: authenticated ? isSuperAdmin(session) : false,
        canAssign: authenticated ? canAssignTickets(session) : false,
        isDemoMode: !isRemoteCosmiaConfigured(),
        ticketLockUrl: process.env['TICKET_LOCK_URL'] || '',
        ticketLockToken: authenticated ? session.cosmia_token || '' : '',
    });
});

apiRouter.post('/auth/login', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const email = String(req.body?.email ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
        res.status(422).json({ error: 'Veuillez saisir votre adresse e-mail et votre mot de passe.' });
        return;
    }

    try {
        const data = await cosmiaApi.login(email, password);
        session.cosmia_token = data.token;
        session.cosmia_role = data.role;
        session.cosmia_user = {
            id: data.id ?? email,
            name: data.name ?? email,
            email,
            role: data.role ?? 'simple_user',
        };

        res.json({
            ok: true,
            user: session.cosmia_user,
            meId: currentUserId(session),
            isSuperAdmin: isSuperAdmin(session),
            canAssign: canAssignTickets(session),
            ticketLockUrl: process.env['TICKET_LOCK_URL'] || '',
            ticketLockToken: session.cosmia_token || '',
        });
    } catch (err) {
        const raw = err instanceof Error ? err.message : 'Échec de connexion';
        let message = raw;
        if (raw === 'User not found') message = 'Utilisateur introuvable';
        else if (raw === 'Invalid password') message = 'Mot de passe incorrect';
        res.status(401).json({ error: message });
    }
});

apiRouter.post('/auth/logout', (req, res) => {
    destroySession(req, res);
    res.json({ ok: true });
});

// Protect remaining /api routes
apiRouter.use(requireAuth);

function presentTicketCard(t: Record<string, unknown>, userNames: Record<string, string>) {
    let client = String(t['nom_client'] ?? '').replace(/\s*<[^>]*>/g, '').trim();
    if (client === '' || client.toLowerCase() === 'anonyme') {
        client = String(t['original_client_mail'] ?? '').trim() || 'Anonyme';
    }
    const orderRaw = String(t['num_commande'] ?? '').trim();
    const order = ['', 'inconnu', 'unknown'].includes(orderRaw.toLowerCase()) ? null : orderRaw;
    const { date, time } = mailText.formatShortDate(t['created_at'] ? String(t['created_at']) : null);
    const assigneeId = t['user_id'] !== undefined && t['user_id'] !== null && t['user_id'] !== '' ? Number(t['user_id']) : null;
    const assignee = assigneeId ? (userNames[String(assigneeId)] ?? null) : null;

    return {
        id: t['id'] ?? null,
        num: String(t['num_ticket'] ?? ''),
        subject: mailText.decode(String(t['subject_ticket'] ?? '')).trim(),
        client: mailText.decode(client),
        order,
        label: String(t['label'] ?? '').trim(),
        project: t['project_name'] ? String(t['project_name']) : null,
        attention: Boolean(t['need_attention']),
        assignee_id: assigneeId,
        assignee,
        assignee_color: assignee ? colorForName(assignee) : null,
        date,
        time,
    };
}

// ── KANBAN ────────────────────────────────────────────────────────────────────

apiRouter.get('/kanban/init', async (_req, res) => {
    const session = res.locals['session'] as SessionData;
    const token = session.cosmia_token;
    const superAdmin = isSuperAdmin(session);
    const me = currentUserId(session);

    try {
        const [rawProjects, rawUsers, rawUserProj] = await Promise.all([
            cosmiaApi.get('/project', token).catch(() => []),
            cosmiaApi.get('/user', token).catch(() => []),
            !superAdmin && me !== null
                ? cosmiaApi.get(`/user/userproject/${me}`, token).catch(() => ({ result: [] }))
                : Promise.resolve(null),
        ]);

        const projectsList = Array.isArray(rawProjects)
            ? rawProjects
            : Array.isArray((rawProjects as Record<string, unknown>)?.['data'])
              ? ((rawProjects as Record<string, unknown>)['data'] as Array<Record<string, unknown>>)
              : [];

        const usersList = (Array.isArray(rawUsers)
            ? rawUsers
            : Array.isArray((rawUsers as Record<string, unknown>)?.['data'])
              ? ((rawUsers as Record<string, unknown>)['data'] as Array<Record<string, unknown>>)
              : []
        ).sort((a, b) => String(a['name'] ?? '').localeCompare(String(b['name'] ?? ''), 'fr'));

        let allowedProjectIds: string[] | null = null;
        if (!superAdmin) {
            const upArr = Array.isArray((rawUserProj as Record<string, unknown>)?.['result'])
                ? ((rawUserProj as Record<string, unknown>)['result'] as Array<Record<string, unknown>>)
                : [];
            allowedProjectIds = [...new Set(upArr.map((item) => String(item['project_id'])))];
        }

        const visibleProjects =
            allowedProjectIds === null
                ? projectsList
                : projectsList.filter((p) => allowedProjectIds!.includes(String(p['id'])));

        const userNames: Record<string, string> = {};
        const assignableUsers: Array<{ id: number; name: string }> = [];
        for (const u of usersList) {
            const id = Number(u['id']);
            const name = String(u['name'] ?? '');
            userNames[String(id)] = name;
            if (Number(u['treating'] ?? 0) === 1) {
                assignableUsers.push({ id, name });
            }
        }

        res.json({
            projects: visibleProjects,
            users: assignableUsers,
            userNames,
            allowedProjectIds,
            defaultProjectId:
                allowedProjectIds === null
                    ? 'all'
                    : visibleProjects[0]
                      ? String(visibleProjects[0]['id'])
                      : '',
        });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.get('/kanban/tickets', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const token = session.cosmia_token;
    const me = currentUserId(session);
    const statusParam = req.query['status'] ? String(req.query['status']) : null;
    const page = Math.max(1, Number(req.query['page'] ?? 1));
    const perPage = 10;
    const projectId = req.query['project_id'] && req.query['project_id'] !== 'all' ? String(req.query['project_id']) : undefined;
    const labelId = req.query['label_id'] ? String(req.query['label_id']) : undefined;
    const search = req.query['search'] ? String(req.query['search']).trim() : undefined;
    const mine = req.query['mine'] === 'true' || req.query['mine'] === '1';
    const userFilterId = req.query['user_id'] ? String(req.query['user_id']) : undefined;
    const userId = mine ? (me !== null ? String(me) : undefined) : userFilterId;

    const rawUsers = await cosmiaApi.get('/user', token).catch(() => []);
    const usersArr = Array.isArray(rawUsers)
        ? rawUsers
        : Array.isArray((rawUsers as Record<string, unknown>)?.['data'])
          ? ((rawUsers as Record<string, unknown>)['data'] as Array<Record<string, unknown>>)
          : [];
    const userNames: Record<string, string> = {};
    for (const u of usersArr) {
        userNames[String(u['id'])] = String(u['name'] ?? '');
    }

    const statuses = statusParam ? [statusParam] : Object.keys(STATUSES);
    const columns: Record<string, unknown> = {};

    await Promise.all(
        statuses.map(async (st) => {
            try {
                const result = (await cosmiaApi.get('/ticket', token, {
                    page,
                    per_page: perPage,
                    status: st,
                    project_id: projectId,
                    label_id: labelId,
                    search,
                    user_id: userId,
                })) as Record<string, unknown>;

                const rows = Array.isArray(result['data']) ? result['data'] : [];
                columns[st] = {
                    tickets: rows.map((t) => presentTicketCard(t as Record<string, unknown>, userNames)),
                    page: Number(result['current_page'] ?? page),
                    lastPage: Number(result['total_page'] ?? 1),
                    total: Number(result['total_item'] ?? rows.length),
                    error: null,
                };
            } catch (err) {
                const e = getErr(err);
                columns[st] = {
                    tickets: [],
                    page,
                    lastPage: 1,
                    total: 0,
                    error: e.message,
                };
            }
        }),
    );

    res.json({ columns });
});

apiRouter.put('/tickets/:id/status', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const id = String(req.params['id']);
    const status = String(req.body?.status ?? '');
    if (!STATUSES[status]) {
        res.status(422).json({ error: 'Statut invalide.' });
        return;
    }
    try {
        await cosmiaApi.put(`/ticket/${id}`, session.cosmia_token, { status });
        res.json({ ok: true, status });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.put('/tickets/:id/assign', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const id = String(req.params['id']);
    const me = currentUserId(session);
    const requestedUserId = req.body?.user_id !== undefined ? Number(req.body.user_id) : me;

    if (requestedUserId === null) {
        res.status(403).json({ error: 'Utilisateur courant introuvable.' });
        return;
    }
    if (requestedUserId !== me && !canAssignTickets(session)) {
        res.status(403).json({ error: "Vous n'êtes pas autorisé à assigner ce ticket." });
        return;
    }

    try {
        await cosmiaApi.put(`/ticket/${id}`, session.cosmia_token, { user_id: requestedUserId });
        res.json({ ok: true, user_id: requestedUserId });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.get('/distribution', async (_req, res) => {
    const session = res.locals['session'] as SessionData;
    try {
        const data = (await cosmiaApi.get('/ticket/getTicketDistributionSummary/list', session.cosmia_token)) as Record<
            string,
            unknown
        >;
        const rawUsers = Array.isArray(data['users']) ? (data['users'] as Array<Record<string, unknown>>) : [];
        const rows = rawUsers
            .map((u) => {
                const name = String(u['name'] ?? '');
                const en_attente = Number(u['en_attente'] ?? 0);
                const en_cours = Number(u['en_cours'] ?? 0);
                const cloture = Number(u['cloture'] ?? 0);
                const total = Number(u['total'] ?? en_attente + en_cours + cloture);
                return {
                    user_id: Number(u['user_id']),
                    name,
                    color: colorForName(name),
                    en_attente,
                    en_cours,
                    cloture,
                    total,
                };
            })
            .sort((a, b) => b.total - a.total);

        const rawUnassigned = (data['unassigned'] ?? {}) as Record<string, unknown>;
        const unassigned = {
            en_attente: Number(rawUnassigned['en_attente'] ?? 0),
            en_cours: Number(rawUnassigned['en_cours'] ?? 0),
            cloture: Number(rawUnassigned['cloture'] ?? 0),
            total: Number(rawUnassigned['total'] ?? 0),
        };

        const totals = {
            en_attente: rows.reduce((s, r) => s + r.en_attente, 0) + unassigned.en_attente,
            en_cours: rows.reduce((s, r) => s + r.en_cours, 0) + unassigned.en_cours,
            cloture: rows.reduce((s, r) => s + r.cloture, 0) + unassigned.cloture,
        };

        res.json({
            rows,
            unassigned,
            totals,
            grandTotal: totals.en_attente + totals.en_cours + totals.cloture,
        });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

// ── TICKET DETAIL ─────────────────────────────────────────────────────────────

apiRouter.get('/tickets/:id', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const id = String(req.params['id']);

    try {
        const [dataRaw, noteRaw] = await Promise.all([
            cosmiaApi.get(`/ticket/${id}`, session.cosmia_token),
            cosmiaApi.get(`/ticket/getNote/${id}`, session.cosmia_token).catch(() => null),
        ]);

        const data = (dataRaw ?? {}) as Record<string, unknown>;
        const detailsArr = Array.isArray(data['details']) ? (data['details'] as Array<Record<string, unknown>>) : [];
        if (!detailsArr[0]) {
            res.status(404).json({ error: 'Ticket introuvable.' });
            return;
        }

        const detail = { ...detailsArr[0] };
        for (const key of ['subject_ticket', 'nom_client', 'num_commande', 'num_ticket', 'reception_mail', 'original_client_mail', 'to_do']) {
            if (typeof detail[key] === 'string') {
                detail[key] = mailText.decode(detail[key] as string);
            }
        }

        const clientMail = String(detail['original_client_mail'] ?? '');
        const supportMail = String(detail['reception_mail'] ?? '');
        const conv = (data['conversation'] ?? {}) as Record<string, unknown>;
        const rawMessages = Array.isArray(conv['messages']) ? (conv['messages'] as Array<Record<string, unknown>>) : [];

        const messages = rawMessages.map((msg) => {
            const meta = mailText.messageMeta(msg, clientMail, supportMail);
            const presented = mailText.presentMessage(String(msg['message'] ?? ''));
            const rawAtt = Array.isArray(msg['attachements']) ? (msg['attachements'] as Array<Record<string, unknown>>) : [];
            return {
                ...msg,
                meta,
                presented,
                attachments: rawAtt.map(mailText.attachmentInfo),
                plainText: mailText.plainText(String(msg['message'] ?? '')),
            };
        });

        const rawComments = Array.isArray(data['comment']) ? (data['comment'] as Array<Record<string, unknown>>) : [];
        const comments = rawComments.map((c) => ({
            id: c['id'] ?? null,
            ...mailText.presentComment(c),
        }));

        const noteObj = (noteRaw as Record<string, unknown> | null)?.['note'] as Record<string, unknown> | null | undefined;
        const noteContent = typeof noteObj?.['content'] === 'string' ? (noteObj['content'] as string) : '';

        res.json({
            detail,
            messages,
            comments,
            note: noteContent,
            hasNote: noteContent.trim() !== '',
            createdFormatted: mailText.formatDate(detail['created_at'] ? String(detail['created_at']) : null),
        });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/tickets/:id/ignore-client-response', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const id = Number(req.params['id']);
    try {
        await cosmiaApi.post('/ticket/ignoreclientresponse', session.cosmia_token, { ticket_id: id });
        res.json({ ok: true });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/tickets/:id/note', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const id = Number(req.params['id']);
    const content = String(req.body?.content ?? '').trim();
    const hasNote = Boolean(req.body?.hasNote);

    if (mailText.stripTags(content).trim() === '') {
        res.status(422).json({ error: 'La note est vide.' });
        return;
    }

    try {
        if (hasNote) {
            await cosmiaApi.put(`/ticket/updateNote/${id}`, session.cosmia_token, { note: { content } });
        } else {
            await cosmiaApi.post('/ticket/addNote', session.cosmia_token, { ticket_id: id, note: { content } });
        }
        res.json({ ok: true, note: content, hasNote: true });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/tickets/:id/reply', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const id = Number(req.params['id']);
    const replyText = String(req.body?.replyText ?? '').trim();
    const destinataire = String(req.body?.destinataire ?? '').trim();
    const subject = String(req.body?.subject ?? '').trim();
    const cc = Array.isArray(req.body?.cc) ? req.body.cc : [];
    const messagesCount = Number(req.body?.messages_count ?? 0);
    const firstMessageId = req.body?.first_message_id ?? null;

    if (!replyText || !destinataire || !subject) {
        res.status(422).json({ error: 'Le destinataire, l’objet et le message sont obligatoires.' });
        return;
    }

    const body: Record<string, unknown> = {
        ticket_id: id,
        replyText,
        attachements: [],
        destinataire,
        cc,
        subject,
    };

    const endpoint = messagesCount > 0 ? '/ticket/replymail2' : '/ticket/sendNewMail';
    if (messagesCount > 0) {
        body['first_message_id'] = firstMessageId;
    }

    try {
        await cosmiaApi.post(endpoint, session.cosmia_token, body);
        res.json({ ok: true });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/tickets/:id/translate', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const text = String(req.body?.text ?? '');
    const target = String(req.body?.target ?? 'fr');
    try {
        const result = (await cosmiaApi.post('/openai/translateandcorrect', session.cosmia_token, {
            text,
            target,
        })) as Record<string, unknown>;
        const translated = String(result['translated_text'] ?? '');
        res.json({
            translated_text: translated,
            formatted_html: mailText.formatMessage(translated),
        });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/tickets/:id/correct', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const text = String(req.body?.text ?? '');
    try {
        const result = (await cosmiaApi.post('/openai/correct', session.cosmia_token, { text })) as Record<
            string,
            unknown
        >;
        res.json({ corrected_text: String(result['corrected_text'] ?? '') });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/tickets/:id/chatbot', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const conversationChatId = String(req.body?.conversation_chat_id ?? '');
    try {
        const data = (await cosmiaApi.post('/chatbot/getchatmessage', session.cosmia_token, {
            conversation_chat_id: conversationChatId,
        })) as Record<string, unknown>;
        const raw = Array.isArray(data['messages']) ? (data['messages'] as Array<Record<string, unknown>>) : [];
        res.json({
            messages: raw.map((m) => ({
                sender: m['sender'] ?? 'bot',
                html: mailText.formatMessage(String(m['message'] ?? '')),
                date: mailText.formatDate(m['created_at'] ? String(m['created_at']) : null),
            })),
        });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/tickets/:id/group', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const id = Number(req.params['id']);
    try {
        const data = (await cosmiaApi.post('/ticket/getTicketSet', session.cosmia_token, { ticket_id: id }, 60000)) as Record<
            string,
            unknown
        >;
        const raw = Array.isArray(data['tickets']) ? (data['tickets'] as Array<Record<string, unknown>>) : [];
        res.json({
            tickets: raw.map((t) => ({
                id: t['id'],
                num_ticket: t['num_ticket'] ?? `#${t['id']}`,
                subject_ticket: mailText.decode(String(t['subject_ticket'] ?? '')),
                status: t['status'] ?? 'en attente',
                label_id: t['label_id'] ?? null,
                label: t['label'] ?? (t['label_id'] ? LABELS[Number(t['label_id'])] : null),
                num_commande: t['num_commande'] ?? null,
                created_at: mailText.formatDate(t['created_at'] ? String(t['created_at']) : null),
            })),
        });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.put('/tickets/:id/group/close-all', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const id = String(req.params['id']);
    try {
        await cosmiaApi.put('/ticket/closeAllTicketSet', session.cosmia_token, { ticket_id: id });
        res.json({ ok: true });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

// ── DASHBOARD ─────────────────────────────────────────────────────────────────

apiRouter.get('/dashboard/projects', requireSuperAdmin, async (_req, res) => {
    const session = res.locals['session'] as SessionData;
    const token = session.cosmia_token;
    try {
        const rawProjects = await cosmiaApi.get('/project', token);
        const list = Array.isArray(rawProjects)
            ? rawProjects
            : Array.isArray((rawProjects as Record<string, unknown>)?.['data'])
              ? ((rawProjects as Record<string, unknown>)['data'] as Array<Record<string, unknown>>)
              : [];

        const enriched = await Promise.all(
            list.map(async (p) => {
                const pid = String(p['id']);
                const [pending, progress, closed] = await Promise.all([
                    cosmiaApi.get('/ticket', token, { project_id: pid, status: 'en attente', per_page: 1 }).catch(() => ({ total_item: 0 })),
                    cosmiaApi.get('/ticket', token, { project_id: pid, status: 'en cours', per_page: 1 }).catch(() => ({ total_item: 0 })),
                    cosmiaApi.get('/ticket', token, { project_id: pid, status: 'cloture', per_page: 1 }).catch(() => ({ total_item: 0 })),
                ]);
                const en_attente = Number((pending as Record<string, unknown>)['total_item'] ?? 0);
                const en_cours = Number((progress as Record<string, unknown>)['total_item'] ?? 0);
                const cloture = Number((closed as Record<string, unknown>)['total_item'] ?? 0);
                return {
                    id: p['id'],
                    name: p['name'] ?? `Projet #${p['id']}`,
                    en_attente,
                    en_cours,
                    cloture,
                    total: en_attente + en_cours + cloture,
                };
            }),
        );

        res.json({ projects: enriched });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/dashboard/tickets-summary', requireSuperAdmin, async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const range = Number(req.body?.range ?? 14);
    const status = String(req.body?.status ?? 'all');
    try {
        const response = (await cosmiaApi.post('/dash/getticketsummary', session.cosmia_token, {
            range,
            status: status === 'all' ? undefined : status,
        })) as Record<string, unknown>;
        const details = (Array.isArray(response['details']) ? response['details'] : []) as Array<Record<string, unknown>>;
        const sorted = [...details].sort((a, b) => String(a['date'] ?? '').localeCompare(String(b['date'] ?? '')));
        const labels = sorted.map((r) => String(r['date'] ?? '').slice(5).split('-').reverse().join('/'));
        const values = sorted.map((r) => Number(r['count'] ?? r['nb'] ?? 0));
        const total = values.reduce((a, b) => a + b, 0);
        res.json({ labels, values, total });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/dashboard/partition-summary', requireSuperAdmin, async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const projectId = String(req.body?.project_id ?? 'all');
    try {
        const response = (await cosmiaApi.post('/dash/getTicketPartitionSummary', session.cosmia_token, {
            month: 'all',
            year: 'all',
            project_id: projectId,
        })) as Record<string, unknown>;
        const details = (Array.isArray(response['details']) ? response['details'] : []) as Array<Record<string, unknown>>;
        const sorted = [...details].sort((a, b) => String(a['date'] ?? '').localeCompare(String(b['date'] ?? '')));
        const keys = sorted[0] ? Object.keys(sorted[0]).filter((k) => k !== 'date') : [];
        const series = keys.map((key, idx) => ({
            name: LABELS[Number(key)] ?? key,
            color: CHART_PALETTE[idx % CHART_PALETTE.length],
            data: sorted.map((r) => Number(r[key] ?? 0)),
        }));
        const labels = sorted.map((r) => String(r['date'] ?? '').slice(5).split('-').reverse().join('/'));
        const total = series.reduce((sum, s) => sum + s.data.reduce((a, b) => a + b, 0), 0);
        res.json({ chart: { labels, series }, total });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/dashboard/donut-summary', requireSuperAdmin, async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const month = String(req.body?.month ?? 'all');
    const year = String(req.body?.year ?? 'all');
    const projectId = req.body?.project_id === 'all' ? null : req.body?.project_id;
    try {
        const response = (await cosmiaApi.post('/dash/getdonutSummary', session.cosmia_token, {
            month,
            year,
            project_id: projectId,
        })) as Record<string, unknown>;
        const details = (Array.isArray(response['details']) ? response['details'] : []) as Array<Record<string, unknown>>;
        const sorted = [...details].sort((a, b) => Number(b['nb'] ?? 0) - Number(a['nb'] ?? 0));
        const labels = sorted.map((d) => String(d['label_name'] ?? '-'));
        const values = sorted.map((d) => Number(d['nb'] ?? 0));
        const colors = labels.map((_, idx) => CHART_PALETTE[idx % CHART_PALETTE.length]);
        const total = values.reduce((a, b) => a + b, 0);
        res.json({ chart: { labels, values, colors }, total });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/dashboard/user-activity-chart', requireSuperAdmin, async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const month = String(req.body?.month ?? 'all');
    const year = String(req.body?.year ?? 'all');
    try {
        const response = (await cosmiaApi.post('/dash/getuseractivitysummary', session.cosmia_token, {
            month,
            year,
        })) as Record<string, unknown>;
        const details = (Array.isArray(response['details']) ? response['details'] : []) as Array<Record<string, unknown>>;
        const dates = [...new Set(details.map((d) => String(d['date'] ?? '')))].sort();
        const userNames = [...new Set(details.map((d) => String(d['user_name'] ?? 'Agent')))].sort();
        const series = userNames.map((name, idx) => ({
            name,
            color: CHART_PALETTE[idx % CHART_PALETTE.length],
            data: dates.map((dt) => {
                const hit = details.find((d) => String(d['date']) === dt && String(d['user_name']) === name);
                return Number(hit?.['total_action'] ?? 0);
            }),
        }));
        const labels = dates.map((dt) => dt.slice(5).split('-').reverse().join('/'));
        res.json({ chart: { labels, series }, empty: details.length === 0 });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/dashboard/user-activity-table', requireSuperAdmin, async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const dateStart = String(req.body?.dateStart ?? '');
    const dateEnd = String(req.body?.dateEnd ?? '');
    try {
        const response = (await cosmiaApi.post('/dash/getuseractivitysummary2', session.cosmia_token, {
            date_start: dateStart,
            date_end: dateEnd,
        })) as Record<string, unknown>;
        const details = (Array.isArray(response['details']) ? response['details'] : []) as Array<Record<string, unknown>>;
        const agents = [...new Set(details.map((d) => String(d['user_name'] ?? 'Agent')))].sort();
        const dates = [...new Set(details.map((d) => String(d['date'] ?? '')))].sort().reverse();

        const totals = new Array(agents.length * ACTIVITY_METRICS.length).fill(0);
        const rows = dates.map((dt) => {
            const d = new Date(dt);
            const day = String(d.getDate()).padStart(2, '0');
            const month = d.toLocaleDateString('fr-FR', { month: 'short' });
            const cells: number[] = [];
            let active = false;
            agents.forEach((agent, ai) => {
                const hit = details.find((row) => String(row['date']) === dt && String(row['user_name']) === agent);
                ACTIVITY_METRICS.forEach((m, mi) => {
                    const val = Number(hit?.[m.key] ?? 0);
                    if (val > 0) active = true;
                    cells.push(val);
                    totals[ai * ACTIVITY_METRICS.length + mi] += val;
                });
            });
            return { date: dt, day, month, active, cells };
        });

        res.json({ agents, rows, totals });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

// ── REDUNDANT TICKETS ─────────────────────────────────────────────────────────

apiRouter.get('/redundant-tickets', async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const page = Math.max(1, Number(req.query['page'] ?? 1));
    const perPage = Math.max(1, Number(req.query['perPage'] ?? 10));
    try {
        const response = (await cosmiaApi.post('/ticket/getRedondantTicket', session.cosmia_token, {
            status: req.query['status'] ?? 'all',
            date_range: Number(req.query['dateRange'] ?? 1),
        })) as Record<string, unknown>;
        const all = Array.isArray(response['data']) ? (response['data'] as Array<Record<string, unknown>>) : [];
        const total = all.length;
        const totalPages = Math.max(1, Math.ceil(total / perPage));
        const start = (page - 1) * perPage;
        res.json({
            rows: all.slice(start, start + perPage),
            total,
            page,
            perPage,
            totalPages,
        });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

// ── USERS MANAGEMENT ──────────────────────────────────────────────────────────

apiRouter.get('/users', requireSuperAdmin, async (_req, res) => {
    const session = res.locals['session'] as SessionData;
    const token = session.cosmia_token;
    try {
        const rawUsers = await cosmiaApi.get('/user', token);
        const list = Array.isArray(rawUsers)
            ? rawUsers
            : Array.isArray((rawUsers as Record<string, unknown>)?.['data'])
              ? ((rawUsers as Record<string, unknown>)['data'] as Array<Record<string, unknown>>)
              : [];

        const rows = await Promise.all(
            list.map(async (u) => {
                const uid = u['id'];
                const upRes = await cosmiaApi.get(`/user/userproject/${uid}`, token).catch(() => null);
                const result = Array.isArray((upRes as Record<string, unknown> | null)?.['result'])
                    ? ((upRes as Record<string, unknown>)['result'] as Array<Record<string, unknown>>)
                    : null;
                const role = String(u['role'] ?? '');
                return {
                    id: uid,
                    name: String(u['name'] ?? ''),
                    email: String(u['email'] ?? ''),
                    is_admin: role === 'super_admin',
                    role_label: role === 'super_admin' ? 'Super admin' : 'Utilisateur',
                    treating: Boolean(u['treating']),
                    projects: result
                        ? result.map((item) => ({
                              id: item['project_id'],
                              name: item['project_name'] ?? `Projet #${item['project_id']}`,
                          }))
                        : null,
                };
            }),
        );

        res.json({ rows });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/users', requireSuperAdmin, async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const token = session.cosmia_token;
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const role = req.body?.role === 'super_admin' ? 'super_admin' : 'simple_user';
    const projectIds = Array.isArray(req.body?.project_ids) ? req.body.project_ids.map(String) : [];

    if (!name || !email) {
        res.status(422).json({ error: 'Le nom et l’adresse e-mail sont obligatoires.' });
        return;
    }

    try {
        const created = (await cosmiaApi.post('/user', token, { name, email, role })) as Record<string, unknown>;
        const userId = created['id'] ?? (created['data'] as Record<string, unknown> | undefined)?.['id'];
        if (userId && projectIds.length > 0) {
            for (const pid of projectIds) {
                await cosmiaApi.post('/user/userproject', token, { user_id: userId, project_id: pid });
            }
        }
        res.json({ ok: true, id: userId });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.get('/users/:id', requireSuperAdmin, async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const token = session.cosmia_token;
    const id = String(req.params['id']);
    try {
        const [userRaw, projectsRaw, assignRaw] = await Promise.all([
            cosmiaApi.get(`/user/${id}`, token),
            cosmiaApi.get('/project', token).catch(() => []),
            cosmiaApi.get(`/user/userproject/${id}`, token).catch(() => ({ result: [] })),
        ]);
        const projectsList = Array.isArray(projectsRaw)
            ? projectsRaw
            : Array.isArray((projectsRaw as Record<string, unknown>)?.['data'])
              ? ((projectsRaw as Record<string, unknown>)['data'] as Array<Record<string, unknown>>)
              : [];
        const assignList = Array.isArray((assignRaw as Record<string, unknown>)?.['result'])
            ? ((assignRaw as Record<string, unknown>)['result'] as Array<Record<string, unknown>>)
            : [];

        res.json({
            user: userRaw,
            projects: projectsList,
            assignments: assignList.map((item) => ({
                user_project_id: item['user_project_id'],
                project_id: item['project_id'],
                name: item['project_name'] ?? `Projet #${item['project_id']}`,
            })),
        });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.put('/users/:id', requireSuperAdmin, async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const id = String(req.params['id']);
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const role = req.body?.role === 'super_admin' ? 'super_admin' : 'simple_user';

    if (!name || !email) {
        res.status(422).json({ error: 'Le nom et l’adresse e-mail sont obligatoires.' });
        return;
    }

    try {
        await cosmiaApi.put(`/user/${id}`, session.cosmia_token, { name, email, role });
        res.json({ ok: true });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.post('/users/:id/projects', requireSuperAdmin, async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const id = String(req.params['id']);
    const projectId = String(req.body?.project_id ?? '');
    if (!projectId) {
        res.status(422).json({ error: 'Sélectionnez un projet valide.' });
        return;
    }
    try {
        await cosmiaApi.post('/user/userproject', session.cosmia_token, {
            user_id: Number(id),
            project_id: projectId,
        });
        res.json({ ok: true });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});

apiRouter.delete('/users/:id/projects/:userProjectId', requireSuperAdmin, async (req, res) => {
    const session = res.locals['session'] as SessionData;
    const upId = String(req.params['userProjectId']);
    try {
        await cosmiaApi.delete(`/user/userproject/${upId}`, session.cosmia_token);
        res.json({ ok: true });
    } catch (err) {
        const e = getErr(err);
        res.status(e.status).json({ error: e.message });
    }
});
