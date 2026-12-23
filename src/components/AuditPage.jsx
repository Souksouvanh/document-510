import { useEffect, useState } from "react";
import { getAuditLogs } from "../api.js";
import { todayISO } from "../documentData.js";
const PAGE_SIZE = 25;

const ACTIONS = ["CREATE", "UPDATE", "DELETE", "LOGIN", "LOGOUT", "FORCE_LOGOUT"];
const ENTITIES = ["Document", "User", "Settings", "Counter"];

const ACTION_STYLE = {
    CREATE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    UPDATE: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    DELETE: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
    LOGIN: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
    LOGOUT: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    FORCE_LOGOUT: "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300",
};

const ACTION_LABEL = {
    CREATE: "ສ້າງ",
    UPDATE: "ແກ້ໄຂ",
    DELETE: "ລົບ",
    LOGIN: "ເຂົ້າລະບົບ",
    LOGOUT: "ອອກລະບົບ",
    FORCE_LOGOUT: "ບັງຄັບອອກ",
};

const ENTITY_LABEL = {
    Document: "ເອກະສານ",
    User: "ຜູ້ໃຊ້",
    Settings: "ການຕັ້ງຄ່າ",
    Counter: "ຕົວນັບເລກທີ",
};

const DETAIL_KEY_LABEL = {
    docNumber: "ເລກທີ",
    subject: "ເລື່ອງ",
    username: "ຊື່ຜູ້ໃຊ້",
    role: "ສິດ",
    changed: "ແກ້ໄຂ",
    fields: "ຟິວທີ່ແກ້",
    type: "ປະເພດ",
    value: "ຄ່າ",
};

const fmt = (d) => {
    try {
        return new Date(d).toLocaleString("en-GB");
    } catch {
        return String(d ?? "");
    }
};

const detailText = (v) => {
    if (v == null || v === "") return "";
    let obj = v;
    if (typeof v === "string") {
        try {
            obj = JSON.parse(v);
        } catch {
            return v;
        }
    }
    if (typeof obj !== "object" || obj === null) return String(obj);

    const parts = [];
    for (const [k, val] of Object.entries(obj)) {
        if (k === "diff" && val && typeof val === "object") {
            const diffStr = Object.entries(val)
                .map(([f, d]) => `${f}: ${d?.from || "-"} → ${d?.to || "-"}`)
                .join(", ");
            if (diffStr) parts.push(diffStr);
            continue;
        }
        const label = DETAIL_KEY_LABEL[k] || k;
        const formatted = Array.isArray(val) ? val.join(", ") : String(val ?? "-");
        parts.push(`${label}: ${formatted}`);
    }
    return parts.join(" · ");
};

const field =
    "px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:border-green-500";
const btn =
    "px-3.5 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

export default function AuditPage() {
    const [items, setItems] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [exporting, setExporting] = useState(false);
    const [search, setSearch] = useState("");
    const [q, setQ] = useState(""); // debounced search
    const [action, setAction] = useState("");
    const [entity, setEntity] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");

    // Wait until typing stops before searching
    useEffect(() => {
        const trimmed = search.trim();
        const t = setTimeout(() => {
            setQ((prev) => {
                if (prev !== trimmed) setPage(1);
                return trimmed;
            });
        }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            setError("");
            try {
                const data = await getAuditLogs({
                    page,
                    pageSize: PAGE_SIZE,
                    q,
                    action,
                    entity,
                    from,
                    to,
                });
                if (cancelled) return;
                setItems(data?.items ?? []);
                setTotal(data?.total ?? 0);
            } catch (e) {
                if (!cancelled) setError(e?.message || "ໂຫຼດປະຫວັດການໃຊ້ງານບໍ່ສຳເລັດ");
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [page, q, action, entity, from, to, reloadKey]);

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const hasFilters = search || action || entity || from || to;

    const clearFilters = () => {
        setSearch("");
        setQ("");
        setAction("");
        setEntity("");
        setFrom("");
        setTo("");
        setPage(1);
    };

    const th =
        "text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap";
    const td = "px-4 py-3 align-top";

    async function exportCsv() {
        setExporting(true);
        try {
            const all = [];
            for (let p = 1; p <= 50; p++) { // safety cap: 5,000 rows
                const data = await getAuditLogs({ page: p, pageSize: 100, q, action, entity, from, to });
                const batch = data?.items ?? [];
                all.push(...batch);
                if (batch.length === 0 || all.length >= (data?.total ?? 0)) break;
            }

            const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
            const header = ["Time", "User", "Action", "Type", "Record ID", "Details"];
            const lines = all.map((l) =>
                [
                    fmt(l.createdAt),
                    l.userName ?? l.userId ?? "",
                    l.action,
                    l.entity,
                    l.entityId ?? "",
                    detailText(l.details),
                ]
                    .map(esc)
                    .join(",")
            );

            // "\uFEFF" makes Excel read Lao text correctly
            const csv = "\uFEFF" + [header.map(esc).join(","), ...lines].join("\r\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `audit_log_${todayISO()}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (e) {
            setError(e?.message || "ສົ່ງອອກບໍ່ສຳເລັດ");
        } finally {
            setExporting(false);
        }
    }

    return (
        <div className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-2 items-center">
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ຄົ້ນຫາຜູ້ໃຊ້ ຫຼື ລາຍລະອຽດ"
                    className={`${field} min-w-[220px]`}
                />
                <select
                    value={action}
                    onChange={(e) => {
                        setAction(e.target.value);
                        setPage(1);
                    }}
                    className={field}
                >
                    <option value="">ທຸກການກະທຳ</option>
                    {ACTIONS.map((a) => (
                        <option key={a} value={a}>
                            {ACTION_LABEL[a] || a} ({a})
                        </option>
                    ))}
                </select>
                <select
                    value={entity}
                    onChange={(e) => {
                        setEntity(e.target.value);
                        setPage(1);
                    }}
                    className={field}
                >
                    <option value="">ທຸກປະເພດ</option>
                    {ENTITIES.map((a) => (
                        <option key={a} value={a}>
                            {ENTITY_LABEL[a] || a}
                        </option>
                    ))}
                </select>
                <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    ຈາກ
                    <input
                        type="date"
                        value={from}
                        onChange={(e) => {
                            setFrom(e.target.value);
                            setPage(1);
                        }}
                        className={field}
                    />
                </label>
                <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    ເຖິງ
                    <input
                        type="date"
                        value={to}
                        onChange={(e) => {
                            setTo(e.target.value);
                            setPage(1);
                        }}
                        className={field}
                    />
                </label>
                {hasFilters && (
                    <button type="button" onClick={clearFilters} className={btn}>
                        ລ້າງຕົວກອງ
                    </button>
                )}
                <button type="button" onClick={() => setReloadKey((k) => k + 1)} className={btn}>
                    ໂຫຼດໃໝ່
                </button>
                <button
                    type="button"
                    onClick={exportCsv}
                    disabled={exporting || loading}
                    className={btn}
                >
                    {exporting ? "ກຳລັງສົ່ງອອກ..." : "ສົ່ງອອກ CSV"}
                </button>
            </div>

            {error && (
                <div className="px-4 py-3 rounded-xl text-sm bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300">
                    {error}
                </div>
            )}

            {/* Table */}
            <div
                className={`overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-opacity ${loading ? "opacity-60" : ""
                    }`}
            >
                <table className="w-full text-sm text-slate-800 dark:text-slate-200">
                    <thead className="border-b border-slate-200 dark:border-slate-800">
                        <tr>
                            <th className={th}>ເວລາ</th>
                            <th className={th}>ຜູ້ໃຊ້</th>
                            <th className={th}>ການກະທຳ</th>
                            <th className={th}>ລາຍການ</th>
                            <th className={th}>ລາຍລະອຽດ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {!loading && items.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                                    {hasFilters ? "ບໍ່ພົບລາຍການທີ່ກົງກັບຕົວກອງ" : "ຍັງບໍ່ມີປະຫວັດ"}
                                </td>
                            </tr>
                        )}
                        {items.map((l) => (
                            <tr
                                key={l.id}
                                className="border-b border-slate-100 dark:border-slate-800/70 last:border-0"
                            >
                                <td className={`${td} whitespace-nowrap`}>{fmt(l.createdAt)}</td>
                                <td className={td}>{l.userName ?? l.userId ?? "-"}</td>
                                <td className={td}>
                                    <span
                                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${ACTION_STYLE[l.action] ||
                                            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                            }`}
                                    >
                                        {ACTION_LABEL[l.action] || l.action}
                                    </span>
                                </td>
                                <td className={td}>
                                    {ENTITY_LABEL[l.entity] || l.entity}
                                    {l.entityId ? ` #${String(l.entityId).slice(0, 14)}` : ""}
                                </td>
                                <td className={`${td} text-slate-500 dark:text-slate-400 break-all`}>
                                    {detailText(l.details)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
                <span>ທັງໝົດ {total} ລາຍການ</span>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        className={btn}
                        disabled={page <= 1 || loading}
                        onClick={() => setPage((p) => p - 1)}
                    >
                        ກ່ອນໜ້າ
                    </button>
                    <span>
                        {page} / {totalPages}
                    </span>
                    <button
                        type="button"
                        className={btn}
                        disabled={page >= totalPages || loading}
                        onClick={() => setPage((p) => p + 1)}
                    >
                        ຖັດໄປ
                    </button>
                </div>
            </div>
        </div>
    );


}