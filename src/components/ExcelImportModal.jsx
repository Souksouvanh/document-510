import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Check,
  AlertCircle,
  Download,
  Loader2,
  Table,
} from 'lucide-react';
import { CATEGORY_OPTIONS, formatThaiDate, todayISO } from '../documentData.js';
import { Btn } from './ui.jsx';

// Dynamic loader for SheetJS if needed for .xlsx / .xls
async function getXLSX() {
  if (typeof window !== 'undefined' && window.XLSX) return window.XLSX;
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
    script.onload = () => resolve(window.XLSX);
    script.onerror = () =>
      reject(new Error('ບໍ່ສາມາດໂຫຼດ SheetJS ໄດ້ ກະລຸນາກວດສອບການເຊື່ອມຕໍ່ອິນເຕີເນັດ'));
    document.head.appendChild(script);
  });
}

function parseExcelDate(val) {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === 'number') {
    // Excel date serial number
    const date = new Date(Math.round((val - 25569) * 86400 * 1000));
    if (!isNaN(date.getTime())) return date.toISOString().slice(0, 10);
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  // Match DD/MM/YYYY or DD-MM-YYYY
  const parts = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (parts) {
    const day = parts[1].padStart(2, '0');
    const month = parts[2].padStart(2, '0');
    let year = parseInt(parts[3], 10);
    if (year > 2500) year -= 543; // Buddhist Era
    return `${year}-${month}-${day}`;
  }
  return '';
}

// Map raw row object into a standardized document object
function mapRowToDoc(row, defaultType = 'in') {
  const doc = {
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
    status: defaultType === 'in' ? 'ລໍຖ້າດຳເນີນການ' : 'ສົ່ງແລ້ວ',
    dueDate: '',
    notes: '',
  };

  for (const [key, value] of Object.entries(row)) {
    if (value === undefined || value === null) continue;
    const k = key.trim().toLowerCase();
    const v = String(value).trim();
    if (!v) continue;

    // Incoming number / Entry number
    if (k.includes('ເລກທີເອກະສານເຂົ້າ') || k.includes('ເລກທີເຂົ້າ') || k.includes('incoming')) {
      doc.incomingNo = v;
      doc.docNumber = v;
    }
    // Document Reference Code
    else if (
      k.includes('ເລກທີເອກະສານ') ||
      k.includes('ເລກເອກະສານ') ||
      k.includes('doccode') ||
      k === 'ເລກທີ'
    ) {
      doc.docCode = v;
    }
    // General doc number (if not set yet)
    else if (k.includes('ເລກທີລົງທະບຽນ') || k.includes('docnumber') || k.includes('ເລກທີ')) {
      if (!doc.docNumber) doc.docNumber = v;
      if (!doc.incomingNo) doc.incomingNo = v;
    }

    // Document Date (date of doc)
    if (k.includes('ລົງວັນທີ') || k.includes('docdate')) {
      doc.docDate = parseExcelDate(value);
    }
    // Signer / Signed by
    else if (
      k.includes('ລົງລາຍເຊັນ') ||
      k.includes('ລາຍເຊັນ') ||
      k.includes('signer') ||
      k.includes('signedby')
    ) {
      doc.signer = v;
    }
    // Sign Date (ວັນທີເຊັນ)
    else if (k.includes('ວັນທີເຊັນ') || k.includes('signdate')) {
      doc.signDate = parseExcelDate(value);
    }
    // Assigned To (ມອບໃຫ້ ພ/ນ ວິຊາສະເພາະ)
    else if (
      k.includes('ມອບໃຫ້') ||
      k.includes('ວິຊາສະເພາະ') ||
      k.includes('assignedto')
    ) {
      doc.assignedTo = v;
    }
    // Staff Content (ພ/ນ - ເນື້ອໃນ)
    else if (k.includes('staffcontent') || k === 'ພ/ນ - ເນື້ອໃນ') {
      doc.staffContent = v;
    }
    // Receiver Name (ຊື່ເຊັນຮັບ)
    else if (
      k.includes('ຊື່ເຊັນຮັບ') ||
      k.includes('ເຊັນຮັບ') ||
      k.includes('receivername')
    ) {
      doc.receiverName = v;
    }
    // Copy type
    else if (k.includes('ສຳເນົາ') || k.includes('copy')) {
      doc.copyType = v.includes('ບໍ່') || v.includes('not') ? 'ບໍ່ສຳເນົາ' : 'ສຳເນົາ';
    }
    // Received Date / Date
    else if (k.includes('ວັນທີຮັບ') || k.includes('ວັນທີ') || k.includes('date')) {
      const parsed = parseExcelDate(value);
      if (parsed) doc.date = parsed;
    }

    // Organization / Sender / Recipient
    if (
      k.includes('ມາຈາກ') ||
      k.includes('ຈາກ') ||
      k.includes('ພາກສ່ວນ') ||
      k.includes('ໜ່ວຍງານ') ||
      k.includes('org') ||
      k.includes('ຜູ້ສົ່ງ') ||
      k.includes('ຜູ້ຮັບ') ||
      k.includes('ເຖິງ')
    ) {
      doc.org = v;
    }

    // Subject
    if (
      k.includes('ເລື່ອງ') ||
      k.includes('ຫົວຂໍ້ເອກະສານ') ||
      k.includes('ຫົວຂໍ້') ||
      k.includes('subject') ||
      k.includes('title')
    ) {
      doc.subject = v;
    }

    // Category
    if (k.includes('ປະເພດ') || k.includes('ໝວດໝູ່') || k.includes('category')) {
      // Find matching category if possible
      const match = CATEGORY_OPTIONS.find((c) => c.toLowerCase() === v.toLowerCase());
      doc.category = match || v;
    }

    // Urgency
    if (k.includes('ດ່ວນ') || k.includes('urgency')) {
      if (v.includes('ທີ່ສຸດ')) doc.urgency = 'top_urgent';
      else if (v.includes('ຫຼາຍ')) doc.urgency = 'very_urgent';
      else if (v.includes('ດ່ວນ')) doc.urgency = 'urgent';
      else doc.urgency = 'normal';
    }

    // Status
    if (k.includes('ສະຖານະ') || k.includes('status')) {
      doc.status = v;
    }

    // Due Date
    if (k.includes('ກຳນົດ') || k.includes('due') || k.includes('deadline')) {
      doc.dueDate = parseExcelDate(value);
    }

    // Notes — also detect type from ໝາຍເຫດ (ຂາເຂົ້າ/ຂາອອກ) column value
    if (k.includes('ໝາຍເຫດ') || k.includes('notes') || k.includes('note')) {
      // If the note value IS the type marker, use it to set type, don't store in notes
      if (v === 'ຂາເຂົ້າ' || v.toLowerCase() === 'in') {
        doc.type = 'in';
      } else if (v === 'ຂາອອກ' || v.toLowerCase() === 'out') {
        doc.type = 'out';
      } else {
        doc.notes = v;
      }
    }

    // Document Type (Incoming vs Outgoing) — also from ປະເພດ column
    if (k.includes('ປະເພດ') && (v.includes('ຂາເຂົ້າ') || v.toLowerCase() === 'in')) {
      doc.type = 'in';
    } else if (k.includes('ປະເພດ') && (v.includes('ຂາອອກ') || v.toLowerCase() === 'out')) {
      doc.type = 'out';
    }
  }

  return doc;
}

// Built-in CSV Parser (Offline friendly)
function parseCSV(text, defaultType) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const parseRow = (line) => {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if ((c === ',' || c === ';') && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += c;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseRow(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseRow(lines[i]);
    const rowObj = {};
    headers.forEach((h, idx) => {
      rowObj[h] = cells[idx] || '';
    });
    const doc = mapRowToDoc(rowObj, defaultType);
    if (doc.subject || doc.org || doc.docCode || doc.incomingNo) {
      rows.push(doc);
    }
  }
  return rows;
}

export default function ExcelImportModal({ defaultType = 'in', onClose, onImport }) {
  const [targetType, setTargetType] = useState(defaultType);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [parsedDocs, setParsedDocs] = useState([]);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  const processFile = async (selectedFile) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setError('');
    setLoading(true);

    try {
      const isCSV = selectedFile.name.endsWith('.csv');
      const isExcel =
        selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls');

      if (!isCSV && !isExcel) {
        throw new Error('ຮອງຮັບສະເພາະໄຟລ໌ Excel (.xlsx, .xls) ຫຼື CSV ເທົ່ານັ້ນ');
      }

      if (isCSV) {
        const text = await selectedFile.text();
        const docs = parseCSV(text, targetType);
        if (docs.length === 0) {
          throw new Error('ບໍ່ພົບຂໍ້ມູນເອກະສານໃນໄຟລ໌ CSV');
        }
        setParsedDocs(docs);
      } else {
        // Excel file
        const XLSX = await getXLSX();
        const buffer = await selectedFile.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: '' });

        if (!jsonData || jsonData.length === 0) {
          throw new Error('ບໍ່ພົບຂໍ້ມູນໃນ Sheet ຂອງໄຟລ໌ Excel ນີ້');
        }

        const docs = jsonData
          .map((row) => mapRowToDoc(row, targetType))
          .filter((d) => d.subject || d.org || d.docCode || d.incomingNo);

        if (docs.length === 0) {
          throw new Error('ບໍ່ພົບແຖວຂໍ້ມູນທີ່ມີເນື້ອໃນເອກະສານທີ່ຖືກຕ້ອງ');
        }
        setParsedDocs(docs);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'ເກີດຂໍ້ຜິດພາດໃນການອ່ານໄຟລ໌');
      setParsedDocs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) processFile(droppedFile);
  };

  const handleConfirmImport = async () => {
    if (parsedDocs.length === 0) return;
    setImporting(true);
    setProgress(0);

    try {
      await onImport(parsedDocs, (current, total) => {
        setProgress(Math.round((current / total) * 100));
      });
      onClose();
    } catch (err) {
      console.error(err);
      setError('ເກີດຂໍ້ຜິດພາດໃນລະຫວ່າງການນຳເຂົ້າຂໍ້ມູນ');
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const headers = [
      'ເລກທີເອກະສານເຂົ້າ',
      'ເລກທີເອກະສານ',
      'ລົງວັນທີ',
      'ລົງລາຍເຊັນ',
      'ສຳເນົາ/ບໍ່ສຳເນົາ',
      'ວັນທີຮັບ',
      'ມາຈາກພາກສ່ວນ',
      'ຫົວຂໍ້ເອກະສານ',
      'ປະເພດເອກະສານ',
      'ລະດັບຄວາມຮີບດ່ວນ',
      'ສະຖານະ',
      'ກຳນົດຕອບກັບ',
      'ໝາຍເຫດ',
    ];
    const sampleRow = [
      '001/ສສ',
      '125/ຫກ',
      '2026-11-05',
      'ທ່ານ ສົມສັກ',
      'ບໍ່ສຳເນົາ',
      '2026-11-09',
      'ຫ້ອງວ່າການກະຊວງ ປກສ',
      'ເຊີນເຂົ້າຮ່ວມກອງປະຊຸມວຽກງານເຕັກໂນໂລຊີ',
      'ໜັງສືເຊີນ',
      'ດ່ວນ',
      'ລໍຖ້າດຳເນີນການ',
      '2026-11-20',
      'ມອບໝາຍໃຫ້ທີມງານໄອທີກະກຽມຂໍ້ມູນ',
    ];

    const csvContent =
      '\uFEFF' +
      headers.join(',') +
      '\n' +
      sampleRow.map((c) => `"${c.replace(/"/g, '""')}"`).join(',');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template_import_documents_${todayISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-3xl rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden z-10 animate-in flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white bg-green-700">
              <FileSpreadsheet size={18} />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 font-thai leading-tight">
                ນຳເຂົ້າຂໍ້ມູນຈາກ Excel / CSV
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ອັບໂຫຼດໄຟລ໌ Excel (.xlsx, .xls) ຫຼື .csv ເພື່ອບັນທຶກເຂົ້າຖານຂໍ້ມູນອັດຕະໂນມັດ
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

        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto space-y-4 flex-1">
          {/* Target Type Selector & Template Download */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1">
                ເລືອກປະເພດເອກະສານທີ່ຈະນຳເຂົ້າ:
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTargetType('in');
                    if (parsedDocs.length > 0) {
                      setParsedDocs((prev) => prev.map((d) => ({ ...d, type: 'in' })));
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    targetType === 'in'
                      ? 'bg-green-700 text-white'
                      : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600'
                  }`}
                >
                  ເອກະສານຂາເຂົ້າ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetType('out');
                    if (parsedDocs.length > 0) {
                      setParsedDocs((prev) => prev.map((d) => ({ ...d, type: 'out' })));
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    targetType === 'out'
                      ? 'bg-red-700 text-white'
                      : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600'
                  }`}
                >
                  ເອກະສານຂາອອກ
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={downloadTemplate}
              className="flex items-center gap-1.5 text-xs text-green-700 dark:text-green-400 hover:underline font-medium cursor-pointer self-start sm:self-center"
            >
              <Download size={14} /> ດາວໂຫຼດໄຟລ໌ຕົວຢ່າງ (Template CSV)
            </button>
          </div>

          {/* Upload Area */}
          <div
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
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
              dragging
                ? 'border-green-600 bg-green-50 dark:bg-green-950/30'
                : 'border-slate-300 dark:border-slate-700 hover:border-green-600 dark:hover:border-green-500 bg-slate-50/50 dark:bg-slate-800/30'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              accept=".xlsx,.xls,.csv"
              onChange={(e) => processFile(e.target.files?.[0])}
              className="hidden"
            />
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-green-100 dark:bg-green-950/60 text-green-700 dark:text-green-400 flex items-center justify-center">
              <Upload size={22} />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {file ? file.name : 'ຄລິກເພື່ອເລືອກໄຟລ໌ ຫຼື ລາກໄຟລ໌ Excel ມາໃສ່ບ່ອນນີ້'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              ຮອງຮັບໄຟລ໌ .xlsx, .xls ແລະ .csv (ຮອງຮັບຖັນ: ເລກທີເອກະສານເຂົ້າ, ເລກທີເອກະສານ, ລົງວັນທີ, ວັນທີຮັບ, ມາຈາກພາກສ່ວນ, ຫົວຂໍ້...)
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="py-8 text-center space-y-2">
              <Loader2 size={24} className="animate-spin text-green-700 mx-auto" />
              <p className="text-xs text-slate-500">ກຳລັງອ່ານ ແລະ ປະມວນຜົນຂໍ້ມູນໄຟລ໌ Excel...</p>
            </div>
          )}

          {/* Data Preview */}
          {parsedDocs.length > 0 && !loading && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Table size={14} className="text-green-700" />
                  ພົບຂໍ້ມູນທັງໝົດ {parsedDocs.length} ລາຍການ (ຕົວຢ່າງ 5 ລາຍການທຳອິດ):
                </span>
                <span className="text-xs text-slate-400">
                  ປະເພດ: {targetType === 'in' ? 'ຂາເຂົ້າ' : 'ຂາອອກ'}
                </span>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto max-h-56">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100/80 dark:bg-slate-800 sticky top-0">
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                      <th className="px-3 py-2">ເລກທີເຂົ້າ</th>
                      <th className="px-3 py-2">ເລກທີເອກະສານ</th>
                      <th className="px-3 py-2">ລົງວັນທີ</th>
                      <th className="px-3 py-2">ລົງລາຍເຊັນ</th>
                      <th className="px-3 py-2">ວັນທີຮັບ</th>
                      <th className="px-3 py-2">ພາກສ່ວນ</th>
                      <th className="px-3 py-2 min-w-[180px]">ຫົວຂໍ້</th>
                      <th className="px-3 py-2">ປະເພດ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {parsedDocs.slice(0, 5).map((d, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-2 font-mono text-green-800 dark:text-green-400 whitespace-nowrap">
                          {d.incomingNo || d.docNumber || '-'}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-700 dark:text-slate-300">
                          {d.docCode || '-'}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-slate-500">
                          {d.docDate ? formatThaiDate(d.docDate) : '-'}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-slate-700 dark:text-slate-300">
                          {d.signer || '-'}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-slate-500">
                          {formatThaiDate(d.date)}
                        </td>
                        <td className="px-3 py-2 max-w-[150px] truncate text-slate-700 dark:text-slate-300">
                          {d.org || '-'}
                        </td>
                        <td className="px-3 py-2 max-w-[220px] truncate text-slate-900 dark:text-slate-100">
                          {d.subject || '-'}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-slate-500">
                          {d.category || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Importing Progress Bar */}
          {importing && (
            <div className="space-y-2 p-4 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900">
              <div className="flex items-center justify-between text-xs font-semibold text-green-900 dark:text-green-200">
                <span>ກຳລັງບັນທຶກເຂົ້າຖານຂໍ້ມູນ...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-green-200 dark:bg-green-900 overflow-hidden">
                <div
                  className="h-full bg-green-700 transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <Btn variant="ghost" size="sm" onClick={onClose} disabled={importing}>
            ຍົກເລີກ
          </Btn>
          <Btn
            variant={targetType === 'in' ? 'primary' : 'seal'}
            size="sm"
            onClick={handleConfirmImport}
            disabled={parsedDocs.length === 0 || importing || loading}
          >
            {importing ? (
              <>
                <Loader2 size={14} className="animate-spin" /> ກຳລັງນຳເຂົ້າ...
              </>
            ) : (
              <>
                <Check size={14} /> ຢືນຢັນນຳເຂົ້າ {parsedDocs.length > 0 ? `(${parsedDocs.length} ລາຍການ)` : ''}
              </>
            )}
          </Btn>
        </div>
      </div>
    </div>
  );
}

