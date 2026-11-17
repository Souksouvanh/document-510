import React, { useState, useRef } from 'react';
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
} from 'lucide-react';
import { toBE } from '../documentData.js';
import { Btn, Field, inputClass } from './ui.jsx';
import ExcelImportModal from './ExcelImportModal.jsx';

export default function SettingsPanel({
  settings,
  onSave,
  onWipe,
  onSeedSample,
  onExportBackup,
  onImportBackup,
  onImportExcel,
}) {
  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const fileInputRef = useRef(null);

  const beYear = toBE(new Date().getFullYear());

  const handleSave = () => {
    onSave(form);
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
        alert('ບໍ່ສາມາດອ່ານໄຟຣ໌ສຳຮອງໄດ້ ກະລຸນາກວດສອບໄຟຣ໌ໃຫ້ຖືກຕ້ອງ');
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
          ກຳນົດຊື່ຂອງໜ່ວຍງານ, ພະແນກ ແລະ ຮູບແບບເລກທີ່ໃນເອກະສານ
        </p>
      </div>

      {/* Section 1: Organization & Format */}
      <div className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs space-y-4">
        <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 font-thai flex items-center gap-2">
          <Building size={18} className="text-green-700 dark:text-green-500" />
          ຂໍ້ມູນຂອງໜ່ວຍງານ ແລະ ຮູບແບບເລກທີ່ເອກະສານ
        </h3>

        <div className="space-y-4">
          <Field label="ກົມກອງ / ປກສ ແຂວງ">
            <input
              type="text"
              className={inputClass}
              value={form.orgName}
              onChange={(e) => setForm({ ...form, orgName: e.target.value })}
              placeholder="ກົມສື່ສານ ປ້ອງກັນຄວາມສະຫງົບ"
            />
          </Field>

          <Field label="ພະແນກ">
            <input
              type="text"
              className={inputClass}
              value={form.department || ''}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              placeholder="ພະແນກຄຸ້ມຄອງລະບົບຄອມພິວເຕີ"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="ກຳນົດຊື່ຫຍໍ້ຮັບເອກະສານຂາເຂົ້າ">
              <input
                type="text"
                className={inputClass}
                value={form.prefixIn}
                onChange={(e) => setForm({ ...form, prefixIn: e.target.value })}
                placeholder="/ສສ"
              />
            </Field>

            <Field label="ກຳນົດຊື່ຫຍໍ້ສົ່ງເອກະສານຂາອອກ">
              <input
                type="text"
                className={inputClass}
                value={form.prefixOut}
                onChange={(e) => setForm({ ...form, prefixOut: e.target.value })}
                placeholder="/ສສ"
              />
            </Field>
          </div>

          <Field label="ຈຳນວນຫຼັກຕົວເລກ (ເຊັ່ນ 3 ຫຼັກ = 001, 4 ຫຼັກ = 0001)">
            <input
              type="number"
              min={1}
              max={6}
              className={inputClass}
              value={form.digits}
              onChange={(e) =>
                setForm({ ...form, digits: parseInt(e.target.value, 10) || 1 })
              }
            />
          </Field>

          {/* Live Preview Box */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-2">
              ຕົວຢ່າງເລກທີເອກະສານທີ່ຈະສ້າງອັດຕະໂນມັດ
            </span>
            <div className="flex flex-wrap items-center gap-4 text-sm font-tabular-nums font-semibold">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-thai">ເອກະສານຂາເຂົ້າ:</span>
                <span className="px-3 py-1 rounded-lg bg-green-100 text-green-900 dark:bg-green-950/60 dark:text-green-300 border border-green-200 dark:border-green-950">
                  {String(1).padStart(form.digits, '0')}/{form.prefixIn}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-thai">ເອກະສານຂາອອກ:</span>
                <span className="px-3 py-1 rounded-lg bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-900">
                  {String(1).padStart(form.digits, '0')}/{form.prefixOut}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Btn variant="primary" onClick={handleSave}>
              <Check size={14} /> ບັນທືກການຕັ້ງຄ່າ
            </Btn>
            {saved && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                ✓ ບັນທືກການຕັ້ງຄ່າສຳເລັດ
              </span>
            )}
          </div>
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
              onClick={onExportBackup}
            >
              <Download size={14} /> ດາວໂຫຼດໄຟຣ໌ສຳຮອງ
            </Btn>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
              ກູ້ຄືນຂໍ້ມູນ (Restore JSON)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              ນຳເຂົ້າໄຟຣ໌ສຳຮອງເພື່ອກູ້ຄືນປະຫວັດ ແລະ ຂໍ້ມູນເອກະສານທັງໝົດ
            </p>
            <Btn
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
            >
              <Upload size={14} /> ນຳເຂົ້າໄຟຣ໌ສຳຮອງ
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
        <ExcelImportModal
          defaultType="in"
          onClose={() => setExcelModalOpen(false)}
          onImport={onImportExcel}
        />
      )}
    </div>
  );
}
