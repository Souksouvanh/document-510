import React, { useState, useEffect, useMemo } from 'react';
import { Search, X, Inbox, Send, ChevronRight } from 'lucide-react';
import { formatThaiDateShort } from '../documentData.js';

export default function GlobalSearchModal({ documents, onClose, onSelect }) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return documents.slice(0, 8);
    return documents
      .filter((d) =>
        [
          d.docNumber,
          d.incomingNo,
          d.docCode,
          d.subject,
          d.org,
          d.signer,
          d.assignedTo,
          d.category,
          d.notes,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 15);
  }, [documents, query]);

  const safeIdx = Math.min(activeIdx, Math.max(0, results.length - 1));

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(results.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && results[safeIdx]) {
        e.preventDefault();
        onSelect(results[safeIdx]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, onSelect, results, safeIdx]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-3 sm:px-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden z-10 animate-in">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <Search size={18} className="text-green-700 dark:text-green-500 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="ຄົ້ນຫາດ່ວນ: ເລກທີ, ຫົວຂໍ້, ກົມກອງ, ຜູ້ເຊັນ..."
            className="w-full bg-transparent text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              ບໍ່ພົບເອກະສານທີ່ຄົ້ນຫາ
            </div>
          ) : (
            results.map((doc, idx) => {
              const isIn = doc.type === 'in';
              const isActive = idx === safeIdx;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onSelect(doc)}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors cursor-pointer ${isActive
                    ? 'bg-green-50/80 dark:bg-green-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isIn
                      ? 'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300'
                      : 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                      }`}
                  >
                    {isIn ? <Inbox size={15} /> : <Send size={15} />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold font-mono-num text-slate-700 dark:text-slate-300">
                        {doc.docNumber}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${isIn
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                          }`}
                      >
                        {isIn ? 'ຂາເຂົ້າ' : 'ຂາອອກ'}
                      </span>
                      <span className="text-slate-400">• {formatThaiDateShort(doc.date)}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate mt-0.5">
                      {doc.subject}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {doc.org}
                    </p>
                  </div>

                  <ChevronRight size={16} className="text-slate-300 dark:text-slate-600 shrink-0" />
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between text-[11px] text-slate-400">
          <span>↑↓ ເລື່ອນ · Enter ເປີດເບິ່ງ · Esc ປິດ</span>
          <span>ພົບ {results.length} ລາຍການ</span>
        </div>
      </div>
    </div>
  );
}

