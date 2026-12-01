import React, { Suspense, lazy, useState, useRef, useEffect } from 'react';
import {
  Check,
  Trash2,
  Building,
  Download,
  Upload,
  Database,
  RefreshCw,
  AlertTriangle,
  Sparkles,
  FileSpreadsheet,
  Hash,
  Plus,
  Pencil,
  X,
  RotateCcw,
} from 'lucide-react';
import {
  OUTGOING_PREFIX_OPTIONS,
  toBE,
  getDigitsForType,
  formatDocNumber,
  getOutgoingPrefixes,
} from '../documentData.js';
import { peekCounter, setCounter } from '../api.js';
import { Btn, Field, inputClass } from './ui.jsx';
const ExcelImportModal = lazy(() => import('./ExcelImportModal.jsx'));

export default function SettingsPanel({
  settings,
  documents = [],
  onSave,
  onWipe,
  onSeedSample,
  onExportBackup,
  onImportBackup,
  onImportExcel,
}) {
  const [form, setForm] = useState(() => {
    const outgoingPrefixes = getOutgoingPrefixes(settings);
    return {
      ...settings,
      digitsIn: getDigitsForType(settings, 'in'),
      digitsOut: getDigitsForType(settings, 'out'),
      outgoingPrefixes,
      prefixOut: outgoingPrefixes.includes(settings?.prefixOut)
        ? settings.prefixOut
        : outgoingPrefixes[0],
    };
  });
  const [newPrefix, setNewPrefix] = useState('');
  const [editingIdx, setEditingIdx] = useState(null);
  const [editingVal, setEditingVal] = useState('');
  const [prefixError, setPrefixError] = useState('');
  const [saved, setSaved] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const [exportingBackup, setExportingBackup] = useState(false);
  const fileInputRef = useRef(null);

  const currentYearBE = String(toBE(new Date().getFullYear()));
  const [counterIn, setCounterIn] = useState(0);
  const [counterOut, setCounterOut] = useState(0);
  const [counterSaved, setCounterSaved] = useState(false);

  useEffect(() => {
    peekCounter('in', currentYearBE)
      .then((nextVal) => setCounterIn(Math.max(0, nextVal - 1)))
      .catch(() => { });
    peekCounter('out', currentYearBE)
      .then((nextVal) => setCounterOut(Math.max(0, nextVal - 1)))
      .catch(() => { });
  }, [currentYearBE]);

  const handleSaveCounters = async () => {
    try {
      await setCounter('in', currentYearBE, Math.max(0, parseInt(counterIn, 10) || 0));
      await setCounter('out', currentYearBE, Math.max(0, parseInt(counterOut, 10) || 0));
      setCounterSaved(true);
      setTimeout(() => setCounterSaved(false), 2000);
    } catch {
      alert('ບັນທຶກເລກທີປັດຈຸບັນບໍ່ສຳເລັດ');
    }
  };

  const digitsIn = getDigitsForType(form, 'in');
  const digitsOut = getDigitsForType(form, 'out');
  const outgoingPrefixes = getOutgoingPrefixes(form);
  const activePrefixOut = outgoingPrefixes.includes(form.prefixOut)
    ? form.prefixOut
    : outgoingPrefixes[0];
  const clampDigits = (val) => Math.max(1, Math.min(6, parseInt(val, 10) || 1));
  const cleanPrefix = (val) => String(val || '').trim().replace(/^\/+/, '');

  const handleAddPrefix = () => {
    const cleaned = cleanPrefix(newPrefix);
    if (!cleaned) return;
    if (outgoingPrefixes.includes(cleaned)) {
      setPrefixError(`ຊື່ຫຍໍ້ "/${cleaned}" ມີຢູ່ແລ້ວ`);
      return;
    }
    setPrefixError('');
    setForm((prev) => ({
      ...prev,
      outgoingPrefixes: [...getOutgoingPrefixes(prev), cleaned],
    }));
    setNewPrefix('');
  };

  const handleStartEditPrefix = (idx, value) => {
    setPrefixError('');
    setEditingIdx(idx);
    setEditingVal(value);
  };

  const handleSaveEditPrefix = (idx) => {
    const cleaned = cleanPrefix(editingVal);
    if (!cleaned) {
      setPrefixError('ກະລຸນາລະບຸຊື່ຫຍໍ້');
      return;
    }
    const oldVal = outgoingPrefixes[idx];
    if (cleaned !== oldVal && outgoingPrefixes.includes(cleaned)) {
      setPrefixError(`ຊື່ຫຍໍ້ "/${cleaned}" ມີຢູ່ແລ້ວ`);
      return;
    }
    setPrefixError('');
    setForm((prev) => {
      const list = [...getOutgoingPrefixes(prev)];
      list[idx] = cleaned;
      return {
        ...prev,
        outgoingPrefixes: list,
        prefixOut: prev.prefixOut === oldVal ? cleaned : prev.prefixOut,
      };
    });
    setEditingIdx(null);
    setEditingVal('');
  };

  const handleDeletePrefix = (idx) => {
    if (outgoingPrefixes.length <= 1) {
      setPrefixError('ຕ້ອງມີຊື່ຫຍໍ້ຂາອອກຢ່າງໜ້ອຍ 1 ລາຍການ');
      return;
    }
    setPrefixError('');
    const removed = outgoingPrefixes[idx];
    const nextList = outgoingPrefixes.filter((_, i) => i !== idx);
    setForm((prev) => ({
      ...prev,
      outgoingPrefixes: nextList,
      prefixOut: prev.prefixOut === removed ? nextList[0] : prev.prefixOut,
    }));
    if (editingIdx === idx) {
      setEditingIdx(null);
      setEditingVal('');
    }
  };

  const handleResetPrefixes = () => {
    setPrefixError('');
    setEditingIdx(null);
    const defaults = [...OUTGOING_PREFIX_OPTIONS];
    setForm((prev) => ({
      ...prev,
      outgoingPrefixes: defaults,
      prefixOut: defaults.includes(prev.prefixOut) ? prev.prefixOut : defaults[0],
    }));
  };

  const handleSave = () => {
    onSave({
      ...form,
      digits: digitsIn,
      digitsIn,
      digitsOut,
      outgoingPrefixes,
      prefixOut: activePrefixOut,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleFileImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (onImportBackup) {
          onImportBackup(parsed);
        }
      } catch {
        alert('ບໍ່ສາມາດອ່ານໄຟລ໌ສຳຮອງໄດ້ ກະລຸນາກວດສອບໄຟລ໌ໃຫ້ຖືກຕ້ອງ');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Page Title */}
      <div className="pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-thai">
          ການຕັ້ງຄ່າລະບົບ
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          ກຳນົດຮູບແບບເລກທີເອກະສານ ແລະ ການຈັດການຂໍ້ມູນ
        </p>
      </div>

      {/* Section 0: Organization Info */}
      <div className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs space-y-4">
        <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 font-thai flex items-center gap-2">
          <Building size={18} className="text-green-700 dark:text-green-500" />
          ຂໍ້ມູນໜ່ວຍງານ
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="ກົມກອງ">
            <input
              type="text"
              className={inputClass}
              value={form.orgName || ''}
              onChange={(e) => setForm({ ...form, orgName: e.target.value })}
              placeholder="ກົມສື່ສານ ປ້ອງກັນຄວາມສະຫງົບ"
            />
          </Field>

          <Field label="ພາກສ່ວນ">
            <input
              type="text"
              className={inputClass}
              value={form.department || ''}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              placeholder="ພະແນກຄຸ້ມຄອງລະບົບຄອມພິວເຕີ"
            />
          </Field>
        </div>

        <div className="flex items-center gap-3">
          <Btn variant="primary" size="sm" onClick={handleSave}>
            <Check size={14} /> ບັນທຶກການຕັ້ງຄ່າ
          </Btn>
          {saved && (
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              ✓ ບັນທຶກການຕັ້ງຄ່າສຳເລັດ
            </span>
          )}
        </div>
      </div>

      {/* Section 1: Number Format */}
      <div className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs space-y-4">
        <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 font-thai flex items-center gap-2">
          <Building size={18} className="text-green-700 dark:text-green-500" />
          ຮູບແບບເລກທີເອກະສານ
        </h3>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Incoming Numbering */}
            <div className="p-4 rounded-xl border border-green-200/80 dark:border-green-900/50 bg-green-50/40 dark:bg-green-950/15 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-green-800 dark:text-green-400">
                  ເອກະສານຂາເຂົ້າ
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-green-100 text-green-900 dark:bg-green-950/60 dark:text-green-300 border border-green-200 dark:border-green-900 text-xs font-semibold font-tabular-nums">
                  {formatDocNumber(1, form.prefixIn || 'ສສ', digitsIn)}
                </span>
              </div>

              <Field label="ຊື່ຫຍໍ້ຂາເຂົ້າ">
                <input
                  type="text"
                  className={inputClass}
                  value={form.prefixIn}
                  onChange={(e) => setForm({ ...form, prefixIn: e.target.value })}
                  placeholder="ສສ"
                />
              </Field>

              <Field label="ຈຳນວນຫຼັກຕົວເລກຂາເຂົ້າ (1–6 ຫຼັກ)">
                <input
                  type="number"
                  min={1}
                  max={6}
                  className={inputClass}
                  value={digitsIn}
                  onChange={(e) =>
                    setForm({ ...form, digitsIn: clampDigits(e.target.value) })
                  }
                />
              </Field>
            </div>

            {/* Outgoing Numbering */}
            <div className="p-4 rounded-xl border border-red-200/80 dark:border-red-900/50 bg-red-50/40 dark:bg-red-950/15 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-red-800 dark:text-red-400">
                  ເອກະສານຂາອອກ
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-red-100 text-red-900 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-900 text-xs font-semibold font-tabular-nums">
                  {formatDocNumber(1, activePrefixOut, digitsOut)}
                </span>
              </div>

              <Field label="ຊື່ຫຍໍ້ເລີ່ມຕົ້ນຂາອອກ">
                <select
                  className={inputClass}
                  value={activePrefixOut}
                  onChange={(e) => setForm({ ...form, prefixOut: e.target.value })}
                >
                  {outgoingPrefixes.map((p) => (
                    <option key={p} value={p}>
                      /{p}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="ຈຳນວນຫຼັກຕົວເລກຂາອອກ (1–6 ຫຼັກ)">
                <input
                  type="number"
                  min={1}
                  max={6}
                  className={inputClass}
                  value={digitsOut}
                  onChange={(e) =>
                    setForm({ ...form, digitsOut: clampDigits(e.target.value) })
                  }
                />
              </Field>
            </div>
          </div>

          {/* Manage Outgoing Prefix List */}
          <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  ຈັດການລາຍການຊື່ຫຍໍ້ເອກະສານຂາອອກ ({outgoingPrefixes.length})
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  ເພີ່ມ, ແກ້ໄຂ ຫຼື ລຶບຊື່ຫຍໍ້ທີ່ສະແດງໃນຕົວເລືອກຂາອອກ (ກົດບັນທຶກການຕັ້ງຄ່າເພື່ອນຳໃຊ້)
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetPrefixes}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <RotateCcw size={12} /> ຄືນຄ່າເລີ່ມຕົ້ນ
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newPrefix}
                onChange={(e) => {
                  setNewPrefix(e.target.value);
                  if (prefixError) setPrefixError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddPrefix();
                  }
                }}
                placeholder="ເພີ່ມຊື່ຫຍໍ້ໃໝ່ ເຊັ່ນ: ພກສ"
                className={`${inputClass} flex-1`}
              />
              <Btn variant="secondary" size="sm" onClick={handleAddPrefix}>
                <Plus size={14} /> ເພີ່ມ
              </Btn>
            </div>

            {prefixError && (
              <p className="text-xs text-red-600 dark:text-red-400">{prefixError}</p>
            )}

            <div className="flex flex-wrap gap-2">
              {outgoingPrefixes.map((p, idx) =>
                editingIdx === idx ? (
                  <div
                    key={`${p}-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-red-400 dark:border-red-600 bg-white dark:bg-slate-900"
                  >
                    <span className="text-xs text-slate-400">/</span>
                    <input
                      type="text"
                      autoFocus
                      value={editingVal}
                      onChange={(e) => setEditingVal(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveEditPrefix(idx);
                        } else if (e.key === 'Escape') {
                          setEditingIdx(null);
                          setEditingVal('');
                        }
                      }}
                      className="w-20 bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveEditPrefix(idx)}
                      title="ຢືນຢັນ"
                      className="p-0.5 text-emerald-600 hover:text-emerald-700 cursor-pointer"
                    >
                      <Check size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingIdx(null);
                        setEditingVal('');
                      }}
                      title="ຍົກເລີກ"
                      className="p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ) : (
                  <div
                    key={p}
                    className={`inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg border text-xs font-semibold ${p === activePrefixOut
                      ? 'border-red-300 dark:border-red-800 bg-red-100/80 dark:bg-red-950/50 text-red-900 dark:text-red-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                      }`}
                  >
                    <span>/{p}</span>
                    <button
                      type="button"
                      onClick={() => handleStartEditPrefix(idx, p)}
                      title={`ແກ້ໄຂ /${p}`}
                      className="p-1 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePrefix(idx)}
                      title={`ລຶບ /${p}`}
                      className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Live Preview Box */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-2">
              ຕົວຢ່າງເລກທີເອກະສານທີ່ຈະສ້າງອັດຕະໂນມັດ
            </span>
            <div className="flex flex-wrap items-center gap-4 text-sm font-tabular-nums font-semibold">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-thai">ເອກະສານຂາເຂົ້າ ({digitsIn} ຫຼັກ):</span>
                <span className="px-3 py-1 rounded-lg bg-green-100 text-green-900 dark:bg-green-950/60 dark:text-green-300 border border-green-200 dark:border-green-950">
                  {formatDocNumber(1, form.prefixIn || 'ສສ', digitsIn)}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-slate-500 font-thai">ເອກະສານຂາອອກ ({digitsOut} ຫຼັກ):</span>
                {outgoingPrefixes.slice(0, 4).map((p) => (
                  <span key={p} className="px-2.5 py-1 rounded-lg bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-900 text-xs">
                    {formatDocNumber(1, p, digitsOut)}
                  </span>
                ))}
                {outgoingPrefixes.length > 4 && (
                  <span className="text-xs text-slate-400">...+{outgoingPrefixes.length - 4}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Btn variant="primary" onClick={handleSave}>
              <Check size={14} /> ບັນທຶກການຕັ້ງຄ່າ
            </Btn>
            {saved && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                ✓ ບັນທຶກການຕັ້ງຄ່າສຳເລັດ
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Section 1.5: Counter Management */}
      <div className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs space-y-4">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 font-thai flex items-center gap-2">
            <Hash size={18} className="text-green-700 dark:text-green-500" />
            ຕັ້ງຄ່າເລກທີລ່າສຸດ (ປີ {currentYearBE})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            ກຳນົດເລກທີປັດຈຸບັນທີ່ໃຊ້ໄປແລ້ວ (ເອກະສານໃໝ່ຕໍ່ໄປຈະນັບຕໍ່ຈາກເລກນີ້ +1)
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="ເລກທີຂາເຂົ້າລ່າສຸດ"
            hint={`ສະບັບຕໍ່ໄປ: ${formatDocNumber((parseInt(counterIn, 10) || 0) + 1, form.prefixIn || 'ສສ', digitsIn)}`}
          >
            <input
              type="number"
              min={0}
              className={inputClass}
              value={counterIn}
              onChange={(e) => setCounterIn(e.target.value)}
            />
          </Field>

          <Field
            label="ເລກທີຂາອອກລ່າສຸດ"
            hint={`ສະບັບຕໍ່ໄປ: ${formatDocNumber((parseInt(counterOut, 10) || 0) + 1, activePrefixOut, digitsOut)}`}
          >
            <input
              type="number"
              min={0}
              className={inputClass}
              value={counterOut}
              onChange={(e) => setCounterOut(e.target.value)}
            />
          </Field>
        </div>

        <div className="flex items-center gap-3">
          <Btn variant="secondary" onClick={handleSaveCounters}>
            <Check size={14} /> ບັນທຶກເລກທີ Counter
          </Btn>
          {counterSaved && (
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              ✓ ອັບເດດເລກທີສຳເລັດ
            </span>
          )}
        </div>
      </div>

      {/* Section 2: Backup, Restore & Sample Demo Data */}
      <div className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs space-y-4">
        <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 font-thai flex items-center gap-2">
          <Database size={18} className="text-green-700 dark:text-green-500" />
          ການສຳຮອງຂໍ້ມູນ ແລະ ການທົດສອບລະບົບ
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
              ສຳຮອງຂໍ້ມູນ (Backup JSON)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              ດາວໂຫຼດຂໍ້ມູນເອກະສານ ແລະ ການຕັ້ງຄ່າທັງໝົດເກັບໄວ້ໃນຄອມພິວເຕີ
            </p>
            <Btn
              variant="secondary"
              size="sm"
              disabled={exportingBackup}
              onClick={async () => {
                if (!onExportBackup || exportingBackup) return;
                setExportingBackup(true);
                try {
                  await onExportBackup();
                } finally {
                  setExportingBackup(false);
                }
              }}
            >
              <Download size={14} /> {exportingBackup ? 'ກຳລັງສ້າງໄຟລ໌ສຳຮອງ...' : 'ດາວໂຫຼດໄຟລ໌ສຳຮອງ'}
            </Btn>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
              ກູ້ຄືນຂໍ້ມູນ (Restore JSON)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              ນຳເຂົ້າໄຟລ໌ສຳຮອງເພື່ອກູ້ຄືນປະຫວັດ ແລະ ຂໍ້ມູນເອກະສານທັງໝົດ
            </p>
            <Btn
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
            >
              <Upload size={14} /> ນຳເຂົ້າໄຟລ໌ສຳຮອງ
            </Btn>
            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>

          {onImportExcel && (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 sm:col-span-2">
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                <FileSpreadsheet size={16} className="text-green-700 dark:text-green-500" />
                ນຳເຂົ້າຂໍ້ມູນຈາກ Excel / CSV
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                ອັບໂຫຼດຂໍ້ມູນເອກະສານຈາກໄຟລ໌ Excel (.xlsx, .xls) ຫຼື .csv ເຂົ້າສູ່ຖານຂໍ້ມູນໂດຍກົງ
              </p>
              <Btn
                variant="secondary"
                size="sm"
                onClick={() => setExcelModalOpen(true)}
              >
                <Upload size={14} /> ເປີດໜ້ານຳເຂົ້າ Excel / CSV
              </Btn>
            </div>
          )}
        </div>

        {/* Load Sample Demo Data */}
        <div className="p-4 rounded-xl border border-green-200/80 dark:border-green-950/60 bg-green-50/40 dark:bg-green-950/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-green-950 dark:text-green-200 flex items-center gap-1.5">
              <Sparkles size={16} className="text-green-700" />
              ໂຫຼດຂໍ້ມູນຕົວຢ່າງ (Sample Demo Data)
            </h4>
            <p className="text-xs text-green-800/80 dark:text-green-300/80 mt-0.5">
              ສ້າງຊຸດເອກະສານຕົວຢ່າງເພື່ອທົດສອບການເຮັດວຽກຂອງ Dashboard ແລະ ລາຍງານ
            </p>
          </div>
          <Btn
            variant="primary"
            size="sm"
            onClick={onSeedSample}
          >
            <RefreshCw size={14} /> ໂຫຼດຂໍ້ມູນຕົວຢ່າງ
          </Btn>
        </div>
      </div>

      {/* Section 3: Danger Zone */}
      <div className="p-5 sm:p-6 rounded-2xl border border-red-200/80 dark:border-red-900/50 bg-red-50/30 dark:bg-red-950/10 shadow-2xs space-y-3">
        <h3 className="font-bold text-base text-red-700 dark:text-red-400 font-thai flex items-center gap-2">
          <AlertTriangle size={18} />
          ເຂດອັນຕະລາຍ (Danger Zone)
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          ການລຶບຂໍ້ມູນຈະລຶບເອກະສານ ແລະ ສະຖິຕິທັງໝົດອອກຈາກບັນຊີ ຫຼັງເຮັດແລ້ວບໍ່ສາມາດຍົກເລີກໄດ້
        </p>

        {confirmWipe ? (
          <div className="flex items-center gap-2.5 pt-2">
            <span className="text-xs font-semibold text-red-700 dark:text-red-300">
              ຢືນຢັນການລຶບຂໍ້ມູນທັງໝົດ?
            </span>
            <Btn
              variant="danger"
              size="sm"
              onClick={() => {
                onWipe();
                setConfirmWipe(false);
              }}
            >
              ຢືນຢັນລຶບຂໍ້ມູນທັງໝົດ
            </Btn>
            <Btn
              variant="ghost"
              size="sm"
              onClick={() => setConfirmWipe(false)}
            >
              ຍົກເລີກ
            </Btn>
          </div>
        ) : (
          <Btn
            variant="danger"
            size="sm"
            onClick={() => setConfirmWipe(true)}
          >
            <Trash2 size={14} /> ລຶບຂໍ້ມູນເອກະສານທັງໝົດໃນລະບົບ
          </Btn>
        )}
      </div>

      {excelModalOpen && (
        <Suspense fallback={null}>
          <ExcelImportModal
            defaultType="auto"
            existingDocs={documents}
            onClose={() => setExcelModalOpen(false)}
            onImport={onImportExcel}
          />
        </Suspense>
      )}
    </div>
  );
}
