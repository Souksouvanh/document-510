import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  Search,
  Download,
  FileText,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  Plus,
  LayoutGrid,
  List as ListIcon,
  Calendar,
  Building,
  Send,
  Inbox,
  Paperclip,
  Upload,
  Trash2,
  FileSpreadsheet,
  Copy,
  Check,
  Pencil,
} from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  DEPARTMENT_OPTIONS,
  URGENCY_LEVELS,
  formatThaiDate,
  formatThaiDateShort,
  downloadCSV,
  downloadExcel,
  todayISO,
} from '../documentData.js';
import { Btn, EmptyState } from './ui.jsx';
const ExcelImportModal = lazy(() => import('./ExcelImportModal.jsx'));


export default function DocList({ type, documents, onView, onEdit, onAdd, onImport, onBulkDelete }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [copyFilter, setCopyFilter] = useState('all');
  const [fileFilter, setFileFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'
  const [sortBy, setSortBy] = useState('date_desc');
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [importOpen, setImportOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [copiedId, setCopiedId] = useState(null);

  const isIncoming = type === 'in';

  // Filter and sort documents
  const filtered = useMemo(() => {
    return documents
      .filter((d) => d.type === type)
      .filter((d) => categoryFilter === 'all' || d.category === categoryFilter)
      .filter((d) => urgencyFilter === 'all' || (d.urgency || 'normal') === urgencyFilter)
      .filter((d) => !isIncoming || deptFilter === 'all' || d.assignedTo === deptFilter)
      .filter((d) => {
        if (copyFilter === 'all') return true;
        const isCopy = d.copyType === 1 || d.copyType === '1' || d.copyType === 'ສຳເນົາ';
        return copyFilter === 'copy' ? isCopy : !isCopy;
      })
      .filter((d) => {
        if (fileFilter === 'all') return true;
        return fileFilter === 'has_file' ? Boolean(d.fileName) : !d.fileName;
      })
      .filter((d) => !dateFrom || (d.date || '') >= dateFrom)
      .filter((d) => !dateTo || (d.date || '') <= dateTo)
      .filter((d) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return [d.docNumber, d.incomingNo, d.docCode, d.signer, d.copyType, d.org, d.subject, d.category, d.assignedTo, d.notes]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        if (sortBy === 'date_desc') return (b.date || '').localeCompare(a.date || '');
        if (sortBy === 'date_asc') return (a.date || '').localeCompare(b.date || '');
        if (sortBy === 'number_desc') return (b.docNumber || '').localeCompare(a.docNumber || '');
        if (sortBy === 'number_asc') return (a.docNumber || '').localeCompare(b.docNumber || '');
        return 0;
      });
  }, [documents, type, search, categoryFilter, urgencyFilter, deptFilter, copyFilter, fileFilter, dateFrom, dateTo, isIncoming, sortBy]);

  const handleCopyDocNumber = async (doc, e) => {
    e.stopPropagation();
    const num = isIncoming ? (doc.incomingNo || doc.docNumber) : (doc.docCode || doc.docNumber);
    if (!num) return;

    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(num);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = num;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      copied = document.execCommand('copy');
      document.body.removeChild(ta);
    }

    if (copied) {
      setCopiedId(doc.id);
      setTimeout(() => setCopiedId((prev) => (prev === doc.id ? null : prev)), 1500);
    }
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const activeSelectedIds = useMemo(() => {
    if (selectedIds.size === 0) return new Set();
    const visibleIds = new Set(filtered.map((d) => d.id));
    return new Set(Array.from(selectedIds).filter((id) => visibleIds.has(id)));
  }, [filtered, selectedIds]);

  // Bulk selection handlers
  const toggleSelect = (id, e) => {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (activeSelectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((d) => d.id)));
    }
  };

  const handleExportCSV = () => {
    const toExport =
      activeSelectedIds.size > 0
        ? filtered.filter((d) => activeSelectedIds.has(d.id))
        : filtered;
    const filename = `${isIncoming ? 'ເອກະສານຂາເຂົ້າ' : 'ເອກະສານຂາອອກ'}_${todayISO()}.csv`;
    downloadCSV(toExport, filename);
  };

  const handleExportExcel = () => {
    const toExport =
      activeSelectedIds.size > 0
        ? filtered.filter((d) => activeSelectedIds.has(d.id))
        : filtered;
    const title = isIncoming ? 'ປື້ມຕິດຕາມເອກະສານຂາເຂົ້າ' : 'ປື້ມຕິດຕາມເອກະສານຂາອອກ';
    const filename = `${title}_${todayISO()}.xlsx`;
    downloadExcel(toExport, filename, { title });
  };

  return (
    <div className="space-y-4">
      {/* ==================================================================
          PAGE TITLE BAR
          ================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isIncoming
              ? 'bg-green-700 text-white dark:bg-green-600'
              : 'bg-red-700 text-white dark:bg-red-600'
              }`}
          >
            {isIncoming ? <Inbox size={20} /> : <Send size={20} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-thai">
                {isIncoming ? 'ເອກະສານຂາເຂົ້າ' : 'ເອກະສານຂາອອກ'}
              </h2>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {filtered.length} ສະບັບ
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isIncoming
                ? 'ບັນທຶກເອກະສານເຂົ້າ ແລະ ຕິດຕາມວຽກ'
                : 'ບັນທຶກເອກະສານຂາອອກ'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {onImport && (
            <Btn
              variant="secondary"
              size="sm"
              onClick={() => setImportOpen(true)}
              title="ນຳເຂົ້າຂໍ້ມູນເອກະສານຈາກ Excel (.xlsx, .xls) ຫຼື CSV"
            >
              <Upload size={14} />
              <span className="hidden sm:inline">ນຳເຂົ້າ</span> Excel/CSV
            </Btn>
          )}
          {onBulkDelete && activeSelectedIds.size > 0 && (
            <Btn
              variant="danger"
              size="sm"
              onClick={() => {
                if (window.confirm(`ຕ້ອງການລົບເອກະສານທີ່ເລືອກທັງໝົດ ${activeSelectedIds.size} ສະບັບແທ້ບໍ່?`)) {
                  onBulkDelete(Array.from(activeSelectedIds));
                  setSelectedIds(new Set());
                }
              }}
              title="ລົບເອກະສານທີ່ເລືອກທັງໝົດ"
            >
              <Trash2 size={14} />
              ລົບ ({activeSelectedIds.size})
            </Btn>
          )}
          <Btn
            variant="secondary"
            size="sm"
            onClick={handleExportExcel}
            title="ສົ່ງອອກລາຍການເອກະສານເປັນໄຟລ໌ Excel (.xlsx)"
          >
            <FileSpreadsheet size={14} className="text-green-700 dark:text-green-400" />
            <span className="hidden sm:inline">Excel</span>
            {activeSelectedIds.size > 0 && ` (${activeSelectedIds.size})`}
          </Btn>
          <Btn
            variant="secondary"
            size="sm"
            onClick={handleExportCSV}
            title="ສົ່ງອອກລາຍການເອກະສານເປັນໄຟລ໌ CSV"
          >
            <Download size={14} />
            <span className="hidden sm:inline">CSV</span>
            {activeSelectedIds.size > 0 && ` (${activeSelectedIds.size})`}
          </Btn>
          <Btn
            variant={isIncoming ? 'primary' : 'seal'}
            size="sm"
            onClick={onAdd}
          >
            <Plus size={15} /> ບັນທຶກເອກະສານໃໝ່
          </Btn>
        </div>
      </div>

      {/* ==================================================================
          FILTER & SEARCH BAR
          ================================================================== */}
      <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          {/* Search box */}
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ຄົ້ນຫາເລກທີ / ພາກສ່ວນ / ເລື່ອງ / ໝາຍເຫດ..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                ລ້າງ
              </button>
            )}
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm focus:outline-none focus:border-green-600"
          >
            <option value="all">ທຸກປະເພດເອກະສານ</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Sort selector */}
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm focus:outline-none focus:border-green-600"
            >
              <option value="date_desc">ວັນທີ: ລ່າສຸດກ່ອນ</option>
              <option value="date_asc">ວັນທີ: ເກົ່າສຸດກ່ອນ</option>
              <option value="number_desc">ເລກທີ: ຫຼາຍໄປນ້ອຍ</option>
              <option value="number_asc">ເລກທີ: ນ້ອຍໄປຫຼາຍ</option>
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 bg-slate-50 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title="ມຸມມອງຕາຕະລາງ"
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'table'
                  ? 'bg-white dark:bg-slate-700 text-green-700 dark:text-green-500 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
              >
                <ListIcon size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="ມຸມມອງກາດ"
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-700 text-green-700 dark:text-green-500 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
              >
                <LayoutGrid size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Secondary Filter Row: Urgency, Department (in only), Date Range */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80 text-xs">
          <select
            value={urgencyFilter}
            onChange={(e) => {
              setUrgencyFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-green-600"
          >
            <option value="all">ຄວາມຮີບດ່ວນ: ທັງໝົດ</option>
            {URGENCY_LEVELS.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>

          {isIncoming && (
            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-green-600"
            >
              <option value="all">ພະແນກຮັບຜິດຊອບ: ທັງໝົດ</option>
              {DEPARTMENT_OPTIONS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          )}

          <select
            value={copyFilter}
            onChange={(e) => {
              setCopyFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-green-600"
          >
            <option value="all">ຮູບແບບ: ທັງໝົດ</option>
            <option value="original">ບໍ່ສຳເນົາ</option>
            <option value="copy">ສຳເນົາ</option>
          </select>

          <select
            value={fileFilter}
            onChange={(e) => {
              setFileFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-green-600"
          >
            <option value="all">ໄຟລ໌ແນບ: ທັງໝົດ</option>
            <option value="has_file">ມີໄຟລ໌ແນບ</option>
            <option value="no_file">ບໍ່ມີໄຟລ໌ແນບ</option>
          </select>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">ແຕ່ວັນທີ:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-green-600"
            />
            <span className="text-slate-400">ຫາ:</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-green-600"
            />
          </div>

          {(urgencyFilter !== 'all' || deptFilter !== 'all' || copyFilter !== 'all' || fileFilter !== 'all' || dateFrom || dateTo || categoryFilter !== 'all' || search) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('all');
                setUrgencyFilter('all');
                setDeptFilter('all');
                setCopyFilter('all');
                setFileFilter('all');
                setDateFrom('');
                setDateTo('');
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-medium cursor-pointer"
            >
              ລ້າງຕົວກອງ
            </button>
          )}
        </div>
      </div>

      {/* ==================================================================
          EMPTY STATE
          ================================================================== */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={`ບໍ່ພົບເອກະສານ${isIncoming ? 'ຂາເຂົ້າ' : 'ຂາອອກ'}`}
          description={
            search || categoryFilter !== 'all'
              ? 'ລອງປັບປ່ຽນຄຳຄົ້ນຫາ ຫຼືຕົວເລືອກສະຖານະ'
              : `ເລີ່ມຕົ້ນບັນທຶກເອກະສານ${isIncoming ? 'ຂາເຂົ້າ' : 'ຂາອອກ'}ສະບັບທຳອິດໃນລະບົບ`
          }
          actionText="+ ບັນທຶກເອກະສານ"
          onAction={onAdd}
        />
      ) : viewMode === 'table' ? (
        /* ==================================================================
            TABLE VIEW
            ================================================================== */
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <th className="w-10 px-4 py-3.5 text-center">
                    <input
                      type="checkbox"
                      checked={activeSelectedIds.size === filtered.length && filtered.length > 0}
                      onChange={selectAll}
                      className="rounded border-slate-300 text-green-700 focus:ring-green-600 cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3.5">ເລກທີລົງທະບຽນ</th>
                  <th className="px-4 py-3.5">ວັນທີ</th>
                  <th className="px-4 py-3.5">{isIncoming ? 'ມາຈາກພາກສ່ວນ' : 'ເຖິງພາກສ່ວນ'}</th>
                  <th className="px-4 py-3.5 min-w-[240px]">ເລື່ອງ / ລາຍລະອຽດ</th>
                  <th className="px-4 py-3.5">ໝວດໝູ່</th>
                  <th className="px-4 py-3.5 text-center">ຮູບແບບ</th>
                  <th className="w-16 px-4 py-3.5 text-right">ການຈັດການ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {paginated.map((doc) => {
                  const isSelected = activeSelectedIds.has(doc.id);
                  const isCopy = doc.copyType === 1 || doc.copyType === '1' || doc.copyType === 'ສຳເນົາ';
                  const urgency = doc.urgency || 'normal';
                  const urgencyMeta = urgency !== 'normal' ? URGENCY_LEVELS.find((u) => u.id === urgency) : null;

                  return (
                    <tr
                      key={doc.id}
                      onClick={() => onView(doc)}
                      className={`group transition-colors cursor-pointer ${isSelected
                        ? 'bg-green-50/60 dark:bg-green-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                    >
                      <td className="px-4 py-3 text-center" onClick={(e) => toggleSelect(doc.id, e)}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => toggleSelect(doc.id, e)}
                          className="rounded border-slate-300 text-green-700 focus:ring-green-600 cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="tabular-nums font-semibold text-xs text-green-800 dark:text-green-500 bg-green-50 dark:bg-green-950/40 px-2 py-0.5 rounded-md border border-green-200/60 dark:border-green-950/60">
                          {isIncoming ? `ເລກທີເຂົ້າ ${doc.incomingNo || doc.docNumber}` : `ເລກທີ ${doc.docCode || doc.docNumber}`}
                        </span>
                        {doc.docCode && isIncoming && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            ເລກທີ <span className="font-medium text-slate-700 dark:text-slate-300">{doc.docCode}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        <div>{formatThaiDate(doc.date)}</div>
                        {doc.docDate && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            ລົງວັນທີ: {formatThaiDateShort(doc.docDate)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200 max-w-[180px] truncate">
                        {doc.org}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-green-700 dark:group-hover:text-green-500 transition-colors line-clamp-1">
                            {doc.subject}
                          </span>
                          {doc.fileName && (
                            <Paperclip size={13} className="text-slate-400 shrink-0" />
                          )}
                        </div>
                        {/* Type, Urgency, and Department badges */}
                        <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                          {isIncoming ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                              ຂາເຂົ້າ
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                              ຂາອອກ
                            </span>
                          )}
                          {urgencyMeta && (
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${urgency === 'urgent'
                                ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                                : 'bg-red-100 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800'
                                }`}
                            >
                              {urgencyMeta.label}
                            </span>
                          )}
                          {isIncoming && doc.assignedTo && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              {doc.assignedTo}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-xs text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                          {doc.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${isCopy
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                            }`}
                        >
                          {isCopy ? 'ສຳເນົາ' : 'ບໍ່ສຳເນົາ'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            title="ຄັດລອກເລກທີ"
                            onClick={(e) => handleCopyDocNumber(doc, e)}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {copiedId === doc.id ? (
                              <Check size={14} className="text-emerald-600" />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                          {onEdit && (
                            <button
                              type="button"
                              title="ແກ້ໄຂ"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEdit(doc);
                              }}
                              className="p-1 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Pencil size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            title="ລາຍລະອຽດ"
                            onClick={(e) => {
                              e.stopPropagation();
                              onView(doc);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-green-700 hover:bg-green-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ==================================================================
            GRID CARD VIEW
            ================================================================== */
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginated.map((doc) => {
            const isSelected = activeSelectedIds.has(doc.id);
            const isCopy = doc.copyType === 1 || doc.copyType === '1' || doc.copyType === 'ສຳເນົາ';
            const urgency = doc.urgency || 'normal';
            const urgencyMeta = urgency !== 'normal' ? URGENCY_LEVELS.find((u) => u.id === urgency) : null;

            return (
              <div
                key={doc.id}
                onClick={() => onView(doc)}
                className={`p-4 rounded-xl border shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group ${isSelected
                  ? 'border-green-500/80 bg-green-50/50 dark:bg-green-950/25 dark:border-green-700'
                  : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="tabular-nums font-semibold text-xs text-green-800 dark:text-green-500 bg-green-50 dark:bg-green-950/40 px-2 py-0.5 rounded border border-green-200/60 dark:border-green-950/60">
                        {isIncoming ? `ເລກທີເຂົ້າ ${doc.incomingNo || doc.docNumber}` : `ເລກທີ ${doc.docCode || doc.docNumber}`}
                      </span>
                      {doc.docCode && isIncoming && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          (ເລກທີ: {doc.docCode})
                        </span>
                      )}
                    </div>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => toggleSelect(doc.id, e)}
                      className="rounded border-slate-300 text-green-700 focus:ring-green-600 cursor-pointer shrink-0 mt-0.5"
                    />
                  </div>

                  <div className="flex items-start gap-1.5 mb-1">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-green-700 dark:group-hover:text-green-500 transition-colors line-clamp-2 flex-1">
                      {doc.subject}
                    </h3>
                    {doc.fileName && (
                      <Paperclip size={13} className="text-slate-400 shrink-0 mt-0.5" />
                    )}
                  </div>

                  {/* Type & Copy badges */}
                  <div className="mb-2 flex items-center gap-1.5 flex-wrap">
                    {isIncoming ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        ຂາເຂົ້າ
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                        ຂາອອກ
                      </span>
                    )}
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${isCopy
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                        }`}
                    >
                      {isCopy ? 'ສຳເນົາ' : 'ບໍ່ສຳເນົາ'}
                    </span>
                    {urgencyMeta && (
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold border ${urgency === 'urgent'
                          ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                          : 'bg-red-100 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800'
                          }`}
                      >
                        {urgencyMeta.label}
                      </span>
                    )}
                    {isIncoming && doc.assignedTo && (
                      <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {doc.assignedTo}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5 truncate">
                      <Building size={13} className="shrink-0 text-slate-400" />
                      <span className="truncate">{doc.org}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar size={13} className="shrink-0 text-slate-400" />
                      <span>{formatThaiDate(doc.date)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 truncate">{doc.category}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      title="ຄັດລອກເລກທີ"
                      onClick={(e) => handleCopyDocNumber(doc, e)}
                      className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {copiedId === doc.id ? (
                        <Check size={13} className="text-emerald-600" />
                      ) : (
                        <Copy size={13} />
                      )}
                    </button>
                    {onEdit && (
                      <button
                        type="button"
                        title="ແກ້ໄຂ"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(doc);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil size={13} />
                      </button>
                    )}
                    <span className="inline-flex items-center gap-1 text-green-700 dark:text-green-500 font-medium group-hover:translate-x-0.5 transition-transform">
                      ລາຍລະອຽດ <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {filtered.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>
              ສະແດງ {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} ຈາກທັງໝົດ {filtered.length} ສະບັບ
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value={25}>25 / ໜ້າ</option>
              <option value={50}>50 / ໜ້າ</option>
              <option value={100}>100 / ໜ້າ</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              title="ໜ້າທຳອິດ"
              disabled={safePage <= 1}
              onClick={() => setPage(1)}
              className="inline-flex items-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronsLeft size={14} />
            </button>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft size={14} /> ກ່ອນໜ້າ
            </button>
            <div className="flex items-center gap-1 px-1.5 font-semibold text-slate-800 dark:text-slate-200">
              <span>ໜ້າ</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={safePage}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    setPage(Math.max(1, Math.min(totalPages, val)));
                  }
                }}
                aria-label="ເລກໜ້າ"
                className="w-14 px-1.5 py-0.5 text-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-green-600"
              />
              <span>/ {totalPages}</span>
            </div>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              ຖັດໄປ <ChevronRight size={14} />
            </button>
            <button
              type="button"
              title="ໜ້າສຸດທ້າຍ"
              disabled={safePage >= totalPages}
              onClick={() => setPage(totalPages)}
              className="inline-flex items-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Excel / CSV Import Modal */}
      {importOpen && (
        <Suspense fallback={null}>
          <ExcelImportModal
            defaultType={type}
            existingDocs={documents}
            onClose={() => setImportOpen(false)}
            onImport={onImport}
          />
        </Suspense>
      )}
    </div>
  );
}
