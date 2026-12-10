export interface StatusMeta {
    title: string;
    dot: string;
    color: string;
}

export const STATUSES: Record<string, StatusMeta> = {
    'en attente': { title: 'En attente', dot: 'bg-amber-500', color: 'amber' },
    'en cours': { title: 'En cours', dot: 'bg-blue-500', color: 'blue' },
    cloture: { title: 'Clôturé', dot: 'bg-green-500', color: 'green' },
};

export const STATUS_KEYS = ['en attente', 'en cours', 'cloture'] as const;

export const LABELS: Record<number, string> = {
    1: 'Suivi de commande',
    2: 'Colis non reçu',
    3: 'Paiement',
    4: 'Facture non reçue',
    5: 'Produit défectueux',
    6: 'Retour/Rétractation',
    7: 'Demande spécifique',
    8: 'Colis vide',
    9: 'Spam',
    10: 'Changement adresse',
    11: 'Inversion colis',
};

export const LABEL_OPTIONS: Array<{ id: string; name: string }> = Object.entries(LABELS).map(([id, name]) => ({
    id,
    name,
}));

export const ACTIVITY_METRICS = [
    { key: 'total_action', label: 'Total', hint: null, color: 'text-zinc-600 dark:text-zinc-300' },
    { key: 'answer_mail', label: 'Mail', hint: 'Envoyer un mail au client', color: 'text-sky-600 dark:text-sky-400' },
    { key: 'mark_as_read', label: 'Marq.', hint: 'Marquer comme lu un mail', color: 'text-violet-600 dark:text-violet-400' },
    { key: 'pending_ticket', label: 'Atte.', hint: 'Remettre en attente un ticket', color: 'text-amber-600 dark:text-amber-400' },
    { key: 'in_progress_ticket', label: 'Prog.', hint: 'Mettre en cours un ticket', color: 'text-blue-600 dark:text-blue-400' },
    { key: 'closed_ticket', label: 'Clot.', hint: 'Clôturer un ticket', color: 'text-emerald-600 dark:text-emerald-400' },
] as const;

export const MONTH_OPTIONS: Array<{ value: string; label: string }> = [
    { value: 'all', label: 'Tous les mois' },
    { value: '1', label: 'Janvier' },
    { value: '2', label: 'Février' },
    { value: '3', label: 'Mars' },
    { value: '4', label: 'Avril' },
    { value: '5', label: 'Mai' },
    { value: '6', label: 'Juin' },
    { value: '7', label: 'Juillet' },
    { value: '8', label: 'Août' },
    { value: '9', label: 'Septembre' },
    { value: '10', label: 'Octobre' },
    { value: '11', label: 'Novembre' },
    { value: '12', label: 'Décembre' },
];

export function buildYearOptions(): Array<{ value: string; label: string }> {
    const current = new Date().getFullYear();
    const list: Array<{ value: string; label: string }> = [{ value: 'all', label: 'Toutes les années' }];
    for (let y = current; y >= current - 4; y--) {
        list.push({ value: String(y), label: String(y) });
    }
    return list;
}

export function initialsFor(name?: string | null): string {
    if (!name) return 'U';
    return (
        name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w.charAt(0).toUpperCase())
            .join('') || 'U'
    );
}
