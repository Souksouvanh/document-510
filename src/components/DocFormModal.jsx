import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Inbox,
  Send,
  X,
  Check,
  Upload,
  Trash2,
  FileText,
  Hash,
  Search,
  ChevronDown,
} from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  DEFAULT_SETTINGS,
  DEPARTMENT_OPTIONS,
  INTERNAL_ORG_OPTIONS,
  EXTERNAL_ORG_SUGGESTIONS,
  STATUS_IN,
  STATUS_OUT,
  URGENCY_LEVELS,
  todayISO,
  toBE,
  getDigitsForType,
  formatDocNumber,
  getOutgoingPrefixes,
} from '../documentData.js';
import { Btn, Field, inputClass } from './ui.jsx';
import AttachmentPreview from './AttachmentPreview.jsx';
import { peekCounter } from '../api.js';

export default function DocFormModal({
  initial,
  defaultType = 'in',
  existingDocs = [],
  settings = DEFAULT_SETTINGS,
  onClose,
  onSave,
}) {
  const isEdit = !!initial;

  const outgoingPrefixes = Array.from(
    new Set([
      ...getOutgoingPrefixes(settings),
      ...(initial?.outgoingPrefix ? [initial.outgoingPrefix] : []),
    ])
  );
  const defaultOutPrefix = outgoingPrefixes.includes(settings?.prefixOut)
    ? settings.prefixOut
    : outgoingPrefixes[0];

  const [form, setForm] = useState(() => {
    if (initial) {
      return {
        ...initial,
        incomingNo: initial.incomingNo || (initial.type === 'in' ? initial.docNumber || '' : ''),
        docCode: initial.docCode || '',
        docDate: initial.docDate || '',
        signer: initial.signer || initial.signedBy || '',
        signDate: initial.signDate || '',
        assignedTo: initial.assignedTo || '',
        staffContent: initial.staffContent || '',
        receiverName: initial.receiverName || '',
        copyType: initial.copyType || 'ບໍ່ສຳເນົາ',
        outgoingPrefix: initial.outgoingPrefix || defaultOutPrefix,
      };
    }
    return {
      type: defaultType,
      date: todayISO(),
      incomingNo: '',
      docCode: '',
      docDate: '',
      signer: '',
      signDate: '',
      assignedTo: '',
      staffContent: '',
      receiverName: '',
      copyType: 'ບໍ່ສຳເນົາ',
      outgoingPrefix: defaultOutPrefix,
      org: '',
      subject: '',
      category: CATEGORY_OPTIONS[0],
      urgency: 'normal',
      status: defaultType === 'in' ? STATUS_IN[0] : STATUS_OUT[0],
      dueDate: '',
      notes: '',
      fileName: '',
      fileType: '',
      fileData: '',
    };

});

  const [isDirty, setIsDirty] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const setField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setIsDirty(true);
  };

  const [fileError, setFileError] = useState('');
  const [dragging, setDragging] = useState(false); // NEW
  const [validated, setValidated] = useState(false);
  const [previewNumber, setPreviewNumber] = useState(null);
  const [orgScope, setOrgScope] = useState(() => {
    if (initial?.org && !INTERNAL_ORG_OPTIONS.includes(initial.org)) {
      return 'external';
    }
    return 'internal';
  });
  
  const [orgDropdownOpen, setOrgDropdownOpen] = useState(false);
  const [orgSearch, setOrgSearch] = useState('');
  const orgDropdownRef = useRef(null);

  const filteredInternalOrgs = INTERNAL_ORG_OPTIONS.filter((u) =>
    u.toLowerCase().includes(orgSearch.trim().toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (orgDropdownRef.current && !orgDropdownRef.current.contains(e.target)) {
        setOrgDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const externalSuggestions = Array.from(
    new Set([
      ...existingDocs.map((d) => d.org).filter(Boolean),
      ...EXTERNAL_ORG_SUGGESTIONS,
    ].filter((o) => o && !INTERNAL_ORG_OPTIONS.includes(o)))
  );

  // Check for duplicate doc number when user types manually
  const duplicateWarning = (() => {
    const raw = form.type === 'in'
      ? (form.incomingNo || '').trim()
      : (form.docCode || form.docNumber || '').trim();
    if (!raw) return null;
    const prefix = form.outgoingPrefix || defaultOutPrefix;
    const outDigits = getDigitsForType(settings, 'out');
    const normalizedOut = /^\d+$/.test(raw) ? formatDocNumber(raw, prefix, outDigits) : raw;
    const exists = existingDocs.some(
      (d) =>
        d.id !== initial?.id &&
        d.type === form.type &&
        (d.docNumber === raw ||
          d.incomingNo === raw ||
          d.docCode === raw ||
          (form.type === 'out' && (d.docNumber === normalizedOut || d.docCode === normalizedOut)))
    );
    return exists ? '⚠️ ເລກທີນີ້ມີຢູ່ໃນລະບົບແລ້ວ' : null;
  })();

  // Fetch the next doc number preview (without incrementing) when creating new
  useEffect(() => {
    if (isEdit) return;
    const type = form.type;
    const baseYear = form.date
      ? new Date(form.date + 'T00:00:00').getFullYear()
      : new Date().getFullYear();
    const year = String(toBE(Number.isNaN(baseYear) ? new Date().getFullYear() : baseYear));
    peekCounter(type, year)
      .then((n) => {
        const digits = getDigitsForType(settings, type);
        const prefix = type === 'in'
          ? (settings?.prefixIn || 'ສສ')
          : (form.outgoingPrefix || defaultOutPrefix);
        setPreviewNumber(formatDocNumber(n, prefix, digits));
      })
      .catch(() => setPreviewNumber(null));
  }, [isEdit, form.type, form.date, form.outgoingPrefix, defaultOutPrefix, settings]);


  const handleTypeChange = (newType) => {
    setForm((prev) => ({
      ...prev,
      type: newType,
      status: newType === 'in' ? STATUS_IN[0] : STATUS_OUT[0],
      docNumber: '',
      incomingNo: '',
      docCode: '',
      signer: '',
      signDate: '',
      assignedTo: '',
      staffContent: '',
      receiverName: '',
    }));
  };

  // CHANGED: shared by file picker and drag-and-drop
  const processFile = (file) => {
    if (!file) return;
    setFileError('');

    const okType = file.type.startsWith('image/') || file.type === 'application/pdf';
    if (!okType) {
      setFileError('ຮອງຮັບສະເພາະຮູບພາບ ຫຼື PDF ເທົ່ານັ້ນ');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError('ຂະໜາດໄຟລ໌ເກີນ 5MB ກະລຸນາເລືອກໄຟລ໌ທີ່ນ້ອຍກວ່າ');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        fileName: file.name,
        fileType: file.type,
        fileData: reader.result,
      }));
      setIsDirty(true);
    };
    reader.readAsDataURL(file);
  };

  const handleFile = (e) => {
    processFile(e.target.files?.[0]);
    e.target.value = ''; // allows re-selecting the same file after removing it
  };

  // NEW
  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    processFile(e.dataTransfer.files?.[0]);
  };

  const removeFile = () => {
    setForm((prev) => ({
      ...prev,
      fileName: '',
      fileType: '',
      fileData: '',
    }));
    setFileError('');
    setIsDirty(true);
  };

  const handleOverlayClick = useCallback(() => {
    if (submittingRef.current) return;
    if (isDirty) {
      if (window.confirm('ມີຂໍ້ມູນບໍ່ໄດ້ບັນທຶກ. ຕ້ອງການອອກໂດຍບໍ່ບັນທຶກບໍ?')) {
        onClose();
      }
    } else {
      onClose();
    }
  }, [isDirty, onClose]);

  const handleSubmit = useCallback(
    async (e) => {
      if (e) e.preventDefault();
      if (submittingRef.current) return;
      setValidated(true);
      if (!form.org.trim() || !form.subject.trim() || !form.date) {
        return;
      }
      submittingRef.current = true;
      setSubmitting(true);
      try {
        await onSave(form);
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [form, onSave]
  );

  // Keyboard shortcut: Ctrl/Cmd + Enter to submit, Escape to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        handleSubmit();
      }
      if (e.key === 'Escape') {
        handleOverlayClick();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSubmit, handleOverlayClick]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        onClick={handleOverlayClick}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden z-10 animate-in flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-white ${form.type === 'in' ? 'bg-green-700' : 'bg-red-700'
                }`}
            >
              {form.type === 'in' ? <Inbox size={18} /> : <Send size={18} />}
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 font-thai leading-tight">
                {isEdit
                  ? `ແກ້ໄຂເອກະສານ ${form.docNumber || ''}`
                  : form.type === 'in'
                    ? 'ລົງທະບຽນຮັບເອກະສານຂາເຂົ້າ'
                    : 'ອອກເລກທີເອກະສານຂາອອກ'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEdit
                  ? 'ແກ້ໄຂລາຍລະອຽດຂໍ້ມູນເອກະສານ'
                  : 'ກະລຸນາໃສ່ຂໍ້ມູນເອກະສານເພື່ອບັນທຶກເຂົ້າໃນເອກະສານ'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Preview next doc number badge */}
            {!isEdit && previewNumber && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300">
                <Hash size={13} />
                <span className="text-xs font-semibold font-mono">{previewNumber}</span>
              </div>
            )}
            <button
              type="button"
              onClick={handleOverlayClick}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Mobile preview badge (shown below header on small screens) */}
        {!isEdit && previewNumber && (
          <div className="sm:hidden flex items-center gap-1.5 px-6 py-2 bg-blue-50 dark:bg-blue-950/30 border-b border-blue-100 dark:border-blue-900">
            <Hash size={13} className="text-blue-600 dark:text-blue-400" />
            <span className="text-xs text-blue-700 dark:text-blue-300">ເລກທີຕໍ່ໄປ:</span>
            <span className="text-xs font-bold font-mono text-blue-800 dark:text-blue-200">{previewNumber}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="px-6 py-5 overflow-y-auto space-y-4 flex-1">
          {/* Document Type Switcher (only for new docs) */}
          {!isEdit && (
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => handleTypeChange('in')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${form.type === 'in'
                  ? 'bg-green-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
              >
                <Inbox size={16} /> ເອກະສານຂາເຂົ້າ
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('out')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${form.type === 'out'
                  ? 'bg-red-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
              >
                <Send size={16} /> ເອກະສານຂາອອກ
              </button>
            </div>
          )}

          {/* Row 1: Number & Date */}
          {form.type === 'in' ? (
            <>
              {/* Row 1 (Incoming): ເລກທີເອກະສານເຂົ້າ & ວັນທີຮັບເອກະສານ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="ເລກທີເອກະສານເຂົ້າ"
                  hint="ປະວ່າງເພື່ອສ້າງເລກທີອັດຕະໂນມັດ"
                  error={duplicateWarning}
                >
                  <input
                    type="text"
                    value={form.incomingNo || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({ ...prev, incomingNo: val, docNumber: val }));
                      setIsDirty(true);
                    }}
                    placeholder="ເຊັ່ນ: 001/ສສ (ປະວ່າງເພື່ອສ້າງເລກທີອັດຕະໂນມັດ)"
                    className={inputClass}
                  />
                </Field>

                <Field
                  label="ວັນທີຮັບເອກະສານ"
                  required
                  error={validated && !form.date ? 'ກະລຸນາລະບຸວັນທີ' : null}
                >
                  <div className="relative">
                    <input
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) => setField('date', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </Field>
              </div>

              {/* Row 2 (Incoming): ເລກທີເອກະສານ & ລົງວັນທີ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="ເລກທີເອກະສານ">
                  <input
                    type="text"
                    value={form.docCode || ''}
                    onChange={(e) => setField('docCode', e.target.value)}
                    placeholder="ເຊັ່ນ: 125/ຫກ, 45/ກມ..."
                    className={inputClass}
                  />
                </Field>

                <Field label="ລົງວັນທີ">
                  <input
                    type="date"
                    value={form.docDate || ''}
                    onChange={(e) => setField('docDate', e.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>

              {/* Row 3 (Incoming): ລົງລາຍເຊັນ & ສຳເນົາ / ບໍ່ສຳເນົາ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="ລົງລາຍເຊັນ">
                  <input
                    type="text"
                    value={form.signer || ''}
                    onChange={(e) => setField('signer', e.target.value)}
                    placeholder="ເຊັ່ນ: ທ່ານ ສົມສັກ..."
                    className={inputClass}
                  />
                </Field>

                <Field label="ສຳເນົາ / ບໍ່ສຳເນົາ">
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg h-[40px] border border-slate-200 dark:border-slate-700 items-center">
                    <button
                      type="button"
                      onClick={() => setField('copyType', 'ບໍ່ສຳເນົາ')}
                      className={`flex items-center justify-center h-full rounded-md text-xs font-semibold transition-all cursor-pointer ${form.copyType === 'ບໍ່ສຳເນົາ'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                    >
                      ບໍ່ສຳເນົາ
                    </button>
                    <button
                      type="button"
                      onClick={() => setField('copyType', 'ສຳເນົາ')}
                      className={`flex items-center justify-center h-full rounded-md text-xs font-semibold transition-all cursor-pointer ${form.copyType === 'ສຳເນົາ'
                        ? 'bg-green-700 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                    >
                      ສຳເນົາ
                    </button>
                  </div>
                </Field>
              </div>

              {/* Row 4 (Incoming): ວັນທີເຊັນ & ຊື່ເຊັນຮັບ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="ວັນທີເຊັນ">
                  <input
                    type="date"
                    value={form.signDate || ''}
                    onChange={(e) => setField('signDate', e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="ຊື່ເຊັນຮັບ">
                  <input
                    type="text"
                    value={form.receiverName || ''}
                    onChange={(e) => setField('receiverName', e.target.value)}
                    placeholder="ຊື່ຜູ້ເຊັນຮັບ..."
                    className={inputClass}
                  />
                </Field>
              </div>

              {/* Row 5 (Incoming): ມອບໃຫ້ ພ/ນ ວິຊາສະເພາະ & ພ/ນ - ເນື້ອໃນ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="ມອບໃຫ້ພະແນກວິຊາສະເພາະ">
                  <select
                    value={form.assignedTo || ''}
                    onChange={(e) => setField('assignedTo', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">-- ເລືອກພະແນກ --</option>
                    {DEPARTMENT_OPTIONS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                    {form.assignedTo && !DEPARTMENT_OPTIONS.includes(form.assignedTo) && (
                      <option value={form.assignedTo}>{form.assignedTo}</option>
                    )}
                  </select>
                </Field>
                <Field label="ພະແນກ - ເນື້ອໃນ">
                  <input
                    type="text"
                    value={form.staffContent || ''}
                    onChange={(e) => setField('staffContent', e.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>
            </>
          ) : (
            <>
              {/* Outgoing: ເລກທີເອກະສານ & ຊື່ຫຍໍ້ & ລົງວັນທີ / ວັນທີອອກ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="ເລກທີເອກະສານ"
                  hint="ປະວ່າງເພື່ອສ້າງເລກທີອັດຕະໂນມັດຕາມຊື່ຫຍໍ້ທີ່ເລືອກ"
                  error={duplicateWarning}
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={form.docCode || form.docNumber || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => ({ ...prev, docCode: val, docNumber: val }));
                        setIsDirty(true);
                      }}
                      placeholder="ເຊັ່ນ: 001 (ຫຼື ປະວ່າງ)"
                      className={`${inputClass} flex-1`}
                    />
                    <select
                      value={form.outgoingPrefix || defaultOutPrefix}
                      onChange={(e) => setField('outgoingPrefix', e.target.value)}
                      title="ເລືອກຊື່ຫຍໍ້ຕໍ່ທ້າຍເລກທີຂາອອກ"
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold focus:outline-none focus:border-red-600 cursor-pointer min-w-[95px]"
                    >
                      {outgoingPrefixes.map((p) => (
                        <option key={p} value={p}>
                          /{p}
                        </option>
                      ))}
                    </select>
                  </div>
                </Field>

                <Field
                  label="ລົງວັນທີ"
                  required
                  error={validated && !form.date ? 'ກະລຸນາລະບຸວັນທີ' : null}
                >
                  <div className="relative">
                    <input
                      type="date"
                      required
                      value={form.docDate || form.date}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => ({ ...prev, docDate: val, date: val }));
                        setIsDirty(true);
                      }}
                      className={inputClass}
                    />
                  </div>
                </Field>
              </div>

              {/* Outgoing Row 2: ສຳເນົາ / ບໍ່ສຳເນົາ */}
              <Field label="ສຳເນົາ / ບໍ່ສຳເນົາ">
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg h-[40px] border border-slate-200 dark:border-slate-700 items-center max-w-xs">
                  <button
                    type="button"
                    onClick={() => setField('copyType', 'ບໍ່ສຳເນົາ')}
                    className={`flex items-center justify-center h-full rounded-md text-xs font-semibold transition-all cursor-pointer ${form.copyType === 'ບໍ່ສຳເນົາ' || form.copyType === 0 || form.copyType === '0'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                  >
                    ບໍ່ສຳເນົາ
                  </button>
                  <button
                    type="button"
                    onClick={() => setField('copyType', 'ສຳເນົາ')}
                    className={`flex items-center justify-center h-full rounded-md text-xs font-semibold transition-all cursor-pointer ${form.copyType === 'ສຳເນົາ' || form.copyType === 1 || form.copyType === '1'
                      ? 'bg-green-700 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                  >
                    ສຳເນົາ
                  </button>
                </div>
              </Field>
            </>
          )}

          {/* Organization / Sender / Recipient (shared for both In and Out) */}
          <Field
            label={
              form.type === 'in'
                ? 'ມາຈາກພາກສ່ວນ'
                : 'ຫາພາກສ່ວນ'
            }
            required
            error={validated && !form.org.trim() ? 'ກະລຸນາລະບຸໜ່ວຍງານຫຼືບຸກຄົນ' : null}
          >
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg h-[38px] border border-slate-200 dark:border-slate-700 items-center max-w-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOrgScope('internal');
                    if (!INTERNAL_ORG_OPTIONS.includes(form.org)) setField('org', '');
                  }}
                  className={`flex items-center justify-center h-full rounded-md text-xs font-semibold transition-all cursor-pointer ${orgScope === 'internal'
                    ? 'bg-green-700 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                >
                  ກົມກອງອ້ອມຂ້າງກະຊວງ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrgScope('external');
                    if (INTERNAL_ORG_OPTIONS.includes(form.org)) setField('org', '');
                  }}
                  className={`flex items-center justify-center h-full rounded-md text-xs font-semibold transition-all cursor-pointer ${orgScope === 'external'
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                >
                  ນອກກົມກອງ
                </button>
              </div>

              {orgScope === 'internal' ? (
                <div className="relative" ref={orgDropdownRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setOrgDropdownOpen((prev) => !prev);
                      setOrgSearch('');
                    }}
                    className={`${inputClass} flex items-center justify-between text-left cursor-pointer`}
                  >
                    <span className={form.org ? 'text-slate-900 dark:text-slate-100 truncate' : 'text-slate-400'}>
                      {form.org || '-- ເລືອກກົມກອງອ້ອມຂ້າງກະຊວງ --'}
                    </span>
                    <ChevronDown size={16} className={`text-slate-400 shrink-0 transition-transform ${orgDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {orgDropdownOpen && (
                    <div className="absolute z-30 left-0 right-0 mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden">
                      <div className="p-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-slate-50/70 dark:bg-slate-800/50">
                        <Search size={14} className="text-slate-400 shrink-0" />
                        <input
                          type="text"
                          autoFocus
                          value={orgSearch}
                          onChange={(e) => setOrgSearch(e.target.value)}
                          placeholder="ຄົ້ນຫາກົມກອງ..."
                          className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
                        />
                        {orgSearch && (
                          <button
                            type="button"
                            onClick={() => setOrgSearch('')}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                      <div className="max-h-56 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800/60">
                        {filteredInternalOrgs.length === 0 ? (
                          <div className="px-3 py-4 text-center text-xs text-slate-400">
                            ບໍ່ພົບກົມກອງທີ່ຄົ້ນຫາ
                          </div>
                        ) : (
                          filteredInternalOrgs.map((unit) => (
                            <button
                              key={unit}
                              type="button"
                              onClick={() => {
                                setField('org', unit);
                                setOrgDropdownOpen(false);
                                setOrgSearch('');
                              }}
                              className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between transition-colors cursor-pointer ${form.org === unit
                                ? 'bg-green-50 dark:bg-green-950/40 text-green-800 dark:text-green-300 font-semibold'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                            >
                              <span>{unit}</span>
                              {form.org === unit && <Check size={14} className="text-green-600 shrink-0" />}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    required
                    list="external-org-suggestions"
                    value={form.org}
                    onChange={(e) => setField('org', e.target.value)}
                    placeholder={
                      form.type === 'in'
                        ? 'ພິມ ຫຼື ເລືອກຊື່ພາກສ່ວນພາຍນອກ...'
                        : 'ພິມ ຫຼື ເລືອກຊື່ພາກສ່ວນປາຍທາງ...'
                    }
                    className={inputClass}
                  />
                  <datalist id="external-org-suggestions">
                    {externalSuggestions.map((orgName) => (
                      <option key={orgName} value={orgName} />
                    ))}
                  </datalist>
                </>
              )}
            </div>
          </Field>




          {/* Row 4: Subject */}
          <Field
            label="ຫົວຂໍ້ເອກະສານ"
            required
            error={validated && !form.subject.trim() ? 'ກະລຸນາລະບຸຫົວຂໍ້ເອກະສານ' : null}
          >
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setField('subject', e.target.value)}
              placeholder="ເຊັ່ນ: ເຊີນເຂົ້າຮ່ວມກອງປະຊຸມ, ..."
              className={inputClass}
            />
          </Field>

          {/* Row 5: Category & Urgency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="ປະເພດເອກະສານ">
              <select
                value={form.category}
                onChange={(e) => setField('category', e.target.value)}
                className={inputClass}
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="ລະດັບຄວາມຮີບດ່ວນ">
              <select
                value={form.urgency || 'normal'}
                onChange={(e) => setField('urgency', e.target.value)}
                className={inputClass}
              >
                {URGENCY_LEVELS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {/* Row 6: Attachment upload + preview (CHANGED) */}
          <Field label="ໄຟລ໌ແນບ (ຮູບຖ່າຍເອກະສານ ຫຼື ເອກະສານ PDF ບໍ່ເກີນ 5MB)">
            {form.fileName ? (
              <div className="space-y-3">
                {/* File info card */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <div className="w-8 h-8 rounded-lg bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300 flex items-center justify-center shrink-0">
                      <FileText size={16} />
                    </div>
                    <div className="truncate">
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                        {form.fileName}
                      </p>
                      <p className="text-[11px] text-slate-400">ແນບໄຟລ໌ແລ້ວ</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={removeFile}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    title="ລົບໄຟລ໌ແນບ"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {/* NEW: document preview */}
                <AttachmentPreview
                  doc={{
                    fileData: form.fileData,
                    fileType: form.fileType,
                    fileName: form.fileName,
                  }}
                  showLabel={false}
                  showDownload={false}
                />
              </div>
            ) : (
              <div>
                <label
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDragging(false);
                  }}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center p-5 border-2 border-dashed rounded-xl cursor-pointer transition-colors group ${dragging
                    ? 'border-green-500 bg-green-50 dark:bg-green-950/30'
                    : 'border-slate-200 dark:border-slate-700 hover:border-green-500 dark:hover:border-green-600 bg-slate-50/50 dark:bg-slate-800/30'
                    }`}
                >
                  {/* pointer-events-none on children stops dragleave flicker */}
                  <Upload
                    size={22}
                    className={`mb-1 pointer-events-none ${dragging ? 'text-green-600' : 'text-slate-400 group-hover:text-green-600'
                      }`}
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300 pointer-events-none">
                    {dragging ? 'ປ່ອຍໄຟລ໌ບ່ອນນີ້' : 'ຄລິກເພື່ອເລືອກໄຟລ໌ ຫຼື ລາກໄຟລ໌ມາໃສ່ນີ້'}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-0.5 pointer-events-none">
                    ຮອງຮັບຮູບພາບ (PNG, JPG) ຫຼື ເອກະສານ PDF
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFile}
                    className="hidden"
                  />
                </label>
                {fileError && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">{fileError}</p>
                )}
              </div>
            )}
          </Field>

          {/* Row 7: Notes */}
          <Field label="ໝາຍເຫດ / ລາຍລະອຽດການມອບໝາຍວຽກເພີ່ມເຕີມ">
            <textarea
              rows={2}
              value={form.notes || ''}
              onChange={(e) => setField('notes', e.target.value)}
              placeholder="ລະບຸຂໍ້ຄວາມເພີ່ມເຕີມ ຜູ້ຮັບຜິດຊອບ ຫຼື ການສົ່ງຕໍ່ເອກະສານ..."
              className={inputClass}
            />
          </Field>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <span className="text-xs text-slate-400 hidden sm:inline">
            ກົດ <kbd className="px-1.5 py-0.5 text-[10px] bg-slate-200 dark:bg-slate-700 rounded font-mono">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 text-[10px] bg-slate-200 dark:bg-slate-700 rounded font-mono">Enter</kbd> ເພື່ອບັນທຶກ
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <Btn variant="ghost" size="sm" onClick={handleOverlayClick} disabled={submitting}>
              ຍົກເລີກ
            </Btn>
            <Btn
              variant={form.type === 'in' ? 'primary' : 'seal'}
              size="sm"
              onClick={handleSubmit}
              disabled={submitting}
            >
              <Check size={14} />{' '}
              {submitting
                ? 'ກຳລັງບັນທຶກ...'
                : isEdit
                  ? 'ບັນທຶກການແກ້ໄຂ'
                  : 'ບັນທຶກລົງທະບຽນ'}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}