import React, { useMemo, useState } from 'react';
import {
  Inbox,
  Send,
  AlertTriangle,
  FilePlus,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  FileText,
  ChevronRight,
  Files,
} from 'lucide-react';
import {
  THAI_MONTHS_SHORT,
  URGENCY_LEVELS,
  formatThaiDate,
  formatThaiDateShort,
  pad,
  todayISO,
} from '../documentData.js';
import { StatCard, Btn } from './ui.jsx';

export default function Dashboard({ documents, onView, onGo, onAdd }) {
  const [filterType, setFilterType] = useState('all');

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentMonthKey = `${currentYear}-${pad(currentMonth + 1, 2)}`;
  const todayKey = todayISO();

  const {
    totalIn,
    totalOut,
    inThisMonth,
    outThisMonth,
    inToday,
    outToday,
    urgentDocs,
    sixMonths,
    maxSixMonthVal,
  } = useMemo(() => {
    let inTotal = 0;
    let outTotal = 0;
    let inMonth = 0;
    let outMonth = 0;
    let inDay = 0;
    let outDay = 0;
    const urgent = [];

    // Build last 6 months buckets (oldest -> newest)
    const months = [];
    const monthMap = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      const key = `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}`;
      const entry = {
        key,
        label: THAI_MONTHS_SHORT[d.getMonth()],
        in: 0,
        out: 0,
      };
      months.push(entry);
      monthMap[key] = entry;
    }

    for (const d of documents) {
      const dateStr = d.date || '';
      const isThisMonth = dateStr.startsWith(currentMonthKey);
      const isToday = dateStr === todayKey;
      const monthBucket = monthMap[dateStr.slice(0, 7)];

      if (d.type === 'in') {
        inTotal++;
        if (isThisMonth) inMonth++;
        if (isToday) inDay++;
        if (monthBucket) monthBucket.in++;
      } else {
        outTotal++;
        if (isThisMonth) outMonth++;
        if (isToday) outDay++;
        if (monthBucket) monthBucket.out++;
      }
      if (
        urgent.length < 10 &&
        (d.urgency === 'urgent' || d.urgency === 'very_urgent' || d.urgency === 'top_urgent')
      ) {
        urgent.push(d);
      }
    }

    const maxVal = Math.max(1, ...months.map((m) => Math.max(m.in, m.out)));

    return {
      totalIn: inTotal,
      totalOut: outTotal,
      inThisMonth: inMonth,
      outThisMonth: outMonth,
      inToday: inDay,
      outToday: outDay,
      urgentDocs: urgent,
      sixMonths: months,
      maxSixMonthVal: maxVal,
    };
  }, [documents, currentMonthKey, todayKey, currentYear, currentMonth]);

  // Recent documents
  const recentDocs = useMemo(
    () => documents.filter((d) => filterType === 'all' || d.type === filterType).slice(0, 7),
    [documents, filterType]
  );

  return (
    <div className="space-y-6">
      {/* ==================================================================
          TOP BANNER & QUICK ACTIONS
          ================================================================== */}
      <div className="relative overflow-hidden rounded-2xl border border-green-500/30 dark:border-green-400/30 bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-500 dark:[background-image:none] dark:bg-green-600 p-6 sm:p-7 text-white shadow-lg">
        {/* Background glow effects */}
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -top-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-medium mb-3">
              <Calendar size={13} />
              {/* <span>ປີງົບປະມານ พ.ศ. {beYear}</span> */}
              <span className="w-1 h-1 rounded-full bg-white" />
              <span>ວັນທີ {formatThaiDate(todayISO())}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-thai">
              ລະບົບຈັດການເອກະສານ ຂາເຂົ້າ-ຂາອອກ
            </h2>
            <p className="text-sm text-green-50/90 mt-1 max-w-xl">
              ຈັດການເອກະສານເຂົ້າອອກ ພ້ອມທັງຕິດຕາມກຳນົດເວລາ ໄດ້ຢ່າງສະດວກ ແລະວ່ອງໄວ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2 md:pt-0">
            <button
              type="button"
              onClick={() => onAdd({ defaultType: 'in' })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 active:bg-emerald-100 text-emerald-800 font-semibold text-sm shadow-md transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <FilePlus size={16} className="text-emerald-700" /> ບັນທຶກເອກະສານຂາເຂົ້າ
            </button>
            <button
              type="button"
              onClick={() => onAdd({ defaultType: 'out' })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-medium text-sm backdrop-blur-md transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] cursor-pointer border border-white/20"
            >
              <Send size={15} /> ບັນທຶກເອກະສານຂາອອກ
            </button>
          </div>
        </div>
      </div>

      {/* ==================================================================
          KPI STATS CARDS
          ================================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="ເອກະສານວັນນີ້"
          value={inToday + outToday}
          icon={Calendar}
          color="emerald"
          subtitle={`ເຂົ້າ ${inToday} · ອອກ ${outToday} ສະບັບ`}
          onClick={() => onGo('in')}
        />
        <StatCard
          label="ເອກະສານເຂົ້າເດືອນນີ້"
          value={inThisMonth}
          icon={Inbox}
          color="blue"
          subtitle={`ທັງໝົດ ${totalIn} ສະບັບ`}
          onClick={() => onGo('in')}
        />
        <StatCard
          label="ເອກະສານອອກເດືອນນີ້"
          value={outThisMonth}
          icon={Send}
          color="blue"
          subtitle={`ທັງໝົດ ${totalOut} ສະບັບ`}
          onClick={() => onGo('out')}
        />
        <StatCard
          label="ເອກະສານທັງໝົດ"
          value={documents.length}
          icon={Files}
          color="green"
          subtitle={`ເຂົ້າ ${totalIn} · ອອກ ${totalOut} ສະບັບ`}
          onClick={() => onGo('in')}
        />
      </div>

      {/* ==================================================================
          MAIN CONTENT GRIDS: RECENT & ATTENTION
          ================================================================== */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Documents Table (2 columns on lg) */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 gap-3">
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-green-700 dark:text-green-500" />
              <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100 font-thai">
                ລາຍການເອກະສານລ່າສຸດ
              </h3>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg self-start sm:self-auto text-xs">
              <button
                type="button"
                onClick={() => setFilterType('all')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${filterType === 'all'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
              >
                ທັງໝົດ
              </button>
              <button
                type="button"
                onClick={() => setFilterType('in')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${filterType === 'in'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
              >
                ຂາເຂົ້າ
              </button>
              <button
                type="button"
                onClick={() => setFilterType('out')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${filterType === 'out'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
              >
                ຂາອອກ
              </button>
            </div>
          </div>

          {recentDocs.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-slate-500">
              <FileText size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">ຍັງບໍ່ມີເອກະສານໃນລະບົບ</p>
              <Btn
                variant="ghost"
                size="sm"
                className="mt-2"
                onClick={() => onAdd({ defaultType: 'in' })}
              >
                + ເພີ່ມເອກະສານສະບັບທຳອິດ
              </Btn>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 overflow-x-auto">
              {recentDocs.map((doc) => {
                return (
                  <div
                    key={doc.id}
                    onClick={() => onView(doc)}
                    className="flex items-center gap-3.5 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group"
                  >
                    {/* Icon indicator */}
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${doc.type === 'in'
                        ? 'bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-500'
                        : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400'
                        }`}
                    >
                      {doc.type === 'in' ? <Inbox size={15} /> : <Send size={15} />}
                    </div>

                    {/* Document Number & Subject */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`tabular-nums text-xs font-semibold ${doc.type === 'in' ? 'text-green-800 dark:text-green-500' : 'text-red-700 dark:text-red-400'}`}>
                          ເລກທີ {doc.docNumber}
                        </span>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 hidden sm:inline">
                          • {formatThaiDateShort(doc.date)}
                        </span>
                      </div>
                      <p className={`text-sm font-medium text-slate-800 dark:text-slate-200 truncate mt-0.5 transition-colors ${doc.type === 'in' ? 'group-hover:text-green-700 dark:group-hover:text-green-500' : 'group-hover:text-red-700 dark:group-hover:text-red-400'}`}>
                        {doc.subject}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {doc.type === 'in' ? 'ຈາກ' : 'ເຖິງ'}: {doc.org}
                      </p>
                    </div>

                    {/* Chevron */}
                    <div className="flex items-center gap-2 shrink-0">
                      <ChevronRight
                        size={16}
                        className="text-slate-300 dark:text-slate-600 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors hidden sm:block"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer link to list */}
          <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              ສະແດງເອກະສານລ່າສຸດ {recentDocs.length} ສະບັບ
            </span>
            <button
              type="button"
              onClick={() => onGo(filterType === 'out' ? 'out' : 'in')}
              className="inline-flex items-center gap-1 font-medium text-green-700 hover:text-green-800 dark:text-green-500 cursor-pointer"
            >
              ເບິ່ງທັງໝົດ <ArrowUpRight size={13} />
            </button>
          </div>
        </div>

        {/* Urgent Documents Widget (1 column on lg) */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400" />
              <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100 font-thai">
                ເອກະສານດ່ວນຫຼ້າສຸດ
              </h3>
            </div>
            {urgentDocs.length > 0 && (
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                {urgentDocs.length}
              </span>
            )}
          </div>

          <div className="flex-1 p-4 overflow-y-auto max-h-[420px]">
            {urgentDocs.length === 0 ? (
              <div className="py-12 text-center text-slate-400 dark:text-slate-500">
                <CheckCircle2 size={36} className="mx-auto mb-2 text-emerald-500/80" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  ບໍ່ມີເອກະສານດ່ວນ
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  ເອກະສານທັງໝົດຢູ່ໃນລະດັບປົກກະຕິ
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {urgentDocs.map((doc) => {
                  const isHighUrgent = doc.urgency === 'very_urgent' || doc.urgency === 'top_urgent';
                  const urgencyLabel =
                    URGENCY_LEVELS.find((u) => u.id === doc.urgency)?.label || 'ດ່ວນ';

                  return (
                    <div
                      key={doc.id}
                      onClick={() => onView(doc)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer hover:shadow-sm ${isHighUrgent
                        ? 'border-red-200/90 bg-red-50/50 dark:border-red-900/40 dark:bg-red-950/20'
                        : 'border-amber-200/90 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-950/20'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {doc.docNumber}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${isHighUrgent
                            ? 'bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                            }`}
                        >
                          {urgencyLabel}
                        </span>
                      </div>

                      <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mt-1.5 line-clamp-2">
                        {doc.subject}
                      </h4>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                        <span className="truncate max-w-[150px]">{doc.org}</span>
                        <span>{formatThaiDateShort(doc.date)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
            <Btn
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={() => onGo('in')}
            >
              ເບິ່ງເອກະສານເຂົ້າທັງໝົດ
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
