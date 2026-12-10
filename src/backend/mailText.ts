const HTML_ENTITIES: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#039;': "'",
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&eacute;': 'é',
    '&egrave;': 'è',
    '&ecirc;': 'ê',
    '&agrave;': 'à',
    '&acirc;': 'â',
    '&ccedil;': 'ç',
    '&ocirc;': 'ô',
    '&ucirc;': 'û',
    '&ugrave;': 'ù',
    '&icirc;': 'î',
    '&iuml;': 'ï',
    '&rsquo;': '’',
    '&lsquo;': '‘',
    '&rdquo;': '”',
    '&ldquo;': '“',
    '&hellip;': '…',
    '&euro;': '€',
};

export function escapeHtml(str: string): string {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function decode(value?: string | null): string {
    let v = String(value ?? '');
    for (let i = 0; i < 3; i++) {
        const next = v
            .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
            .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
            .replace(
                /&(amp|lt|gt|quot|#039|#39|apos|nbsp|eacute|egrave|ecirc|agrave|acirc|ccedil|ocirc|ucirc|ugrave|icirc|iuml|rsquo|lsquo|rdquo|ldquo|hellip|euro);/gi,
                (m) => HTML_ENTITIES[m.toLowerCase()] ?? m,
            );
        if (next === v) break;
        v = next;
    }
    return v;
}

const FR_MONTHS = [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre',
];

export function formatDate(value?: string | null, withTime = true): string | null {
    if (!value) return null;
    const cleaned = String(value).replace(/\s*\([^)]+\)\s*$/, '');
    const d = new Date(cleaned);
    if (Number.isNaN(d.getTime())) return String(value);

    try {
        const parts = new Intl.DateTimeFormat('fr-FR', {
            timeZone: 'Europe/Paris',
            day: 'numeric',
            month: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        }).formatToParts(d);

        const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
        const day = Number(get('day'));
        const month = FR_MONTHS[Number(get('month')) - 1] ?? '';
        const year = get('year');
        const dateStr = `${day} ${month} ${year}`;
        return withTime ? `${dateStr} à ${get('hour')}:${get('minute')}` : dateStr;
    } catch {
        return String(value);
    }
}

export function formatShortDate(value?: string | null): { date: string | null; time: string | null } {
    if (!value) return { date: null, time: null };
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return { date: null, time: null };
    const parts = new Intl.DateTimeFormat('fr-FR', {
        timeZone: 'Europe/Paris',
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).formatToParts(d);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const day = Number(get('day'));
    const month = FR_MONTHS[Number(get('month')) - 1] ?? '';
    return {
        date: `${day} ${month} ${get('year')}`,
        time: `${get('hour')}:${get('minute')}`,
    };
}

export function formatFileSize(bytes: number): string {
    if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(2)} Go`;
    if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} Mo`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} Ko`;
    return `${bytes} octets`;
}

export function structureText(html: string): string {
    return html
        .replace(/<(style|script|head)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/<br\b[^>]*>/gi, '\n')
        .replace(/<\/(p|div|tr|li|h[1-6]|table|ul|ol|blockquote)>/gi, '\n')
        .replace(/<\/t[dh]>/gi, ' ');
}

export function stripTags(html: string): string {
    return html.replace(/<[^>]*>/g, '');
}

export function plainText(html: string): string {
    return decode(stripTags(structureText(html)));
}

export function renderText(message: string): string {
    const links: Array<{ url: string; text: string }> = [];
    let msg = structureText(message);

    msg = msg.replace(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, url, inner) => {
        links.push({ url: decode(url).trim(), text: decode(stripTags(inner)).trim() });
        return `___LINK_${links.length - 1}___`;
    });

    msg = escapeHtml(decode(stripTags(msg)));
    msg = msg
        .replace(/[\u00A0\u2007\u202F]/g, ' ')
        .replace(/[\u200B\u200C\u200D\uFEFF]/g, '')
        .replace(/\r\n|\r/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n');

    const cls = 'text-blue-600 underline dark:text-blue-400';

    msg = msg.replace(/\b(?:https?:\/\/|www\.)[^\s]*[^\s.,;:!?)\]]/gi, (m) => {
        const href = /^https?:\/\//i.test(m) ? m : `http://${m}`;
        return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="${cls}">${m}</a>`;
    });

    links.forEach((link, i) => {
        const url = link.url;
        const text = escapeHtml(link.text !== '' ? link.text : url);
        let html: string;
        if (/^(https?:\/\/|mailto:)/i.test(url)) {
            html = `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="${cls}">${text}</a>`;
        } else if (!/^[a-z][a-z0-9+.\-]*:/i.test(url)) {
            html = `<a href="${escapeHtml('http://' + url)}" target="_blank" rel="noopener noreferrer" class="${cls}">${text}</a>`;
        } else {
            html = text;
        }
        msg = msg.replace(`___LINK_${i}___`, html);
    });

    return msg.trim();
}

export function formatMessage(message: string): string {
    return renderText(message).replace(/\n/g, '<br>');
}

export function presentMessage(message: string): {
    body: string;
    signature: string | null;
    quoted: string | null;
} {
    let lines = renderText(message).split('\n');
    const plain = (l: string) => stripTags(l).trim();
    let quoted: string[] = [];

    for (let i = 1; i < lines.length; i++) {
        const text = plain(lines[i]);
        const nextTx = plain((lines[i + 1] ?? '') + ' ' + (lines[i + 2] ?? ''));
        const isQuote =
            /^(le|on)\s.{6,250}(a écrit|wrote)\s*:?$/iu.test(text) ||
            /^-{2,}\s*(original message|message d.origine|forwarded message|message transf[ée]r[ée])/iu.test(text) ||
            text.startsWith('&gt;') ||
            (/^(de|from)\s*:\s*\S/iu.test(text) && /^(envoy[ée]|sent|date|objet|subject)\s*:/iu.test(nextTx));

        if (isQuote) {
            const top = lines.slice(0, i);
            if (plain(top.join('')) !== '') {
                quoted = lines.slice(i);
                lines = top;
            }
            break;
        }
    }

    const closing =
        /^(?:(?:bien\s+)?cordialement(?:\s+v[oô]tre)?|bien\s+[àa]\s+vous|amicalement|sinc[èe]res\s+salutations|salutations\s+(?:distingu[ée]es|cordiales|respectueuses)|meilleures\s+salutations|respectueusement|bonne\s+(?:journ[ée]e|soir[ée]e|r[ée]ception)|(?:best|kind|warm|with)\s+regards|regards|sincerely|best\s+wishes|yours\s+(?:truly|sincerely|faithfully))[\s,.!;:\-]*$/iu;

    let signature: string[] = [];
    const count = lines.length;
    for (let i = Math.max(0, count - 25); i < count; i++) {
        const text = plain(lines[i]);
        let start: number | null = null;
        if (/^(--|__+)\s*$/u.test(text)) {
            start = i;
        } else if (/^(envoy[ée] de mon|envoy[ée] depuis|sent from my|get outlook for|obtenir outlook)/iu.test(text)) {
            start = i;
        } else if (text.length <= 45 && closing.test(text)) {
            start = i + 1;
        }
        if (start !== null) {
            const rest = lines.slice(start);
            if (plain(rest.join('')) !== '' && rest.length <= 20) {
                signature = rest;
                lines = lines.slice(0, start);
                break;
            }
        }
    }

    const toHtml = (part: string[]) => {
        const t = part.join('\n').trim();
        return t !== '' ? t.replace(/\n{3,}/g, '\n\n').replace(/\n/g, '<br>') : null;
    };

    return {
        body: toHtml(lines) ?? '',
        signature: toHtml(signature),
        quoted: toHtml(quoted),
    };
}

export function messageMeta(
    msg: Record<string, unknown>,
    clientMail = '',
    supportMail = '',
) {
    const from = decode(String(msg.from ?? ''));
    const to = decode(String(msg.to ?? ''));
    const match = from.match(/<([^>]+)>/);
    const email = (match ? match[1] : from).trim().toLowerCase();

    const client = clientMail.trim().toLowerCase();
    const support = supportMail.trim().toLowerCase();

    let role: 'client' | 'support' | null = null;
    if (client !== '' && email.includes(client)) {
        role = 'client';
    } else if (support !== '' && email.includes(support)) {
        role = 'support';
    }

    const clean = (v: string) => {
        const stripped = v.replace(/\s*<[^>]*>/g, '').trim() || v;
        return stripped.replace(/^["' ]+|["' ]+$/g, '');
    };

    return {
        name: clean(from) || '-',
        to: clean(to) || '-',
        role,
        date: formatDate(msg.date ? String(msg.date) : null),
        subject: decode(String(msg.subject ?? '')).trim() || '(Sans objet)',
        preview: plainText(String(msg.message ?? '')).replace(/\s+/g, ' ').trim(),
    };
}

export function attachmentInfo(a: Record<string, unknown>) {
    const filename = String(a.filename ?? 'Fichier sans nom');
    const ext = (filename.split('.').pop() ?? '').toLowerCase();
    const mime = String(a.mimeType ?? '');
    return {
        name: filename.replace(/^[0-9a-f]{16}_/, ''),
        ext,
        url: (a.url as string) ?? null,
        size: a.size ? formatFileSize(Number(a.size)) : null,
        isImage: ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext) || mime.includes('image'),
    };
}

export function presentComment(c: Record<string, unknown>) {
    let raw = String(c.comment ?? '').trim();
    let type = 'info';
    const m = raw.match(/^\[(\w+)\]\s*([\s\S]*)$/);
    if (m) {
        type = m[1].toLowerCase();
        raw = m[2].trim();
    }

    let ago: string | null = null;
    if (c.created_at) {
        const d = new Date(String(c.created_at));
        if (!Number.isNaN(d.getTime())) {
            const diffSec = Math.round((Date.now() - d.getTime()) / 1000);
            if (diffSec < 60) ago = "à l'instant";
            else if (diffSec < 3600) ago = `il y a ${Math.floor(diffSec / 60)} min`;
            else if (diffSec < 86400) ago = `il y a ${Math.floor(diffSec / 3600)} h`;
            else ago = `il y a ${Math.floor(diffSec / 86400)} j`;
        }
    }

    return {
        type,
        text: decode(raw),
        date: formatDate(c.created_at ? String(c.created_at) : null),
        ago,
    };
}
