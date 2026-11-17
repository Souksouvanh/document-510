import React, { useState } from 'react';
import {
  FileText,
  X,
  Trash2,
  Pencil,
  Printer,
  Download,
} from 'lucide-react';
import {
  formatThaiDate,
  daysUntil,
  STATUS_IN,
  STATUS_OUT,
} from '../documentData.js';
import { Badge, Btn, SealMark } from './ui.jsx';
import AttachmentPreview from './AttachmentPreview.jsx';
import DocHistory from "./DocHistory";


export default function DocViewModal({ doc, onClose, onEdit, onDelete, onStatusChange, canDelete }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isIncoming = doc.type === 'in';
  const dleft = doc.dueDate ? daysUntil(doc.dueDate) : null;
  const isOverdue = isIncoming && doc.status === 'ລໍຖ້າດຳເນີນການ' && dleft !== null && dleft < 0;

  const handlePrint = () => {
    window.print();
  };

  const statuses = isIncoming ? STATUS_IN : STATUS_OUT;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity no-print"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden z-10 animate-in flex flex-col max-h-[92vh]">
        {/* Modal Toolbar (hidden in print) */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 no-print">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${isIncoming ? 'bg-green-700' : 'bg-red-600'
                }`}
            />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isIncoming ? 'ເອກະສານຂາເຂົ້າ' : 'ເອກະສານຂາອອກ'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Btn
              variant="secondary"
              size="xs"
              onClick={handlePrint}
              title="ພິມໃບບິນການລົງທະບຽນ"
            >
              <Printer size={13} /> ພິມໃບບິນ
            </Btn>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Official Registration Slip Body */}
        <div className="px-6 py-6 overflow-y-auto space-y-5 print-slip-container flex-1">
          {/* Slip Official Header */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 dark:border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <SealMark size={48} color={isIncoming ? '#2E7D14' : '#B91C1C'} />
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 font-thai tracking-tight leading-snug">
                  ໃບຮັບຮອງການລົງທະບຽນເອກະສານ
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ລະບົບບໍລິຫານວຽກງານເອກະສານ
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="tabular-nums font-semibold text-lg text-green-800 dark:text-green-500 bg-green-50 dark:bg-green-950/40 px-3 py-1 rounded-lg border border-green-200 dark:border-green-900 inline-block">
                {isIncoming ? `ເລກທີເຂົ້າ: ${doc.incomingNo || doc.docNumber}` : `ເລກທີ: ${doc.docCode || doc.docNumber}`}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {isIncoming ? `ວັນທີຮັບ: ${formatThaiDate(doc.date)}` : `ວັນທີ: ${formatThaiDate(doc.date)}`}
              </p>
            </div>
          </div>

          {/* Subject & Core Meta */}
          <div className="space-y-3">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                ເລື່ອງ
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 leading-snug font-thai">
                {doc.subject}
              </h3>
            </div>

            {/* From/To & Category & Urgency */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-sm">
              {isIncoming && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    ເລກທີເອກະສານເຂົ້າ:
                  </span>
                  <span className="font-semibold text-green-800 dark:text-green-400">
                    {doc.incomingNo || doc.docNumber || '-'}
                  </span>
                </div>
              )}
              {doc.docCode && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    ເລກທີເອກະສານ:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {doc.docCode}
                  </span>
                </div>
              )}
              {doc.docDate && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    ລົງວັນທີ:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {formatThaiDate(doc.docDate)}
                  </span>
                </div>
              )}
              {doc.signer && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    ລົງລາຍເຊັນ:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {doc.signer}
                  </span>
                </div>
              )}
              {doc.signDate && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    ວັນທີເຊັນ:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {formatThaiDate(doc.signDate)}
                  </span>
                </div>
              )}
              {doc.assignedTo && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    ມອບໃຫ້ ພ/ນ ວິຊາສະເພາະ:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {doc.assignedTo}
                  </span>
                </div>
              )}
              {doc.staffContent && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    ພ/ນ - ເນື້ອໃນ:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {doc.staffContent}
                  </span>
                </div>
              )}
              {doc.receiverName && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    ຊື່ເຊັນຮັບ:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {doc.receiverName}
                  </span>
                </div>
              )}
              {doc.copyType && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    ຮູບແບບເອກະສານ:
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                      doc.copyType === 'ສຳເນົາ'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                        : 'bg-green-100 text-green-800 dark:bg-green-950/50 dark:text-green-300 border border-green-300 dark:border-green-800'
                    }`}
                  >
                    {doc.copyType}
                  </span>
                </div>
              )}
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  {isIncoming ? 'ວັນທີຮັບເອກະສານ:' : 'ວັນທີລົງທະບຽນ:'}
                </span>
                <span className="text-slate-700 dark:text-slate-300">
                  {formatThaiDate(doc.date)}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  {isIncoming ? 'ຈາກ (ຜູ້ສົ່ງ):' : 'ເຖິງ (ຜູ້ຮັບ):'}
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {doc.org}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  ປະເພດເອກະສານ:
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {doc.category || '-'}
                </span>
              </div>
              {doc.dueDate && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    ກຳນົດຕອບກັບ / ປິດເລື້ອງ:
                  </span>
                  <span
                    className={`font-semibold ${isOverdue
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-slate-700 dark:text-slate-300'
                      }`}
                  >
                    {formatThaiDate(doc.dueDate)}
                    {dleft !== null && (
                      <span className="text-xs font-normal ml-1.5 opacity-80">
                        ({dleft < 0 ? `ເກີນ ${-dleft} ມື້` : `ເຫຼືອ ${dleft} ມື້`})
                      </span>
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Status & Quick Status Switcher (no-print) */}
          <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <span className="text-xs text-slate-400 block mb-1">ສະຖານະປັດຈຸບັນ</span>
                <Badge status={doc.status} size="sm" dot />
              </div>

              {onStatusChange && (
                <div className="no-print">
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1">
                    ປ່ຽນສະຖານະຢ່າງວ່ອງໄວ:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {statuses.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onStatusChange(doc, st)}
                        className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all cursor-pointer ${doc.status === st
                          ? 'bg-green-700 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          {doc.notes && (
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                ຫມາຍເຫດ
              </span>
              <div className="mt-1 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                {doc.notes}
              </div>
            </div>
          )}

          {/* Attachment Preview */}
          <AttachmentPreview doc={doc} />

          {canDelete && (
            <div className="no-print">
              <DocHistory documentId={doc.id} />
            </div>
          )}

          {/* Officer Certification Box (visible in print slip) */}
          {/* <div className="pt-6 border-t border-dashed border-slate-300 dark:border-slate-700 grid grid-cols-2 gap-6 text-center text-xs text-slate-500">
            <div>
              <p className="mb-8">ລົງຊື່....................................................... ຜູ້ຮັບ/ຜູ້ລົງທະບຽນ</p>
              <p>(..........................................................)</p>
              <p className="text-[11px] mt-1">ຕຳແໜ່ງ ........................................................</p>
            </div>
            <div>
              <p className="mb-8">ລົງຊື່....................................................... ຜູ້ຮັບມອບໝາຍ/ຜູ້ກວດສອບ</p>
              <p>(..........................................................)</p>
              <p className="text-[11px] mt-1">ວັນທີ ......./......./...........</p>
            </div>
          </div> */}
        </div>

        {/* Modal Footer Controls (hidden in print) */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 no-print">
          {canDelete ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                  ຢືນຢັນການລົບເອກະສານນີ້?
                </span>
                <Btn
                  variant="danger"
                  size="xs"
                  onClick={() => onDelete(doc.id)}
                >
                  ຢືນຢັນລົບ
                </Btn>
                <Btn
                  variant="ghost"
                  size="xs"
                  onClick={() => setConfirmDelete(false)}
                >
                  ຍົກເລີກ
                </Btn>
              </div>
            ) : (
              <Btn
                variant="danger"
                size="sm"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={14} /> ລົບເອກະສານ
              </Btn>
            )
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <Btn variant="secondary" size="sm" onClick={onClose}>
              ປິດ
            </Btn>
            <Btn
              variant="primary"
              size="sm"
              onClick={() => onEdit(doc)}
            >
              <Pencil size={14} /> ແກ້ໄຂຂໍ້ມູນ
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
