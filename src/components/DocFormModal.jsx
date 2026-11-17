import React, { useState, useEffect } from 'react';
import {
  Inbox,
  Send,
  X,
  Check,
  Upload,
  Trash2,
  FileText,
} from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  STATUS_IN,
  STATUS_OUT,
  URGENCY_LEVELS,
  todayISO,
  daysUntil,
} from '../documentData.js';
import { Btn, Field, inputClass } from './ui.jsx';
import AttachmentPreview from './AttachmentPreview.jsx'; // NEW (adjust path to where you saved it)

export default function DocFormModal({ initial, defaultType = 'in', onClose, onSave }) {
  const isEdit = !!initial;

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

  const [fileError, setFileError] = useState('');
  const [dragging, setDragging] = useState(false); // NEW
  const [validated, setValidated] = useState(false);
  const statuses = form.type === 'in' ? STATUS_IN : STATUS_OUT;

  const setField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
  };

  const handleTypeChange = (newType) => {
    setForm((prev) => ({
      ...prev,
      type: newType,
      status: newType === 'in' ? STATUS_IN[0] : STATUS_OUT[0],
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
  };

  const handleSubmit = React.useCallback(
    (e) => {
      if (e) e.preventDefault();
      setValidated(true);
      if (!form.org.trim() || !form.subject.trim() || !form.date) {
        return;
      }
      onSave(form);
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
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSubmit, onClose]);

  const dleft = form.dueDate ? daysUntil(form.dueDate) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        onClick={onClose}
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

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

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
                >
                  <input
                    type="text"
                    value={form.incomingNo || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({ ...prev, incomingNo: val, docNumber: val }));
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
                <Field label="ມອບໃຫ້ ພ/ນ ວິຊາສະເພາະ">
                  <input
                    type="text"
                    value={form.assignedTo || ''}
                    onChange={(e) => setField('assignedTo', e.target.value)}
                    placeholder="ຊື່ພະນັກງານ..."
                    className={inputClass}
                  />
                </Field>
                <Field label="ພ/ນ - ເນື້ອໃນ">
                  <input
                    type="text"
                    value={form.staffContent || ''}
                    onChange={(e) => setField('staffContent', e.target.value)}
                    placeholder="ເນື້ອໃນ..."
                    className={inputClass}
                  />
                </Field>
              </div>
            </>
          ) : (
            <>
              {/* Outgoing: ເລກທີເອກະສານ & ລົງວັນທີ / ວັນທີອອກ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="ເລກທີເອກະສານ"
                  hint="ປະວ່າງເພື່ອສ້າງເລກທີອັດຕະໂນມັດ"
                >
                  <input
                    type="text"
                    value={form.docCode || form.docNumber || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({ ...prev, docCode: val, docNumber: val }));
                    }}
                    placeholder="ເຊັ່ນ: 001/ຄບພ (ປະວ່າງເພື່ອສ້າງເລກທີອັດຕະໂນມັດ)"
                    className={inputClass}
                  />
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
                      }}
                      className={inputClass}
                    />
                  </div>
                </Field>
              </div>
            </>
          )}

          {/* Row 3: Organization/Sender/Recipient */}
          <Field
            label={
              form.type === 'in'
                ? 'ມາຈາກພາກສ່ວນ'
                : 'ຫາພາກສ່ວນ'
            }
            required
            error={validated && !form.org.trim() ? 'ກະລຸນາລະບຸໜ່ວຍງານຫຼືບຸກຄົນ' : null}
          >
            <input
              type="text"
              required
              value={form.org}
              onChange={(e) => setField('org', e.target.value)}
              placeholder={
                form.type === 'in'
                  ? 'ເຊັ່ນ: ຫ້ອງວ່າການກະຊວງ ປກສ, ...'
                  : 'ເຊັ່ນ: ກະຊວງເຕັກໂນໂລຊີ ແລະ ການສື່ສານ, ...'
              }
              className={inputClass}
            />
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

          {/* Row 5: Category, Urgency & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

            <Field label="ສະຖານະການດຳເນີນການ">
              <select
                value={form.status}
                onChange={(e) => setField('status', e.target.value)}
                className={inputClass}
              >
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {/* Row 5: Due Date (for incoming) */}
          {form.type === 'in' && (
            <Field
              label="ກຳນົດວັນຕອບກັບ / ດຳເນີນການ (ຖ້າມີ)"
              hint={
                dleft !== null
                  ? dleft < 0
                    ? `⚠️ ເກີນກຳນົດແລ້ວ ${-dleft} ວັນ`
                    : dleft === 0
                      ? '⚠️ ຄົບກຳນົດມື້ນີ້'
                      : `ເຫຼືອເວລາອີກ ${dleft} ວັນ`
                  : 'ລະບຸວັນຄົບກຳນົດເພື່ອການແຈ້ງເຕືອນຕິດຕາມວຽກ'
              }
            >
              <input
                type="date"
                value={form.dueDate || ''}
                onChange={(e) => setField('dueDate', e.target.value)}
                className={inputClass}
              />
            </Field>
          )}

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
            <Btn variant="ghost" size="sm" onClick={onClose}>
              ຍົກເລີກ
            </Btn>
            <Btn
              variant={form.type === 'in' ? 'primary' : 'seal'}
              size="sm"
              onClick={handleSubmit}
            >
              <Check size={14} /> {isEdit ? 'ບັນທຶກການແກ້ໄຂ' : 'ບັນທຶກລົງທະບຽນ'}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}