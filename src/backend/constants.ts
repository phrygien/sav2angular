export const STATUSES: Record<string, { title: string; dot: string; color: string }> = {
    'en attente': { title: 'En attente', dot: 'bg-amber-500', color: 'amber' },
    'en cours': { title: 'En cours', dot: 'bg-blue-500', color: 'blue' },
    cloture: { title: 'Clôturé', dot: 'bg-green-500', color: 'green' },
};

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

export const AVATAR_COLORS = [
    'red',
    'orange',
    'amber',
    'yellow',
    'lime',
    'green',
    'emerald',
    'teal',
    'cyan',
    'sky',
    'blue',
    'indigo',
    'violet',
    'purple',
    'fuchsia',
    'pink',
    'rose',
] as const;

export function colorForName(name: string): string {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    }
    return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export const CHART_PALETTE = [
    '#3b82f6',
    '#10b981',
    '#f59e0b',
    '#ef4444',
    '#8b5cf6',
    '#ec4899',
    '#06b6d4',
    '#f97316',
    '#b8c925',
    '#14b8a6',
    '#eab308',
];

export const ACTIVITY_METRICS = [
    { key: 'total_action', label: 'Total', hint: null, color: 'text-zinc-600 dark:text-zinc-300' },
    { key: 'answer_mail', label: 'Mail', hint: 'Envoyer un mail au client', color: 'text-sky-600 dark:text-sky-400' },
    { key: 'mark_as_read', label: 'Marq.', hint: 'Marquer comme lu un mail', color: 'text-violet-600 dark:text-violet-400' },
    { key: 'pending_ticket', label: 'Atte.', hint: 'Remettre en attente un ticket', color: 'text-amber-600 dark:text-amber-400' },
    { key: 'in_progress_ticket', label: 'Prog.', hint: 'Mettre en cours un ticket', color: 'text-blue-600 dark:text-blue-400' },
    { key: 'closed_ticket', label: 'Clot.', hint: 'Clôturer un ticket', color: 'text-emerald-600 dark:text-emerald-400' },
] as const;
