import React, { useState, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  X,
  Upload,
  FileSpreadsheet,
  Check,
  AlertCircle,
  AlertTriangle,
  Download,
  Loader2,
  Table,
  Search,
} from 'lucide-react';
import { CATEGORY_OPTIONS, formatThaiDate, todayISO } from '../documentData.js';
import { Btn } from './ui.jsx';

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
function mapRowToDoc(row, defaultType = 'auto') {
  let detectedType = defaultType === 'auto' ? '' : defaultType;

  // First pass: detect type from row columns (e.g. ປະເພດ, ປະເພດເອກະສານ, ຂາເຂົ້າ/ຂາອອກ, type)
  for (const [key, value] of Object.entries(row)) {
    if (value === undefined || value === null) continue;
    const k = key.trim().toLowerCase();
    const v = String(value).trim().toLowerCase();
    if (!v) continue;

    if (
      k.includes('ປະເພດເອກະສານ') ||
      k.includes('ປະເພດ') ||
      k.includes('ຂາເຂົ້າ/ຂາອອກ') ||
      k.includes('ເຂົ້າ/ອອກ') ||
      k.includes('ທິດທາງ') ||
      k.includes('type')
    ) {
      if (v.includes('ເຂົ້າ') || v === 'in' || v.includes('incoming')) {
        detectedType = 'in';
        break;
      } else if (v.includes('ອອກ') || v === 'out' || v.includes('outgoing')) {
        detectedType = 'out';
        break;
      }
    }
  }

  // Second pass: heuristic fallback if type still not detected
  if (!detectedType) {
    for (const [key, value] of Object.entries(row)) {
      if (value === undefined || value === null) continue;
      const k = key.trim().toLowerCase();
      const v = String(value).trim().toLowerCase();
      if (!v) continue;

      if (k.includes('ເລກທີເອກະສານເຂົ້າ') || k.includes('ເລກທີເຂົ້າ') || k.includes('ມອບໃຫ້') || k.includes('incoming')) {
        detectedType = 'in';
        break;
      } else if (k.includes('ເລກທີຂາອອກ') || k.includes('ເລກຂາອອກ') || k.includes('ສົ່ງເຖິງ') || k.includes('outgoing')) {
        detectedType = 'out';
        break;
      }
    }
  }

  // Default to 'in' if totally undetectable
  const finalType = detectedType || (defaultType === 'auto' ? 'in' : defaultType);

  const doc = {
    type: finalType,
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
    status: finalType === 'in' ? 'ລໍຖ້າດຳເນີນການ' : 'ສົ່ງແລ້ວ',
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
      if (!doc.docNumber || doc.type === 'in') doc.docNumber = v;
    }
    // Outgoing number
    else if (k.includes('ເລກທີອອກ') || k.includes('ເລກຂາອອກ') || k.includes('outgoingno')) {
      doc.outgoingNo = v;
      if (doc.type === 'out') {
        doc.docNumber = v;
        if (!doc.docCode) doc.docCode = v;
      }
    }
    // Document Reference Code
    else if (
      k.includes('ເລກທີເອກະສານ') ||
      k.includes('ເລກເອກະສານ') ||
      k.includes('doccode') ||
      k === 'ເລກທີ'
    ) {
      doc.docCode = v;
      if (!doc.docNumber && doc.type === 'out') doc.docNumber = v;
    }
    // General doc number (if not set yet)
    else if (k.includes('ເລກທີລົງທະບຽນ') || k.includes('docnumber') || k.includes('ເລກທີ')) {
      if (!doc.docNumber) doc.docNumber = v;
      if (!doc.incomingNo && doc.type === 'in') doc.incomingNo = v;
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
    // Assigned To (ມອບໃຫ້ພະແນກ / ມອບໃຫ້ ພ/ນ ວິຊາສະເພາະ)
    else if (
      k.includes('ມອບໃຫ້') ||
      k.includes('ວິຊາສະເພາະ') ||
      k.includes('assignedto')
    ) {
      doc.assignedTo = v;
    }
    // Staff Content (ພະແນກ-ເນື້ອໃນ / ພ/ນ - ເນື້ອໃນ)
    else if (k.includes('staffcontent') || k.includes('ເນື້ອໃນ') || k === 'ພ/ນ - ເນື້ອໃນ' || k === 'ພະແນກ-ເນື້ອໃນ') {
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

    // Category (ໝວດໝູ່ເອກະສານ) - skip if it is the type marker column
    if (
      (k.includes('ໝວດໝູ່') || k.includes('category') || k.includes('ປະເພດ')) &&
      !v.includes('ຂາເຂົ້າ') &&
      !v.includes('ຂາອອກ') &&
      v.toLowerCase() !== 'in' &&
      v.toLowerCase() !== 'out'
    ) {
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

    // Notes
    if (k.includes('ໝາຍເຫດ') || k.includes('notes') || k.includes('note')) {
      if (v === 'ຂາເຂົ້າ' || v.toLowerCase() === 'in' || v === 'ຂາອອກ' || v.toLowerCase() === 'out') {
        // already handled in type detection
      } else {
        doc.notes = v;
      }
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

export default function ExcelImportModal({ defaultType = 'auto', existingDocs = [], onClose, onImport }) {
  const [targetType] = useState(defaultType); // 'auto', 'in', 'out'
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [parsedDocs, setParsedDocs] = useState([]);
  const [selectedIndices, setSelectedIndices] = useState(new Set());
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'ok' | 'duplicate' | 'error'
  const [previewSearch, setPreviewSearch] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Analyze each parsed row for validation issues and duplicates (vs DB and within file)
  const analyzedRows = useMemo(() => {
    const seenInFile = new Set();
    return parsedDocs.map((d, idx) => {
      const issues = [];
      if (!d.subject?.trim()) issues.push('ຂາດຫົວຂໍ້');
      if (!d.org?.trim()) issues.push('ຂາດພາກສ່ວນ');
      if (!d.date || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) issues.push('ວັນທີບໍ່ຖືກ');

      const docNo = (d.incomingNo || d.outgoingNo || d.docNumber || d.docCode || '').trim();
      const dupInDb = Boolean(
        docNo &&
          existingDocs.some(
            (ex) =>
              ex.type === d.type &&
              ((ex.docNumber && ex.docNumber === docNo) ||
                (d.incomingNo && ex.incomingNo === d.incomingNo) ||
                (d.docCode && ex.docCode === d.docCode))
          )
      );

      const fileKey = docNo ? `${d.type}:${docNo}` : '';
      const dupInFile = Boolean(fileKey && seenInFile.has(fileKey));
      if (fileKey) seenInFile.add(fileKey);

      const isDuplicate = dupInDb || dupInFile;
      const status = issues.length > 0 ? 'error' : isDuplicate ? 'duplicate' : 'ok';

      return { doc: d, idx, issues, dupInDb, dupInFile, isDuplicate, status };
    });
  }, [parsedDocs, existingDocs]);

  const okCount = analyzedRows.filter((r) => r.status === 'ok').length;
  const dupCount = analyzedRows.filter((r) => r.status === 'duplicate').length;
  const errCount = analyzedRows.filter((r) => r.status === 'error').length;

  const filteredPreview = useMemo(() => {
    const q = previewSearch.trim().toLowerCase();
    return analyzedRows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      const d = r.doc;
      return [d.incomingNo, d.docNumber, d.docCode, d.org, d.subject, d.signer, d.category]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [analyzedRows, statusFilter, previewSearch]);

  const initSelectionForDocs = (docs) => {
    const seen = new Set();
    const initial = new Set();
    docs.forEach((d, idx) => {
      const docNo = (d.incomingNo || d.outgoingNo || d.docNumber || d.docCode || '').trim();
      const dupDb = Boolean(
        docNo &&
          existingDocs.some(
            (ex) =>
              ex.type === d.type &&
              ((ex.docNumber && ex.docNumber === docNo) ||
                (d.incomingNo && ex.incomingNo === d.incomingNo) ||
                (d.docCode && ex.docCode === d.docCode))
          )
      );
      const fileKey = docNo ? `${d.type}:${docNo}` : '';
      const dupFile = Boolean(fileKey && seen.has(fileKey));
      if (fileKey) seen.add(fileKey);
      const hasIssue = !d.subject?.trim() || !d.org?.trim();
      if (!dupDb && !dupFile && !hasIssue) {
        initial.add(idx);
      }
    });
    setSelectedIndices(initial);
    setStatusFilter('all');
    setPreviewSearch('');
  };

  const toggleSelectRow = (idx) => {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const selectValidOnly = () => {
    setSelectedIndices(new Set(analyzedRows.filter((r) => r.status === 'ok').map((r) => r.idx)));
  };

  const selectAllFiltered = () => {
    const allFilteredSelected =
      filteredPreview.length > 0 && filteredPreview.every((r) => selectedIndices.has(r.idx));
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      filteredPreview.forEach((r) => {
        if (allFilteredSelected) next.delete(r.idx);
        else next.add(r.idx);
      });
      return next;
    });
  };

  const toggleDocType = (idx) => {
    setParsedDocs((prev) =>
      prev.map((d, i) => {
        if (i !== idx) return d;
        const nextType = d.type === 'in' ? 'out' : 'in';
        return {
          ...d,
          type: nextType,
          status: nextType === 'in' ? 'ລໍຖ້າດຳເນີນການ' : 'ສົ່ງແລ້ວ',
        };
      })
    );
  };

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
        initSelectionForDocs(docs);
      } else {
        // Excel file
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
        initSelectionForDocs(docs);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'ເກີດຂໍ້ຜິດພາດໃນການອ່ານໄຟລ໌');
      setParsedDocs([]);
      setSelectedIndices(new Set());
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
    const docsToImport = parsedDocs.filter((_, idx) => selectedIndices.has(idx));
    if (docsToImport.length === 0) return;
    setImporting(true);
    setProgress(0);

    try {
      await onImport(docsToImport, (current, total) => {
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

  const inCount = parsedDocs.filter((d) => d.type === 'in').length;
  const outCount = parsedDocs.filter((d) => d.type === 'out').length;

  const downloadTemplate = () => {
    const headers = [
      'ປະເພດເອກະສານ',
      'ເລກທີເອກະສານເຂົ້າ',
      'ເລກທີເອກະສານ',
      'ລົງວັນທີ',
      'ລົງລາຍເຊັນ',
      'ສຳເນົາ/ບໍ່ສຳເນົາ',
      'ວັນທີຮັບ',
      'ມາຈາກພາກສ່ວນ',
      'ຫົວຂໍ້ເອກະສານ',
      'ໝວດໝູ່ເອກະສານ',
      'ລະດັບຄວາມຮີບດ່ວນ',
      'ສະຖານະ',
      'ກຳນົດຕອບກັບ',
      'ມອບໃຫ້ພະແນກ',
      'ໝາຍເຫດ',
    ];
    const sampleRows = [
      [
        'ຂາເຂົ້າ',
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
        'ພະແນກຄຸ້ມຄອງລະບົບຄອມພິວເຕີ',
        'ມອບໝາຍໃຫ້ທີມງານໄອທີກະກຽມຂໍ້ມູນ',
      ],
      [
        'ຂາອອກ',
        '',
        '89/ຫກ',
        '2026-11-10',
        'ທ່ານ ຫົວໜ້າຫ້ອງການ',
        'ບໍ່ສຳເນົາ',
        '2026-11-10',
        'ກະຊວງການເງິນ',
        'ລາຍງານສະຫຼຸບການເງິນປະຈຳເດືອນ 10',
        'ໜັງສືສະເໜີ',
        'ປົກກະຕິ',
        'ສົ່ງແລ້ວ',
        '',
        '',
        '',
      ],
    ];

    const csvContent =
      '\uFEFF' +
      headers.join(',') +
      '\n' +
      sampleRows.map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');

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
          {/* Template Download */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={downloadTemplate}
              className="flex items-center gap-1.5 text-xs text-green-700 dark:text-green-400 hover:underline font-medium cursor-pointer"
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

          {/* Data Preview & Verification */}
          {parsedDocs.length > 0 && !loading && (
            <div className="space-y-3">
              {/* Summary & Filter Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Table size={14} className="text-green-700" />
                  ທັງໝົດ {parsedDocs.length} ລາຍການ (ເລືອກ {selectedIndices.size})
                </span>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`px-2 py-0.5 rounded-full font-medium cursor-pointer border ${statusFilter === 'all'
                      ? 'bg-slate-800 text-white border-slate-800 dark:bg-slate-200 dark:text-slate-900'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                  >
                    ທັງໝົດ ({parsedDocs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('ok')}
                    className={`px-2 py-0.5 rounded-full font-medium cursor-pointer border ${statusFilter === 'ok'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                      }`}
                  >
                    ✓ ຜ່ານ ({okCount})
                  </button>
                  {dupCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setStatusFilter('duplicate')}
                      className={`px-2 py-0.5 rounded-full font-medium cursor-pointer border ${statusFilter === 'duplicate'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                        }`}
                    >
                      ⚠ ຊໍ້າ ({dupCount})
                    </button>
                  )}
                  {errCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setStatusFilter('error')}
                      className={`px-2 py-0.5 rounded-full font-medium cursor-pointer border ${statusFilter === 'error'
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800'
                        }`}
                    >
                      ✕ ຂາດຂໍ້ມູນ ({errCount})
                    </button>
                  )}
                </div>
              </div>

              {/* Search & Quick Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={previewSearch}
                    onChange={(e) => setPreviewSearch(e.target.value)}
                    placeholder="ຄົ້ນຫາເພື່ອກວດຂໍ້ມູນ (ເລກທີ, ຫົວຂໍ້, ພາກສ່ວນ)..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-green-600"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs shrink-0">
                  <span className="text-green-700 dark:text-green-400 font-medium">ເຂົ້າ: {inCount}</span>
                  <span className="text-blue-700 dark:text-blue-400 font-medium">ອອກ: {outCount}</span>
                  {(dupCount > 0 || errCount > 0) && (
                    <button
                      type="button"
                      onClick={selectValidOnly}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-medium hover:bg-emerald-100 cursor-pointer"
                    >
                      ເລືອກສະເພາະແຖວທີ່ຜ່ານ
                    </button>
                  )}
                </div>
              </div>

              {/* Full Preview Table (scrollable, all rows) */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-auto max-h-72">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100/90 dark:bg-slate-800 sticky top-0 z-10">
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                      <th className="px-3 py-2 text-center w-8">
                        <input
                          type="checkbox"
                          checked={filteredPreview.length > 0 && filteredPreview.every((r) => selectedIndices.has(r.idx))}
                          onChange={selectAllFiltered}
                          className="rounded border-slate-300 text-green-700 cursor-pointer"
                        />
                      </th>
                      <th className="px-2 py-2 text-center">#</th>
                      <th className="px-3 py-2">ກວດສອບ</th>
                      <th className="px-3 py-2 text-center">ປະເພດ</th>
                      <th className="px-3 py-2">ເລກທີລົງທະບຽນ</th>
                      <th className="px-3 py-2">ເລກທີເອກະສານ</th>
                      <th className="px-3 py-2">ວັນທີ</th>
                      <th className="px-3 py-2">ພາກສ່ວນ</th>
                      <th className="px-3 py-2 min-w-[180px]">ຫົວຂໍ້</th>
                      <th className="px-3 py-2">ໝວດໝູ່</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredPreview.map(({ doc: d, idx, issues, dupInDb, status }) => {
                      const isChecked = selectedIndices.has(idx);
                      return (
                        <tr
                          key={idx}
                          className={
                            status === 'error'
                              ? 'bg-red-50/60 dark:bg-red-950/20'
                              : status === 'duplicate'
                                ? 'bg-amber-50/50 dark:bg-amber-950/20'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }
                        >
                          <td className="px-3 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectRow(idx)}
                              className="rounded border-slate-300 text-green-700 cursor-pointer"
                            />
                          </td>
                          <td className="px-2 py-2 text-center text-slate-400 font-mono">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            {status === 'ok' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                                <Check size={11} /> ຜ່ານ
                              </span>
                            )}
                            {status === 'duplicate' && (
                              <span
                                title={dupInDb ? 'ຊໍ້າກັບຂໍ້ມູນໃນຖານຂໍ້ມູນ' : 'ຊໍ້າກັນໃນໄຟລ໌ Excel'}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                              >
                                <AlertTriangle size={11} /> {dupInDb ? 'ຊໍ້າ (DB)' : 'ຊໍ້າ (ໄຟລ໌)'}
                              </span>
                            )}
                            {status === 'error' && (
                              <span
                                title={issues.join(', ')}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                              >
                                <AlertCircle size={11} /> {issues[0]}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => toggleDocType(idx)}
                              title="ຄລິກເພື່ອປ່ຽນ ຂາເຂົ້າ / ຂາອອກ"
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer transition-all border ${
                                d.type === 'in'
                                  ? 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800'
                                  : 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800'
                              }`}
                            >
                              {d.type === 'in' ? '🟢 ຂາເຂົ້າ' : '🔵 ຂາອອກ'}
                            </button>
                          </td>
                          <td className="px-3 py-2 font-mono text-green-800 dark:text-green-400 whitespace-nowrap">
                            {d.incomingNo || d.outgoingNo || d.docNumber || '-'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-700 dark:text-slate-300">
                            {d.docCode || '-'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-500">
                            {formatThaiDate(d.date)}
                          </td>
                          <td className="px-3 py-2 max-w-[150px] truncate text-slate-700 dark:text-slate-300">
                            {d.org || <span className="text-red-500 italic">(ວ່າງ)</span>}
                          </td>
                          <td className="px-3 py-2 max-w-[220px] truncate text-slate-900 dark:text-slate-100">
                            {d.subject || <span className="text-red-500 italic">(ວ່າງ)</span>}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-500">
                            {d.category || '-'}
                          </td>
                        </tr>
                      );
                    })}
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
            variant={targetType === 'out' ? 'seal' : 'primary'}
            size="sm"
            onClick={handleConfirmImport}
            disabled={selectedIndices.size === 0 || importing || loading}
          >
            {importing ? (
              <>
                <Loader2 size={14} className="animate-spin" /> ກຳລັງນຳເຂົ້າ...
              </>
            ) : (
              <>
                <Check size={14} /> ຢືນຢັນນຳເຂົ້າ {selectedIndices.size > 0 ? `(${selectedIndices.size} ລາຍການ)` : ''}
              </>
            )}
          </Btn>
        </div>
      </div>
    </div>
  );
}

