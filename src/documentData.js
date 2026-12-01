// ==========================================================================
// THAI DOCUMENT REGISTRY & TRACKING SYSTEM DATA LAYER
// ==========================================================================

export const C = {
    primary: '#2E7D14',
    primaryHover: '#3a9a1a',
    primaryLight: '#e8f5e2',
    seal: '#B91C1C',
    sealHover: '#991B1B',
    sealLight: '#FEF2F2',
    gold: '#D97706',
    goldLight: '#FEF3C7',
    success: '#059669',
    successLight: '#ECFDF5',
    slate: '#64748B',
    slateLight: '#F1F5F9',
    paper: '#F8FAFC',
    panel: '#FFFFFF',
    border: '#E2E8F0',
    text: '#0F172A',
    textMuted: '#64748B',
};

export const THAI_MONTHS = [
    'ມັງກອນ', 'ກຸມພາ', 'ມີນາ', 'ເມສາ', 'ພຶດສະພາ', 'ມິຖຸນາ',
    'ກໍລະກົດ', 'ສິງຫາ', 'ກັນຍາ', 'ຕຸລາ', 'ພະຈິກ', 'ທັນວາ'
];

export const THAI_MONTHS_SHORT = [
    'ມ.ກ.', 'ກ.ພ.', 'ມ.ຄ.', 'ເມ.ສ.', 'ພ.ຄ.', 'ມິ.ຖ.',
    'ກ.ກ.', 'ສ.ຫ.', 'ກ.ຍ.', 'ຕ.ລ.', 'ພ.ຈ.', 'ທ.ວ.'
];

export const CATEGORY_OPTIONS = [
    'ກົດລະບຽບ',
    'ກົດໝາຍ',
    'ຂໍ້ຕົກລົງ',
    'ສະໂນດນຳສົ່ງ',
    'ສັນຍາ',
    'ບົດສະຫຼຸບ',
    'ບົດບັນທຶກ',
    'ບົດລາຍງານ',
    'ໜັງສືທາງລັດຖະການ',
    'ໜັງສືເຊີນ',
    'ເອກະສານນິຕິກຳ(ຄຳສັ່ງ, ດຳລັດ)',
    'ແຈ້ງການ',
    'ແຈ້ງຕອບ',
    'ແຜນການ',
    'ໃບຄຳຮ້ອງ',
    'ໜັງສືສະເໜີ',
    'ໃບສະເໜີລາຄາ',
    'ໃບແຈ້ງຫນີ້',
    'ໃບສັ່ງຊື້',
    'ໃບຮັບເງິນ',
    'ໃບຍົກຍ້າຍ',
    'ໃບຮັບຮອງ',
    'ໃບເບີກຈ່າຍ',
];

export const DEPARTMENT_OPTIONS = [
    'ຫ້ອງການກົມ',
    'ພະແນກການເມືອງ',
    'ພະແນກພະລາ',
    'ພະແນກໂທລະສັບ',
    'ພະແນກຄຸ້ມຄອງລະບົບຄອມພິວເຕີ',
    'ພະແນກເຕັກນິກ',
    'ພະແນກວິທະຍຸ',
    'ພະແນກເສນາ',
    'ພະແນກຮັບ-ສົ່ງ',
];

export const INTERNAL_ORG_OPTIONS = [
    'ກົມໃຫຍ່ການເມືອງ',
    'ກົມໃຫຍ່ຕໍາຫຼວດ',
    'ກົມໃຫຍ່ສັນຕິບານ',
    'ກົມໃຫຍ່ພະລາທິການ',
    'ກົມຕໍາຫຼວດຄຸມຂັງ-ດັດສ້າງ',
    'ກົມ 504',
    'ກົມຄຸ້ມຄອງສໍາມະໂນຄົວ ແລະ ກໍ່ສ້າງຮາກຖານ',
    'ກົມຄົ້ນຄວ້າວິທະຍາສາດ ແລະ ປະຫວັດສາດ',
    'ກອງບັນຊາການປ້ອງກັນທີ່ຕັ້ງ',
    'ກອງບັນຊາການປ້ອງກັນສູນກາງ',
    'ກອງບັນຊາການປ້ອງກັນເຄື່ອນທີ່',
    'ວິທະຍາຄານການເມືອງ ປກສ',
    'ວິທະຍາຄານຕໍາຫຼວດປະຊາຊົນ',
    'ວິທະຍາຄານສັນຕິບານປະຊາຊົນ',
    'ປກສ ນະຄອນຫຼວງວຽງຈັນ',
    'ປກສ ຜົ້ງສາລີ',
    'ປກສ ຫຼວງນໍ້າທາ',
    'ປກສ ອຸດົມໄຊ',
    'ປກສ ບໍ່ແກ້ວ',
    'ປກສ ຫຼວງພະບາງ',
    'ປກສ ຫົວພັນ',
    'ປກສ ໄຊຍະບູລີ',
    'ປກສ ຊຽງຂວາງ',
    'ປກສ ໄຊສົມບູນ',
    'ປກສ ແຂວງວຽງຈັນ',
    'ປກສ ບໍລິຄໍາໄຊ',
    'ປກສ ຄໍາມ່ວນ',
    'ປກສ ສະຫວັນນະເຂດ',
    'ປກສ ສາລະວັນ',
    'ປກສ ເຊກອງ',
    'ປກສ ຈໍາປາສັກ',
    'ປກສ ອັດຕະປື',

];

export const EXTERNAL_ORG_SUGGESTIONS = [
    'ຫ້ອງວ່າການກະຊວງ ປກສ',
    'ກະຊວງເຕັກໂນໂລຊີ ແລະ ການສື່ສານ',
    'ກະຊວງການເງິນ',
    'ກະຊວງປ້ອງກັນປະເທດ',
    'ກະຊວງພາຍໃນ',
    'ຫ້ອງວ່າການສຳນັກງານນາຍົກລັດຖະມົນຕີ',
];

export const OUTGOING_PREFIX_OPTIONS = [
    'ສສ',
    'ຫກ',
    'ກມ',
    'ພລ',
    'ທລສ',
    'ຄບພ',
    'ຕນ',
    'ວທຍ',
    'ສນ',
    'ຮສ',
];

export const STATUS_IN = ['ລໍຖ້າດຳເນີນການ', 'ດຳເນີນການແລ້ວ', 'ປິດເລື່ອງ'];
export const STATUS_OUT = ['ຮ່າງ', 'ສົ່ງແລ້ວ', 'ປິດເລື່ອງ'];

export const URGENCY_LEVELS = [
    { id: 'normal', label: 'ປົກກະຕິ', color: 'slate' },
    { id: 'urgent', label: 'ດ່ວນ', color: 'gold' },
    { id: 'very_urgent', label: 'ດ່ວນຫຼາຍ', color: 'seal' },
    { id: 'top_urgent', label: 'ດ່ວນທີ່ສຸດ', color: 'seal' }
];

export const DEFAULT_SETTINGS = {
    orgName: 'ກົມສື່ສານ ປ້ອງກັນຄວາມສະຫງົບ',
    department: 'ພະແນກຄຸ້ມຄອງລະບົບຄອມພິວເຕີ',
    prefixIn: 'ສສ',
    prefixOut: 'ຄບພ',
    outgoingPrefixes: [...OUTGOING_PREFIX_OPTIONS],
    digits: 3,
    digitsIn: 3,
    digitsOut: 3,
    yearFormat: 'be',
    defaultUrgency: 'normal',
};

export const toBE = (y) => y
export const pad = (n, d) => String(n).padStart(d, '0');

export function getOutgoingPrefixes(settings) {
    const raw = Array.isArray(settings?.outgoingPrefixes) ? settings.outgoingPrefixes : [];
    const cleaned = Array.from(
        new Set(
            raw
                .map((p) => String(p || '').trim().replace(/^\/+/, ''))
                .filter(Boolean)
        )
    );
    return cleaned.length > 0 ? cleaned : [...OUTGOING_PREFIX_OPTIONS];
}

export function getDigitsForType(settings, type) {
    const raw = type === 'in'
        ? (settings?.digitsIn ?? settings?.digits)
        : (settings?.digitsOut ?? settings?.digits);
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n >= 1 ? Math.min(6, n) : 3;
}

export function formatDocNumber(num, prefix, digits = 3) {
    return `${pad(num, digits)}/${prefix}`;
}
export const toLocalISO = (d = new Date()) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`;
export const todayISO = () => toLocalISO(new Date());

export function formatThaiDate(iso, withTime = false) {
    if (!iso) return '-';
    const parts = iso.split('T');
    const d = new Date(parts[0] + 'T00:00:00');
    if (isNaN(d.getTime())) return '-';
    const dateStr = `${d.getDate()} ${THAI_MONTHS[d.getMonth()]} ${toBE(d.getFullYear())}`;
    if (withTime && parts[1]) {
        const timeStr = parts[1].slice(0, 5);
        return `${dateStr} ເວລາ ${timeStr} ນ.`;
    }
    return dateStr;
}

export function formatThaiDateShort(iso) {
    if (!iso) return '-';
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return '-';
    return `${d.getDate()} ${THAI_MONTHS[d.getMonth()]} ${String(toBE(d.getFullYear()))}`;
}

export function daysUntil(iso) {
    if (!iso) return null;
    const d = new Date(iso + 'T00:00:00');
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return Math.round((d.getTime() - t.getTime()) / 86400000);
}

export function statusColor(status) {
    switch (status) {
        case 'ລໍຖ້າດຳເນີນການ':
            return C.gold;
        case 'ດຳເນີນການແລ້ວ':
        case 'ສົ່ງແລ້ວ':
            return C.primary;
        case 'ປິດເລື່ອງ':
            return C.success;
        case 'ຮ່າງ':
            return C.slate;
        default:
            return C.slate;
    }
}

export function statusBadge(status) {
    switch (status) {
        case 'ລໍຖ້າດຳເນີນການ':
            return {
                bg: 'bg-amber-500/10 dark:bg-amber-500/20',
                text: 'text-amber-700 dark:text-amber-400',
                border: 'border-amber-500/30',
                dot: 'bg-amber-500',
                label: 'ລໍຖ້າດຳເນີນການ'
            };
        case 'ດຳເນີນການແລ້ວ':
            return {
                bg: 'bg-green-600/10 dark:bg-green-600/20',
                text: 'text-green-800 dark:text-green-500',
                border: 'border-green-600/30',
                dot: 'bg-green-600',
                label: 'ດຳເນີນການແລ້ວ'
            };
        case 'ສົ່ງແລ້ວ':
            return {
                bg: 'bg-green-600/10 dark:bg-green-600/20',
                text: 'text-indigo-700 dark:text-green-400',
                border: 'border-green-600/30',
                dot: 'bg-green-600',
                label: 'ສົ່ງແລ້ວ'
            };
        case 'ປິດເລື່ອງ':
            return {
                bg: 'bg-emerald-500/10 dark:bg-emerald-500/20',
                text: 'text-emerald-700 dark:text-emerald-400',
                border: 'border-emerald-500/30',
                dot: 'bg-emerald-500',
                label: 'ປິດເລື່ອງ'
            };
        case 'ຮ່າງ':
            return {
                bg: 'bg-slate-500/10 dark:bg-slate-500/20',
                text: 'text-slate-600 dark:text-slate-400',
                border: 'border-slate-500/30',
                dot: 'bg-slate-400',
                label: 'ຮ່າງ'
            };
        default:
            return {
                bg: 'bg-slate-500/10 dark:bg-slate-500/20',
                text: 'text-slate-600 dark:text-slate-400',
                border: 'border-slate-500/30',
                dot: 'bg-slate-400',
                label: status || '-'
            };
    }
}


export function downloadCSV(rows, filename) {
    const header = ['ເລກທີລົງທະບຽນ', 'ເລກທີເອກະສານເຂົ້າ', 'ເລກທີເອກະສານ', 'ລົງວັນທີ', 'ລົງລາຍເຊັນ', 'ສຳເນົາ/ບໍ່ສຳເນົາ', 'ປະເພດ', 'ວັນທີຮັບ/ວັນທີອອກ', 'ໜ່ວຍງານ/ຜູ້ຮັບ-ສົ່ງ', 'ເລື່ອງ', 'ໝວດໝູ່', 'ສະຖານະ', 'ກຳນົດຕອບກັບ', 'ໝາຍເຫດ'];
    const lines = [header.join(',')];
    rows.forEach((r) => {
        const cells = [
            r.docNumber,
            r.incomingNo || '',
            r.docCode || '',
            r.docDate ? formatThaiDate(r.docDate) : '',
            r.signer || '',
            r.copyType || 'ບໍ່ສຳເນົາ',
            r.type === 'in' ? 'ຂາເຂົ້າ' : 'ຂາອອກ',
            formatThaiDate(r.date),
            r.org,
            r.subject,
            r.category,
            r.status,
            formatThaiDate(r.dueDate),
            r.notes || ''
        ];
        lines.push(cells.map((c) => `"${String(c || '').replace(/"/g, '""')}"`).join(','));
    });
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `document_registry_${todayISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

export async function downloadExcel(rows, filename, { title = 'ປື້ມຕິດຕາມເອກະສານ', splitByType = false } = {}) {
    const XLSX = await import('xlsx');
    const headers = [
        'ລ/ດ',
        'ປະເພດ',
        'ເລກທີລົງທະບຽນ',
        'ເລກທີເອກະສານ',
        'ລົງວັນທີ',
        'ວັນທີຮັບ/ອອກ',
        'ພາກສ່ວນ',
        'ຫົວຂໍ້ເອກະສານ',
        'ໝວດໝູ່',
        'ຮູບແບບ',
        'ລົງລາຍເຊັນ',
        'ມອບໃຫ້ພະແນກ',
        'ຊື່ເຊັນຮັບ',
        'ໝາຍເຫດ',
    ];

    const buildSheet = (list, sheetTitle) => {
        const aoa = [
            ['ກົມສື່ສານ ປ້ອງກັນຄວາມສະຫງົບ'],
            [sheetTitle],
            [`ວັນທີສົ່ງອອກ: ${formatThaiDate(todayISO())} (ທັງໝົດ ${list.length} ສະບັບ)`],
            [],
            headers,
            ...list.map((r, idx) => [
                idx + 1,
                r.type === 'in' ? 'ຂາເຂົ້າ' : 'ຂາອອກ',
                r.type === 'in' ? (r.incomingNo || r.docNumber || '') : (r.outgoingNo || r.docNumber || ''),
                r.docCode || '',
                r.docDate ? formatThaiDateShort(r.docDate) : '',
                r.date ? formatThaiDateShort(r.date) : '',
                r.org || '',
                r.subject || '',
                r.category || '',
                (r.copyType === 1 || r.copyType === '1' || r.copyType === 'ສຳເນົາ') ? 'ສຳເນົາ' : 'ບໍ່ສຳເນົາ',
                r.signer || '',
                r.assignedTo || '',
                r.receiverName || '',
                r.notes || '',
            ]),
        ];

        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!cols'] = [
            { wch: 6 },
            { wch: 10 },
            { wch: 16 },
            { wch: 16 },
            { wch: 14 },
            { wch: 14 },
            { wch: 26 },
            { wch: 42 },
            { wch: 18 },
            { wch: 12 },
            { wch: 20 },
            { wch: 24 },
            { wch: 16 },
            { wch: 25 },
        ];
        return ws;
    };

    const wb = XLSX.utils.book_new();
    if (splitByType) {
        const inRows = rows.filter((r) => r.type === 'in');
        const outRows = rows.filter((r) => r.type === 'out');
        XLSX.utils.book_append_sheet(wb, buildSheet(inRows, `${title} - ຂາເຂົ້າ`), 'ຂາເຂົ້າ');
        XLSX.utils.book_append_sheet(wb, buildSheet(outRows, `${title} - ຂາອອກ`), 'ຂາອອກ');
    } else {
        XLSX.utils.book_append_sheet(wb, buildSheet(rows, title), 'ລາຍການເອກະສານ');
    }

    XLSX.writeFile(wb, filename || `document_registry_${todayISO()}.xlsx`);
}

// --------------------------------------------------------------------------
// STORAGE ABSTRACTION LAYER (window.storage with localStorage fallback)
// --------------------------------------------------------------------------

export async function sGet(key) {
    try {
        if (typeof window !== 'undefined' && window.storage && typeof window.storage.get === 'function') {
            const r = await window.storage.get(key, true);
            return r ? r.value : null;
        }
        if (typeof localStorage !== 'undefined') {
            return localStorage.getItem(key);
        }
    } catch (e) {
        console.error('Storage sGet error:', e);
    }
    return null;
}

export async function sSet(key, value) {
    try {
        if (typeof window !== 'undefined' && window.storage && typeof window.storage.set === 'function') {
            const r = await window.storage.set(key, value, true);
            return !!r;
        }
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(key, value);
            return true;
        }
    } catch (e) {
        console.error('Storage sSet error:', e);
    }
    return false;
}

export async function sDelete(key) {
    try {
        if (typeof window !== 'undefined' && window.storage && typeof window.storage.delete === 'function') {
            await window.storage.delete(key, true);
            return true;
        }
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(key);
            return true;
        }
    } catch (e) {
        console.error('Storage sDelete error:', e);
    }
    return false;
}

export async function sList(prefix) {
    try {
        if (typeof window !== 'undefined' && window.storage && typeof window.storage.list === 'function') {
            const r = await window.storage.list(prefix, true);
            return r && r.keys ? r.keys : [];
        }
        if (typeof localStorage !== 'undefined') {
            const keys = [];
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith(prefix)) {
                    keys.push(k);
                }
            }
            return keys;
        }
    } catch (e) {
        console.error('Storage sList error:', e);
    }
    return [];
}

// --------------------------------------------------------------------------
// SAMPLE SEED DATA GENERATOR
// --------------------------------------------------------------------------

export function getSampleSeedDocuments() {
    const year = new Date().getFullYear();
    const _be = toBE(year);
    const now = new Date();

    // Helper date offset
    const offsetDays = (days) => {
        const d = new Date(now);
        d.setDate(d.getDate() + days);
        return toLocalISO(d);
    };

    return [
        {
            id: 'doc_sample_in_01',
            docNumber: `001/ສສ`,
            type: 'in',
            date: offsetDays(-5),
            org: 'ສຳນັກງານ ກ.ພ.',
            subject: 'ຂໍເຊີນເຂົ້າຮ່ວມກອງປະຊຸມສຳມະນາວິຊາການ ການພັດທະນາລະບົບບໍລິຫານຈັດການພາກລັດ 4.0',
            category: 'ໜັງສືເຊີນ',
            status: 'ດຳເນີນການແລ້ວ',
            urgency: 'urgent',
            dueDate: offsetDays(10),
            notes: 'ມອບໝາຍໃຫ້ກຸ່ມງານຍຸດທະສາດຈັດສົ່ງຜູ້ແທນເຂົ້າຮ່ວມປະຊຸມຈຳນວນ 2 ທ່ານ',
            createdAt: Date.now() - 5 * 86400000,
        },
        {
            id: 'doc_sample_in_02',
            docNumber: `002/ສສ`,
            type: 'in',
            date: offsetDays(-2),
            org: 'ສຳນັກງົບປະມານ ສຳນັກນາຍົກລັດຖະມົນຕີ',
            subject: 'ແຈ້ງການຈັດສັນງົບປະມານລາຍຈ່າຍປະຈຳປີງົບປະມານ ພ.ສ. 2569 ງວດທີ 2',
            category: 'ແຈ້ງການ',
            status: 'ລໍຖ້າດຳເນີນການ',
            urgency: 'very_urgent',
            dueDate: offsetDays(2),
            notes: 'ກະລຸນາຮີບດ່ວນກວດສອບແຜນການໃຊ້ຈ່າຍງົບປະມານ ໃຫ້ສອດຄ່ອງກັບແນວທາງຂອງສຳນັກງົບປະມານ',
            createdAt: Date.now() - 2 * 86400000,
        },
        {
            id: 'doc_sample_in_03',
            docNumber: `003/ສສ`,
            type: 'in',
            date: offsetDays(-1),
            org: 'ບໍລິສັດ ດີຈີຕອລ ຊອບແວ ໂຊລູຊັນ ຈຳກັດ',
            subject: 'ສົ່ງມອບງານງວດທີ 2 ໂຄງການພັດທະນາລະບົບສານບັນ ແລະ ຖານຂໍ້ມູນດີຈີຕອລ',
            category: 'ໃບສັ່ງຊື້',
            status: 'ລໍຖ້າດຳເນີນການ',
            urgency: 'normal',
            dueDate: offsetDays(5),
            notes: 'ສົ່ງຕໍ່ຄະນະກຳມະການກວດຮັບພັດສະດຸເພື່ອດຳເນີນການກວດຮັບຕາມລະບຽບ',
            createdAt: Date.now() - 86400000,
        },
        {
            id: 'doc_sample_in_04',
            docNumber: `004/ສສ`,
            type: 'in',
            date: offsetDays(-6),
            org: 'ກະຊວງດີຈີຕອລເພື່ອເສດຖະກິດ ແລະ ສັງຄົມ',
            subject: 'ຂໍຄວາມອນຸເຄາະສຳຫຼວດຄວາມພ້ອມດ້ານຄວາມໝັ້ນຄົງປອດໄພໄຊເບີ ປະຈຳປີ 2569',
            category: 'ໜັງສືທາງລັດຖະການ',
            status: 'ລໍຖ້າດຳເນີນການ',
            urgency: 'urgent',
            dueDate: offsetDays(-1), // overdue!
            notes: 'ດ່ວນ! ເກີນກຳນົດຕອບກັບ 1 ວັນ ໃຫ້ສູນເຕັກໂນໂລຊີຂໍ້ມູນຂ່າວສານ ຮີບສະຫຼຸບຂໍ້ມູນ',
            createdAt: Date.now() - 6 * 86400000,
        },
        {
            id: 'doc_sample_in_05',
            docNumber: `005/ສສ`,
            type: 'in',
            date: offsetDays(-12),
            org: 'ກົມບັນຊີກາງ',
            subject: 'ຊ້ອມຄວາມເຂົ້າໃຈການປະຕິບັດຕາມ ກ.ຈ.ຈ. ການຈັດຊື້ ຈັດຈ້າງ ແລະ ການບໍລິຫານພັດສະດຸພາກລັດ',
            category: 'ໜັງສືທາງລັດຖະການ',
            status: 'ປິດເລື່ອງ',
            urgency: 'normal',
            dueDate: offsetDays(-3),
            notes: 'ວຽນແຈ້ງທຸກກຸ່ມງານເພື່ອຮັບຊາບ ແລະ ຖືປະຕິບັດຕໍ່ໄປຮຽບຮ້ອຍແລ້ວ',
            createdAt: Date.now() - 12 * 86400000,
        },
        {
            id: 'doc_sample_out_01',
            docNumber: `006/ສສ`,
            type: 'out',
            date: offsetDays(-4),
            org: 'ສຳນັກງານ ກ.ພ.',
            subject: 'ໜັງສືຕອບຮັບການເຂົ້າຮ່ວມກອງປະຊຸມ ແລະ ແຈ້ງລາຍຊື່ຜູ້ຕາງໜ້າໜ່ວຍງານ',
            category: 'ໜັງສືທາງລັດຖະການ',
            status: 'ສົ່ງແລ້ວ',
            urgency: 'normal',
            notes: 'ຈັດສົ່ງຜ່ານລະບົບ e-Document ແລະ ໄປສະນີຕອບຮັບດ່ວນພິເສດ (EMS) ຮຽບຮ້ອຍແລ້ວ',
            createdAt: Date.now() - 4 * 86400000,
        },
        {
            id: 'doc_sample_out_02',
            docNumber: `007/ສສ`,
            type: 'out',
            date: offsetDays(-2),
            org: 'ປະຊາຊົນ ແລະ ໜ່ວຍງານພາຍນອກ',
            subject: 'ປະກາດມາດຕະການອຳນວຍຄວາມສະດວກ ແລະ ຫຼຸດຂັ້ນຕອນການໃຫ້ບໍລິການປະຊາຊົນ ປະຈຳປີ 2569',
            category: 'ແຈ້ງການ',
            status: 'ສົ່ງແລ້ວ',
            urgency: 'normal',
            notes: 'ເຜີຍແຜ່ທາງເວັບໄຊທ໌ຫຼັກຂອງໜ່ວຍງານ ແລະ ກະດານປະຊາສຳພັນ',
            createdAt: Date.now() - 2 * 86400000,
        },
        {
            id: 'doc_sample_out_03',
            docNumber: `008/ສສ`,
            type: 'out',
            date: offsetDays(0),
            org: 'ຄະນະກຳມະການກວດຮັບພັດສະດຸ',
            subject: 'ຄຳສັ່ງແຕ່ງຕັ້ງຄະນະກຳມະການກວດຮັບພັດສະດຸ ງານຈ້າງພັດທະນາລະບົບຄລາວ',
            category: 'ເອກະສານນິຕິກຳ(ຄຳສັ່ງ, ດຳລັດ)',
            status: 'ຮ່າງ',
            urgency: 'urgent',
            notes: 'ຢູ່ລະຫວ່າງກວດສອບລາຍຊື່ກຳມະການ ແລະ ສະເໜີຜູ້ບໍລິຫານລົງລາຍຊື່',
            createdAt: Date.now(),
        }
    ];
}

export async function seedSampleData() {
    const samples = getSampleSeedDocuments();
    for (const doc of samples) {
        await sSet(`doc:${doc.id}`, JSON.stringify(doc));
    }
    const year = new Date().getFullYear();
    const _be = toBE(year);
    await sSet(`meta:counter:in:${be}`, '5');
    await sSet(`meta:counter:out:${be}`, '3');
    return samples;
}