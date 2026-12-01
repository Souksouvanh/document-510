import { useEffect, useState } from "react";
import { getDocumentHistory } from "../api.js";

const ACTION_LABEL = {
    CREATE: "ສ້າງເອກະສານ",
    UPDATE: "ແກ້ໄຂ",
    STATUS: "ປ່ຽນສະຖານະ",
    DELETE: "ລົບ",
};

const FIELD_LABEL = {
    docNumber: "ເລກທີລົງທະບຽນ",
    incomingNo: "ເລກທີເອກະສານເຂົ້າ",
    docCode: "ເລກທີເອກະສານ",
    docDate: "ລົງວັນທີ",
    type: "ປະເພດ",
    date: "ວັນທີ",
    org: "ພາກສ່ວນ",
    subject: "ຫົວຂໍ້ເອກະສານ",
    category: "ປະເພດເອກະສານ",
    status: "ສະຖານະ",
    urgency: "ຄວາມຮີບດ່ວນ",
    dueDate: "ກຳນົດ",
    signer: "ລົງລາຍເຊັນ",
    signDate: "ວັນທີເຊັນ",
    assignedTo: "ມອບໃຫ້ພະແນກ",
    staffContent: "ພະແນກ - ເນື້ອໃນ",
    receiverName: "ຊື່ເຊັນຮັບ",
    copyType: "ຮູບແບບເອກະສານ",
    outgoingPrefix: "ຊື່ຫຍໍ້ຂາອອກ",
    notes: "ໝາຍເຫດ",
    fileName: "ຊື່ໄຟລ໌",
    fileType: "ປະເພດໄຟລ໌",
    fileData: "ໄຟລ໌ແນບ",
};

function changedFields(details) {
    try {
        const d = typeof details === "string" ? JSON.parse(details) : details || null;
        if (!d?.fields?.length) return [];
        return d.fields.map((f) => {
            const label = FIELD_LABEL[f] || f;
            const v = d.diff?.[f];
            return v ? `${label}: ${v.from || "-"} → ${v.to || "-"}` : label;
        });
    } catch {
        return [];
    }
}

export default function DocHistory({ documentId }) {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        Promise.resolve()
            .then(() => {
                if (cancelled) return null;
                setLoading(true);
                setError("");
                return getDocumentHistory(documentId);
            })
            .then((data) => {
                if (!cancelled && data) setLogs(data);
            })
            .catch((e) => !cancelled && setError(e.message))
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [documentId]);

    return (
        <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                ປະຫວັດເອກະສານ
            </span>

            <div className="mt-1 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-sm">
                {loading && <p className="p-3.5 text-slate-500">ກຳລັງໂຫຼດ...</p>}
                {error && <p className="p-3.5 text-red-600 dark:text-red-400">{error}</p>}
                {!loading && !error && logs.length === 0 && (
                    <p className="p-3.5 text-slate-500">ຍັງບໍ່ມີປະຫວັດ</p>
                )}

                {logs.length > 0 && (
                    <ul className="divide-y divide-slate-200/70 dark:divide-slate-700/60 max-h-48 overflow-y-auto">
                        {logs.map((log) => {
                            const changed = changedFields(log.details);
                            return (
                                <li key={log.id} className="px-3.5 py-2.5">
                                    <div className="text-slate-800 dark:text-slate-200">
                                        <span className="font-semibold">
                                            {ACTION_LABEL[log.action] || log.action}
                                        </span>
                                        {log.userName && (
                                            <span className="text-slate-500 dark:text-slate-400">
                                                {" "}ໂດຍ {log.userName}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-slate-400">
                                        {new Date(log.createdAt).toLocaleString()}
                                    </div>

                                    {changed.length > 0 && (
                                        <div className="text-xs text-slate-500 dark:text-slate-400">
                                            {changed.map((line, i) => (
                                                <div key={i}>{line}</div>
                                            ))}
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
}