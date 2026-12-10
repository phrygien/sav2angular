import { LABELS } from './constants';
import { createMockJwt } from './session';

export interface MockProject {
    id: number;
    name: string;
}

export interface MockUser {
    id: number;
    name: string;
    email: string;
    password: string;
    role: 'super_admin' | 'simple_user';
    treating: number;
}

export interface MockUserProject {
    user_project_id: number;
    user_id: number;
    project_id: number;
    project_name: string;
}

export interface MockTicketMessage {
    id: number;
    message_id: string;
    from: string;
    to: string;
    subject: string;
    date: string;
    message: string;
    attachements?: Array<{ filename: string; mimeType: string; size: number; url?: string }>;
}

export interface MockTicketComment {
    id: number;
    comment: string;
    created_at: string;
}

export interface MockTicket {
    id: number;
    num_ticket: string;
    subject_ticket: string;
    nom_client: string;
    original_client_mail: string;
    reception_mail: string;
    num_commande: string;
    status: 'en attente' | 'en cours' | 'cloture';
    label_id: number;
    label: string;
    project_id: number;
    project_name: string;
    user_id: number | null;
    need_attention: boolean;
    created_at: string;
    to_do: string;
    conversation_chat_id: string | null;
    messages: MockTicketMessage[];
    comments: MockTicketComment[];
    note: string | null;
    chatbot: Array<{ sender: 'user' | 'bot'; message: string; created_at: string }>;
}

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
const daysAgo = (d: number) => new Date(now - d * 86400 * 1000).toISOString();

const projects: MockProject[] = [
    { id: 1, name: 'CosmIA Shop' },
    { id: 2, name: 'DigiParf' },
    { id: 3, name: 'BioGlow Paris' },
];

let nextUserId = 5;
const users: MockUser[] = [
    { id: 1, name: 'Camille Laurent', email: 'admin@cosmia.fr', password: 'password', role: 'super_admin', treating: 1 },
    { id: 2, name: 'Lucas Martin', email: 'lucas@cosmia.fr', password: 'password', role: 'simple_user', treating: 1 },
    { id: 3, name: 'Sofia Benali', email: 'sofia@cosmia.fr', password: 'password', role: 'simple_user', treating: 1 },
    { id: 4, name: 'Thomas Girard', email: 'thomas@cosmia.fr', password: 'password', role: 'simple_user', treating: 0 },
];

let nextUserProjectId = 6;
const userProjects: MockUserProject[] = [
    { user_project_id: 1, user_id: 2, project_id: 1, project_name: 'CosmIA Shop' },
    { user_project_id: 2, user_id: 2, project_id: 2, project_name: 'DigiParf' },
    { user_project_id: 3, user_id: 3, project_id: 1, project_name: 'CosmIA Shop' },
    { user_project_id: 4, user_id: 3, project_id: 3, project_name: 'BioGlow Paris' },
    { user_project_id: 5, user_id: 4, project_id: 2, project_name: 'DigiParf' },
];

const tickets: MockTicket[] = [
    {
        id: 1001,
        num_ticket: 'SAV-2026-1001',
        subject_ticket: 'Colis indiqué livré mais non reçu',
        nom_client: 'Eva Delem',
        original_client_mail: 'eva.delem@exemple.fr',
        reception_mail: 'sav@cosmia-shop.fr',
        num_commande: 'CMD-84920',
        status: 'en attente',
        label_id: 2,
        label: LABELS[2],
        project_id: 1,
        project_name: 'CosmIA Shop',
        user_id: null,
        need_attention: true,
        created_at: hoursAgo(2),
        to_do: 'Vérifier le suivi Colissimo\nDemander une attestation sur l’honneur si nécessaire',
        conversation_chat_id: 'chat-1001',
        note: '<p>Client fidèle — vérifier auprès du point relais avant réexpédition.</p>',
        chatbot: [
            { sender: 'user', message: 'Bonjour, mon colis CMD-84920 est marqué livré mais je n’ai rien reçu.', created_at: hoursAgo(3) },
            { sender: 'bot', message: 'Bonjour Eva ! Je transmets votre demande à un conseiller SAV qui va vérifier le suivi.', created_at: hoursAgo(2.9) },
        ],
        messages: [
            {
                id: 1,
                message_id: '<msg-1001-1@exemple.fr>',
                from: 'Eva Delem <eva.delem@exemple.fr>',
                to: 'SAV CosmIA <sav@cosmia-shop.fr>',
                subject: 'Colis indiqué livré mais non reçu - CMD-84920',
                date: hoursAgo(2),
                message: 'Bonjour,\n\nLe suivi indique que mon colis CMD-84920 a été livré hier après-midi dans ma boîte aux lettres, mais je n’ai rien trouvé.\nPouvez-vous ouvrir une enquête auprès du transporteur ?\n\nCordialement,\nEva Delem',
            },
        ],
        comments: [
            { id: 1, comment: '[etat] Ticket créé avec le statut En attente', created_at: hoursAgo(2) },
        ],
    },
    {
        id: 1002,
        num_ticket: 'SAV-2026-1002',
        subject_ticket: 'Demande de retour et remboursement sérum',
        nom_client: 'Marc Lefèvre',
        original_client_mail: 'marc.lefevre@mail.fr',
        reception_mail: 'sav@bioglow.fr',
        num_commande: 'CMD-84915',
        status: 'en attente',
        label_id: 6,
        label: LABELS[6],
        project_id: 3,
        project_name: 'BioGlow Paris',
        user_id: 3,
        need_attention: false,
        created_at: hoursAgo(5),
        to_do: 'Générer une étiquette retour prépayée\nConfirmer le délai de remboursement sous 5 jours',
        conversation_chat_id: null,
        note: null,
        chatbot: [],
        messages: [
            {
                id: 2,
                message_id: '<msg-1002-1@mail.fr>',
                from: 'Marc Lefèvre <marc.lefevre@mail.fr>',
                to: 'BioGlow SAV <sav@bioglow.fr>',
                subject: 'Demande de rétractation commande CMD-84915',
                date: hoursAgo(5),
                message: 'Bonjour,\n\nJe souhaite exercer mon droit de rétractation sur le sérum commandé la semaine dernière (emballage intact).\nMerci de m’envoyer l’étiquette retour.\n\nBien cordialement,\nMarc',
            },
        ],
        comments: [
            { id: 2, comment: '[etat] Ticket créé avec le statut En attente', created_at: hoursAgo(5) },
            { id: 3, comment: '[action] Assigné à Sofia Benali', created_at: hoursAgo(4) },
        ],
    },
    {
        id: 1003,
        num_ticket: 'SAV-2026-1003',
        subject_ticket: 'Changement adresse de livraison urgent',
        nom_client: 'Julie Bernard',
        original_client_mail: 'julie.b@outlook.fr',
        reception_mail: 'sav@digiparf.fr',
        num_commande: 'CMD-84931',
        status: 'en attente',
        label_id: 10,
        label: LABELS[10],
        project_id: 2,
        project_name: 'DigiParf',
        user_id: 2,
        need_attention: true,
        created_at: hoursAgo(1),
        to_do: 'Modifier l’adresse sur le bon de préparation avant l’expédition de 16h',
        conversation_chat_id: null,
        note: '<p>Nouvelle adresse : 18 rue Victor Hugo, 69002 Lyon.</p>',
        chatbot: [],
        messages: [
            {
                id: 3,
                message_id: '<msg-1003-1@outlook.fr>',
                from: 'Julie Bernard <julie.b@outlook.fr>',
                to: 'DigiParf <sav@digiparf.fr>',
                subject: 'Modification adresse CMD-84931',
                date: hoursAgo(1),
                message: 'Bonjour,\n\nJe viens de passer commande et j’ai indiqué mon ancienne adresse par erreur. Pouvez-vous livrer au 18 rue Victor Hugo, 69002 Lyon ?\n\nMerci beaucoup !',
            },
        ],
        comments: [
            { id: 4, comment: '[etat] Ticket créé avec le statut En attente', created_at: hoursAgo(1) },
        ],
    },
    {
        id: 1004,
        num_ticket: 'SAV-2026-1004',
        subject_ticket: 'Erreur dans mon colis : mauvais parfum reçu',
        nom_client: 'Nadia Khelifi',
        original_client_mail: 'nadia.k@gmail.com',
        reception_mail: 'sav@digiparf.fr',
        num_commande: 'CMD-84888',
        status: 'en cours',
        label_id: 11,
        label: LABELS[11],
        project_id: 2,
        project_name: 'DigiParf',
        user_id: 2,
        need_attention: true,
        created_at: hoursAgo(14),
        to_do: 'Vérifier la photo du lot reçu\nEnvoyer le bon flacon + bon de retour',
        conversation_chat_id: 'chat-1004',
        note: '<p>Photo reçue : lot #DP-992 au lieu de #DP-410. Préparer échange.</p>',
        chatbot: [
            { sender: 'user', message: 'J’ai reçu le mauvais parfum dans ma commande CMD-84888.', created_at: hoursAgo(15) },
            { sender: 'bot', message: 'Désolé pour cette inversion ! Pouvez-vous joindre une photo du produit reçu ?', created_at: hoursAgo(14.8) },
        ],
        messages: [
            {
                id: 4,
                message_id: '<msg-1004-1@gmail.com>',
                from: 'Nadia Khelifi <nadia.k@gmail.com>',
                to: 'DigiParf SAV <sav@digiparf.fr>',
                subject: 'Inversion produit commande CMD-84888',
                date: hoursAgo(14),
                message: 'Bonjour,\n\nJ’ai commandé l’eau de parfum Ambre Noir 50ml mais j’ai reçu Jasmin Blanc.\nVous trouverez la photo du flacon en pièce jointe.',
                attachements: [
                    { filename: 'photo_flacon_recu.jpg', mimeType: 'image/jpeg', size: 248320, url: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=600' },
                ],
            },
            {
                id: 5,
                message_id: '<msg-1004-2@digiparf.fr>',
                from: 'Lucas Martin <sav@digiparf.fr>',
                to: 'Nadia Khelifi <nadia.k@gmail.com>',
                subject: 'Re: Inversion produit commande CMD-84888',
                date: hoursAgo(10),
                message: 'Bonjour Nadia,\n\nNous sommes sincèrement désolés pour cette erreur logistique. Nous préparons immédiatement la réexpédition de votre parfum Ambre Noir.\n\nCordialement,\nLucas — Service Client DigiParf',
            },
        ],
        comments: [
            { id: 5, comment: '[etat] Ticket passé en statut En cours', created_at: hoursAgo(10) },
            { id: 6, comment: '[action] Réponse envoyée au client par Lucas Martin', created_at: hoursAgo(10) },
        ],
    },
    {
        id: 1005,
        num_ticket: 'SAV-2026-1005',
        subject_ticket: 'Flacon cassé à la réception',
        nom_client: 'Antoine Moreau',
        original_client_mail: 'a.moreau@free.fr',
        reception_mail: 'sav@cosmia-shop.fr',
        num_commande: 'CMD-84850',
        status: 'en cours',
        label_id: 5,
        label: LABELS[5],
        project_id: 1,
        project_name: 'CosmIA Shop',
        user_id: 1,
        need_attention: false,
        created_at: daysAgo(1),
        to_do: 'Valider le renvoi gratuit\nTransmettre la photo à l’équipe entrepôt',
        conversation_chat_id: null,
        note: null,
        chatbot: [],
        messages: [
            {
                id: 6,
                message_id: '<msg-1005-1@free.fr>',
                from: 'Antoine Moreau <a.moreau@free.fr>',
                to: 'CosmIA Shop <sav@cosmia-shop.fr>',
                subject: 'Produit endommagé CMD-84850',
                date: daysAgo(1),
                message: 'Bonjour,\n\nLe flacon est arrivé fissuré malgré le papier bulle. Est-il possible d’avoir un remplacement ?',
            },
        ],
        comments: [
            { id: 7, comment: '[etat] Ticket passé en statut En cours', created_at: hoursAgo(18) },
        ],
    },
    {
        id: 1006,
        num_ticket: 'SAV-2026-1006',
        subject_ticket: 'Demande de facture PDF avec TVA',
        nom_client: 'Claire Petit',
        original_client_mail: 'claire.petit@agence.fr',
        reception_mail: 'sav@cosmia-shop.fr',
        num_commande: 'CMD-84712',
        status: 'cloture',
        label_id: 4,
        label: LABELS[4],
        project_id: 1,
        project_name: 'CosmIA Shop',
        user_id: 1,
        need_attention: false,
        created_at: daysAgo(2),
        to_do: '',
        conversation_chat_id: null,
        note: '<p>Facture envoyée et confirmée par la cliente.</p>',
        chatbot: [],
        messages: [
            {
                id: 7,
                message_id: '<msg-1006-1@agence.fr>',
                from: 'Claire Petit <claire.petit@agence.fr>',
                to: 'CosmIA Shop <sav@cosmia-shop.fr>',
                subject: 'Facture commande CMD-84712',
                date: daysAgo(2),
                message: 'Bonjour, pourriez-vous m’envoyer la facture avec TVA de ma commande CMD-84712 ?',
            },
            {
                id: 8,
                message_id: '<msg-1006-2@cosmia-shop.fr>',
                from: 'Camille Laurent <sav@cosmia-shop.fr>',
                to: 'Claire Petit <claire.petit@agence.fr>',
                subject: 'Re: Facture commande CMD-84712',
                date: daysAgo(2),
                message: 'Bonjour Claire,\n\nVoici votre facture en pièce jointe.\n\nBien à vous,\nCamille',
            },
        ],
        comments: [
            { id: 8, comment: '[action] Facture envoyée par Camille Laurent', created_at: daysAgo(2) },
            { id: 9, comment: '[etat] Ticket clôturé', created_at: daysAgo(2) },
        ],
    },
    {
        id: 1007,
        num_ticket: 'SAV-2026-1007',
        subject_ticket: 'Où en est ma commande CMD-84905 ?',
        nom_client: 'Pauline Roux',
        original_client_mail: 'pauline.roux@yahoo.fr',
        reception_mail: 'sav@bioglow.fr',
        num_commande: 'CMD-84905',
        status: 'en attente',
        label_id: 1,
        label: LABELS[1],
        project_id: 3,
        project_name: 'BioGlow Paris',
        user_id: null,
        need_attention: false,
        created_at: hoursAgo(7),
        to_do: 'Communiquer le lien de suivi transporteur',
        conversation_chat_id: null,
        note: null,
        chatbot: [],
        messages: [
            {
                id: 9,
                message_id: '<msg-1007-1@yahoo.fr>',
                from: 'Pauline Roux <pauline.roux@yahoo.fr>',
                to: 'BioGlow <sav@bioglow.fr>',
                subject: 'Suivi commande CMD-84905',
                date: hoursAgo(7),
                message: 'Bonjour, je n’ai pas encore reçu le lien de suivi pour ma commande passée il y a 3 jours.',
            },
        ],
        comments: [{ id: 10, comment: '[etat] Ticket créé avec le statut En attente', created_at: hoursAgo(7) }],
    },
    {
        id: 1008,
        num_ticket: 'SAV-2026-1008',
        subject_ticket: 'Relance : Colis indiqué livré mais non reçu',
        nom_client: 'Eva Delem',
        original_client_mail: 'eva.delem@exemple.fr',
        reception_mail: 'sav@cosmia-shop.fr',
        num_commande: 'CMD-84920',
        status: 'en attente',
        label_id: 2,
        label: LABELS[2],
        project_id: 1,
        project_name: 'CosmIA Shop',
        user_id: 2,
        need_attention: false,
        created_at: hoursAgo(1.5),
        to_do: 'Regrouper avec le ticket SAV-2026-1001',
        conversation_chat_id: null,
        note: null,
        chatbot: [],
        messages: [
            {
                id: 10,
                message_id: '<msg-1008-1@exemple.fr>',
                from: 'Eva Delem <eva.delem@exemple.fr>',
                to: 'CosmIA Shop <sav@cosmia-shop.fr>',
                subject: 'Relance colis non reçu CMD-84920',
                date: hoursAgo(1.5),
                message: 'Bonjour, je me permets de vous relancer concernant ma commande CMD-84920.',
            },
        ],
        comments: [{ id: 11, comment: '[etat] Ticket créé avec le statut En attente', created_at: hoursAgo(1.5) }],
    },
    {
        id: 1009,
        num_ticket: 'SAV-2026-1009',
        subject_ticket: 'Double prélèvement constaté sur ma carte',
        nom_client: 'Hugo Chevalier',
        original_client_mail: 'hugo.c@proton.me',
        reception_mail: 'sav@digiparf.fr',
        num_commande: 'CMD-84866',
        status: 'en cours',
        label_id: 3,
        label: LABELS[3],
        project_id: 2,
        project_name: 'DigiParf',
        user_id: 1,
        need_attention: true,
        created_at: daysAgo(1),
        to_do: 'Vérifier les transactions Stripe\nRembourser la transaction en doublon',
        conversation_chat_id: null,
        note: null,
        chatbot: [],
        messages: [
            {
                id: 11,
                message_id: '<msg-1009-1@proton.me>',
                from: 'Hugo Chevalier <hugo.c@proton.me>',
                to: 'DigiParf <sav@digiparf.fr>',
                subject: 'Double débit CMD-84866',
                date: daysAgo(1),
                message: 'Bonjour, j’ai été débité deux fois de 64,90 € pour la même commande CMD-84866.',
            },
        ],
        comments: [{ id: 12, comment: '[etat] Ticket passé en statut En cours', created_at: hoursAgo(20) }],
    },
    {
        id: 1010,
        num_ticket: 'SAV-2026-1010',
        subject_ticket: 'Retour coffret découverte non ouvert',
        nom_client: 'Sébastien Faure',
        original_client_mail: 's.faure@orange.fr',
        reception_mail: 'sav@digiparf.fr',
        num_commande: 'CMD-84799',
        status: 'cloture',
        label_id: 6,
        label: LABELS[6],
        project_id: 2,
        project_name: 'DigiParf',
        user_id: 2,
        need_attention: false,
        created_at: daysAgo(4),
        to_do: '',
        conversation_chat_id: null,
        note: null,
        chatbot: [],
        messages: [
            {
                id: 12,
                message_id: '<msg-1010-1@orange.fr>',
                from: 'Sébastien Faure <s.faure@orange.fr>',
                to: 'DigiParf <sav@digiparf.fr>',
                subject: 'Retour coffret CMD-84799',
                date: daysAgo(4),
                message: 'Bonjour, je souhaite retourner le coffret non ouvert et obtenir un remboursement.',
            },
        ],
        comments: [{ id: 13, comment: '[etat] Ticket clôturé suite au remboursement', created_at: daysAgo(3) }],
    },
    {
        id: 1011,
        num_ticket: 'SAV-2026-1011',
        subject_ticket: 'Modifier le code interphone sur ma livraison',
        nom_client: 'Léa Fontaine',
        original_client_mail: 'lea.fontaine@gmail.com',
        reception_mail: 'sav@bioglow.fr',
        num_commande: 'CMD-84919',
        status: 'en cours',
        label_id: 10,
        label: LABELS[10],
        project_id: 3,
        project_name: 'BioGlow Paris',
        user_id: 3,
        need_attention: false,
        created_at: hoursAgo(9),
        to_do: 'Transmettre le code B4821 au transporteur',
        conversation_chat_id: null,
        note: null,
        chatbot: [],
        messages: [
            {
                id: 13,
                message_id: '<msg-1011-1@gmail.com>',
                from: 'Léa Fontaine <lea.fontaine@gmail.com>',
                to: 'BioGlow <sav@bioglow.fr>',
                subject: 'Précision adresse CMD-84919',
                date: hoursAgo(9),
                message: 'Bonjour, pouvez-vous ajouter le code interphone B4821 à mon adresse de livraison ?',
            },
        ],
        comments: [{ id: 14, comment: '[etat] Ticket passé en statut En cours', created_at: hoursAgo(8) }],
    },
    {
        id: 1012,
        num_ticket: 'SAV-2026-1012',
        subject_ticket: 'Colis reçu avec un produit inversé',
        nom_client: 'Manon Dupuis',
        original_client_mail: 'manon.d@icloud.com',
        reception_mail: 'sav@cosmia-shop.fr',
        num_commande: 'CMD-84911',
        status: 'en attente',
        label_id: 11,
        label: LABELS[11],
        project_id: 1,
        project_name: 'CosmIA Shop',
        user_id: null,
        need_attention: true,
        created_at: hoursAgo(3),
        to_do: 'Vérifier le bon de préparation\nEnvoyer l’article manquant',
        conversation_chat_id: null,
        note: null,
        chatbot: [],
        messages: [
            {
                id: 14,
                message_id: '<msg-1012-1@icloud.com>',
                from: 'Manon Dupuis <manon.d@icloud.com>',
                to: 'CosmIA Shop <sav@cosmia-shop.fr>',
                subject: 'Erreur article CMD-84911',
                date: hoursAgo(3),
                message: 'Bonjour, j’ai reçu une crème hydratante à la place de la lotion tonique commandée.',
            },
        ],
        comments: [{ id: 15, comment: '[etat] Ticket créé avec le statut En attente', created_at: hoursAgo(3) }],
    },
];

let nextCommentId = 100;
let nextMessageId = 100;

export function findUserByEmail(email: string): MockUser | undefined {
    return users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
}

export function loginMock(email: string, password: string) {
    const user = findUserByEmail(email);
    if (!user) {
        throw new Error('User not found');
    }
    if (!password || (password !== user.password && password !== 'cosmia')) {
        throw new Error('Invalid password');
    }
    const token = createMockJwt({ id: user.id, email: user.email, name: user.name, role: user.role });
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        token,
    };
}

export function handleMockRequest(
    method: string,
    path: string,
    options: { query?: Record<string, unknown>; body?: Record<string, unknown> } = {},
): unknown {
    const cleanPath = path.replace(/^\/+/, '');
    const query = options.query ?? {};
    const body = options.body ?? {};

    if (method === 'GET' && cleanPath === 'project') {
        return projects;
    }

    if (method === 'GET' && cleanPath === 'user') {
        return users.map(({ password: _p, ...u }) => u);
    }

    if (method === 'POST' && cleanPath === 'user') {
        const created: MockUser = {
            id: nextUserId++,
            name: String(body.name ?? ''),
            email: String(body.email ?? ''),
            password: String(body.password ?? 'password'),
            role: body.role === 'super_admin' ? 'super_admin' : 'simple_user',
            treating: 1,
        };
        users.push(created);
        return created;
    }

    const userMatch = cleanPath.match(/^user\/(\d+)$/);
    if (userMatch) {
        const uid = Number(userMatch[1]);
        const user = users.find((u) => u.id === uid);
        if (!user) throw new Error('Utilisateur introuvable');
        if (method === 'GET') {
            const { password: _p, ...rest } = user;
            return rest;
        }
        if (method === 'PUT') {
            if (body.name) user.name = String(body.name);
            if (body.email) user.email = String(body.email);
            if (body.role) user.role = body.role === 'super_admin' ? 'super_admin' : 'simple_user';
            return { ok: true };
        }
    }

    const userProjGetMatch = cleanPath.match(/^user\/userproject\/(\d+)$/);
    if (method === 'GET' && userProjGetMatch) {
        const uid = Number(userProjGetMatch[1]);
        return { result: userProjects.filter((up) => up.user_id === uid) };
    }
    if (method === 'POST' && cleanPath === 'user/userproject') {
        const uid = Number(body.user_id);
        const pid = Number(body.project_id);
        const proj = projects.find((p) => p.id === pid);
        const entry: MockUserProject = {
            user_project_id: nextUserProjectId++,
            user_id: uid,
            project_id: pid,
            project_name: proj?.name ?? `Projet #${pid}`,
        };
        userProjects.push(entry);
        return { ok: true, result: entry };
    }
    const userProjDelMatch = cleanPath.match(/^user\/userproject\/(\d+)$/);
    if (method === 'DELETE' && userProjDelMatch) {
        const upid = Number(userProjDelMatch[1]);
        const idx = userProjects.findIndex((up) => up.user_project_id === upid);
        if (idx !== -1) userProjects.splice(idx, 1);
        return { ok: true };
    }

    if (method === 'GET' && cleanPath === 'ticket/getTicketDistributionSummary/list') {
        const byUser = new Map<number, { user_id: number; name: string; en_attente: number; en_cours: number; cloture: number; total: number }>();
        const unassigned = { en_attente: 0, en_cours: 0, cloture: 0, total: 0 };

        for (const t of tickets) {
            const bucket = t.status === 'en attente' ? 'en_attente' : t.status === 'en cours' ? 'en_cours' : 'cloture';
            if (t.user_id) {
                if (!byUser.has(t.user_id)) {
                    const u = users.find((usr) => usr.id === t.user_id);
                    byUser.set(t.user_id, {
                        user_id: t.user_id,
                        name: u?.name ?? `Agent #${t.user_id}`,
                        en_attente: 0,
                        en_cours: 0,
                        cloture: 0,
                        total: 0,
                    });
                }
                const row = byUser.get(t.user_id)!;
                row[bucket]++;
                row.total++;
            } else {
                unassigned[bucket]++;
                unassigned.total++;
            }
        }
        return {
            users: Array.from(byUser.values()),
            unassigned,
        };
    }

    if (method === 'GET' && cleanPath === 'ticket') {
        const status = query.status ? String(query.status) : null;
        const projectId = query.project_id ? String(query.project_id) : null;
        const labelId = query.label_id ? String(query.label_id) : null;
        const userId = query.user_id ? String(query.user_id) : null;
        const search = query.search ? String(query.search).trim().toLowerCase() : '';
        const page = Math.max(1, Number(query.page ?? 1));
        const perPage = Math.max(1, Number(query.per_page ?? 10));

        const filtered = tickets.filter((t) => {
            if (status && t.status !== status) return false;
            if (projectId && String(t.project_id) !== projectId) return false;
            if (labelId && String(t.label_id) !== labelId) return false;
            if (userId && String(t.user_id ?? '') !== userId) return false;
            if (search) {
                const hay = `${t.num_ticket} ${t.subject_ticket} ${t.nom_client} ${t.original_client_mail} ${t.num_commande}`.toLowerCase();
                if (!hay.includes(search)) return false;
            }
            return true;
        });

        const totalItem = filtered.length;
        const totalPage = Math.max(1, Math.ceil(totalItem / perPage));
        const start = (page - 1) * perPage;
        const slice = filtered.slice(start, start + perPage);

        return {
            data: slice,
            current_page: page,
            total_page: totalPage,
            total_item: totalItem,
        };
    }

    const ticketGetMatch = cleanPath.match(/^ticket\/(\d+)$/);
    if (ticketGetMatch) {
        const id = Number(ticketGetMatch[1]);
        const t = tickets.find((item) => item.id === id);
        if (!t) throw new Error('Ticket introuvable.');

        if (method === 'GET') {
            return {
                details: [t],
                conversation: { messages: t.messages },
                comment: t.comments,
            };
        }
        if (method === 'PUT') {
            if (body.status && ['en attente', 'en cours', 'cloture'].includes(String(body.status))) {
                t.status = body.status as MockTicket['status'];
                const label = t.status === 'cloture' ? 'Clôturé' : t.status === 'en cours' ? 'En cours' : 'En attente';
                t.comments.unshift({
                    id: nextCommentId++,
                    comment: `[etat] Statut modifié vers ${label}`,
                    created_at: new Date().toISOString(),
                });
            }
            if ('user_id' in body) {
                t.user_id = body.user_id ? Number(body.user_id) : null;
                const u = users.find((usr) => usr.id === t.user_id);
                t.comments.unshift({
                    id: nextCommentId++,
                    comment: `[action] Ticket assigné à ${u?.name ?? 'non assigné'}`,
                    created_at: new Date().toISOString(),
                });
            }
            return { ok: true, ticket: t };
        }
    }

    if (method === 'POST' && cleanPath === 'ticket/ignoreclientresponse') {
        const t = tickets.find((item) => item.id === Number(body.ticket_id));
        if (t) {
            t.need_attention = false;
            t.comments.unshift({
                id: nextCommentId++,
                comment: '[action] Messages marqués comme lus',
                created_at: new Date().toISOString(),
            });
        }
        return { ok: true };
    }

    const noteGetMatch = cleanPath.match(/^ticket\/getNote\/(\d+)$/);
    if (method === 'GET' && noteGetMatch) {
        const t = tickets.find((item) => item.id === Number(noteGetMatch[1]));
        return { ticket_id: Number(noteGetMatch[1]), note: t?.note ? { content: t.note } : null };
    }
    if (method === 'POST' && cleanPath === 'ticket/addNote') {
        const t = tickets.find((item) => item.id === Number(body.ticket_id));
        const content = (body.note as { content?: string } | undefined)?.content ?? '';
        if (t) t.note = content;
        return { ok: true, note: { content } };
    }
    const notePutMatch = cleanPath.match(/^ticket\/updateNote\/(\d+)$/);
    if (method === 'PUT' && notePutMatch) {
        const t = tickets.find((item) => item.id === Number(notePutMatch[1]));
        const content = (body.note as { content?: string } | undefined)?.content ?? '';
        if (t) t.note = content;
        return { ok: true, note: { content } };
    }

    if (method === 'POST' && (cleanPath === 'ticket/replymail2' || cleanPath === 'ticket/sendNewMail')) {
        const t = tickets.find((item) => item.id === Number(body.ticket_id));
        if (!t) throw new Error('Ticket introuvable');
        t.messages.push({
            id: nextMessageId++,
            message_id: `<msg-${t.id}-${nextMessageId}@cosmia.fr>`,
            from: `Support CosmIA <${t.reception_mail}>`,
            to: String(body.destinataire ?? t.original_client_mail),
            subject: String(body.subject ?? t.subject_ticket),
            date: new Date().toISOString(),
            message: String(body.replyText ?? ''),
        });
        t.need_attention = false;
        t.comments.unshift({
            id: nextCommentId++,
            comment: '[action] Réponse e-mail envoyée au client',
            created_at: new Date().toISOString(),
        });
        return { ok: true };
    }

    if (method === 'POST' && cleanPath === 'chatbot/getchatmessage') {
        const chatId = String(body.conversation_chat_id ?? '');
        const t = tickets.find((item) => item.conversation_chat_id === chatId);
        return { messages: t?.chatbot ?? [] };
    }

    if (method === 'POST' && cleanPath === 'ticket/getTicketSet') {
        const id = Number(body.ticket_id);
        const target = tickets.find((item) => item.id === id);
        if (!target) return { tickets: [] };
        const group = tickets.filter(
            (item) =>
                item.original_client_mail === target.original_client_mail ||
                (target.num_commande && item.num_commande === target.num_commande),
        );
        return { tickets: group };
    }
    if (method === 'PUT' && cleanPath === 'ticket/closeAllTicketSet') {
        const id = Number(body.ticket_id);
        const target = tickets.find((item) => item.id === id);
        if (target) {
            for (const item of tickets) {
                if (item.original_client_mail === target.original_client_mail) {
                    item.status = 'cloture';
                }
            }
        }
        return { ok: true };
    }

    if (method === 'POST' && cleanPath === 'openai/correct') {
        const text = String(body.text ?? '').trim();
        if (!text) return { corrected_text: '' };
        const first = text.charAt(0).toUpperCase() + text.slice(1);
        const ended = /[.!?]$/.test(first) ? first : `${first}.`;
        return {
            corrected_text: `Bonjour,\n\n${ended}\n\nNous restons à votre entière disposition pour toute question complémentaire.\nCordialement,\nL'équipe SAV CosmIA`,
        };
    }
    if (method === 'POST' && cleanPath === 'openai/translateandcorrect') {
        const text = String(body.text ?? '').trim();
        const target = String(body.target ?? 'fr');
        return {
            translated_text: target === 'fr' ? `[Traduction FR] ${text}` : text,
        };
    }

    if (method === 'POST' && cleanPath === 'ticket/getRedondantTicket') {
        const grouped = new Map<string, { mail: string; order: string; count: number; subjects: string[] }>();
        for (const t of tickets) {
            const order = t.num_commande || 'inconnu';
            const key = `${t.original_client_mail}|${order}`;
            if (!grouped.has(key)) {
                grouped.set(key, {
                    mail: t.original_client_mail,
                    order,
                    count: 0,
                    subjects: [],
                });
            }
            const g = grouped.get(key)!;
            g.count++;
            if (!g.subjects.includes(t.subject_ticket)) g.subjects.push(t.subject_ticket);
        }
        const rows = Array.from(grouped.values()).filter((g) => g.count > 1);
        return { data: rows };
    }

    if (method === 'POST' && cleanPath === 'dash/getticketsummary') {
        const range = Number(query.range ?? body.range ?? 14);
        const days = Math.min(30, Math.max(7, range));
        const details = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(now - i * 86400 * 1000);
            details.push({
                date: d.toISOString().slice(0, 10),
                count: 6 + ((i * 5 + 3) % 14),
            });
        }
        return { details };
    }

    if (method === 'POST' && cleanPath === 'dash/getTicketPartitionSummary') {
        const details = [];
        for (let i = 9; i >= 0; i--) {
            const d = new Date(now - i * 86400 * 1000);
            details.push({
                date: d.toISOString().slice(0, 10),
                1: 2 + (i % 4),
                2: 3 + ((i + 1) % 3),
                5: 1 + (i % 2),
                6: 2 + ((i + 2) % 4),
                10: 1 + (i % 3),
                11: (i + 1) % 3,
            });
        }
        return { details };
    }

    if (method === 'POST' && cleanPath === 'dash/getdonutSummary') {
        const counts = new Map<string, number>();
        for (const t of tickets) {
            counts.set(t.label, (counts.get(t.label) ?? 0) + 1);
        }
        return {
            details: Array.from(counts.entries()).map(([label_name, nb]) => ({ label_name, nb })),
        };
    }

    if (method === 'POST' && cleanPath === 'dash/getuseractivitysummary') {
        const details = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now - i * 86400 * 1000);
            const date = d.toISOString().slice(0, 10);
            details.push(
                { date, user_name: 'Camille Laurent', total_action: 8 + (i % 5) },
                { date, user_name: 'Lucas Martin', total_action: 10 + ((i + 2) % 6) },
                { date, user_name: 'Sofia Benali', total_action: 7 + ((i + 1) % 5) },
            );
        }
        return { details };
    }

    if (method === 'POST' && cleanPath === 'dash/getuseractivitysummary2') {
        const details = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now - i * 86400 * 1000);
            const date = d.toISOString().slice(0, 10);
            details.push(
                {
                    date,
                    user_name: 'Camille Laurent',
                    total_action: 12,
                    answer_mail: 5,
                    mark_as_read: 2,
                    pending_ticket: 1,
                    in_progress_ticket: 2,
                    closed_ticket: 2,
                },
                {
                    date,
                    user_name: 'Lucas Martin',
                    total_action: 15,
                    answer_mail: 7,
                    mark_as_read: 3,
                    pending_ticket: 1,
                    in_progress_ticket: 3,
                    closed_ticket: 1,
                },
                {
                    date,
                    user_name: 'Sofia Benali',
                    total_action: 11,
                    answer_mail: 4,
                    mark_as_read: 2,
                    pending_ticket: 2,
                    in_progress_ticket: 2,
                    closed_ticket: 1,
                },
            );
        }
        return { details };
    }

    return {};
}
