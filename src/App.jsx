import React, { useState, useEffect, useCallback } from 'react';
import AuditPage from './components/AuditPage.jsx';
import {
  Inbox,
  Send,
  BarChart3,
  Settings as SettingsIcon,
  Bell,
  Menu,
  X,
  LayoutDashboard,
  Plus,
  Sun,
  Moon,
  AlertTriangle,
  CheckCircle2,
  LogOut,
  ClipboardList,
} from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  toBE,
  daysUntil,
  todayISO,
  getSampleSeedDocuments,
} from './documentData.js';
import {
  getDocuments,
  getDocument,
  createDocument,
  updateDocument,
  deleteDocument,
  nextCounter,
  setCounter,
  getSettings,
  saveSettings,
  getToken,
  getStoredUser,
  logout,
} from './api.js';
import { SealMark } from './components/ui.jsx';
import DocFormModal from './components/DocFormModal.jsx';
import DocViewModal from './components/DocViewModal.jsx';
import DocList from './components/DocList.jsx';
import Dashboard from './components/Dashboard.jsx';
import Reports from './components/Reports.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import Login from './components/Login.jsx';
import { Users } from 'lucide-react';   // หรือเพิ่ม Users เข้าในรายการ import เดิมจาก 'lucide-react'
import UsersPage from './components/UsersPage.jsx';

function MainApp({ user, onLogout }) {
  const isAdmin = user?.role === 'admin';
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [view, setView] = useState('dashboard');
  const [formModal, setFormModal] = useState(null);
  const [viewDoc, setViewDoc] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('app_theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Sync dark mode class on <html>
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('app_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('app_theme', 'light');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode((prev) => !prev);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Save or overwrite one document in the database
  async function upsertDoc(doc) {
    try {
      return await createDocument(doc);
    } catch {
      return await updateDocument(doc.id, doc);
    }
  }

  // Put the sample documents in the database
  async function seedSampleData() {
    const samples = getSampleSeedDocuments();
    for (const doc of samples) {
      await upsertDoc(doc);
    }
    const be = toBE(new Date().getFullYear());
    await setCounter('in', be, 5);
    await setCounter('out', be, 3);
    return getDocuments();
  }

  // Load settings & documents
  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Load settings
      const saved = await getSettings();
      if (saved) setSettings((prev) => ({ ...prev, ...saved }));

      // 2. Load documents
      const docs = await getDocuments();

      docs.sort(
        (a, b) =>
          (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0)
      );
      setDocuments(docs);
    } catch (e) {
      console.error(e);
      showToast('ເຊື່ອມຕໍ່ເຊີບເວີບໍ່ໄດ້ ກະລຸນາກວດສອບວ່າ API ກຳລັງເຮັດວຽກ', 'error');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user) return;
    loadAll();
  }, [user]);

  // Generate official running document number
  async function generateDocNumber(type, dateISO, currentSettings) {
    const year = new Date(dateISO || todayISO()).getFullYear();
    const be = toBE(year);
    const n = await nextCounter(type, be);
    const prefix = type === 'in' ? currentSettings.prefixIn : currentSettings.prefixOut;
    return `${String(n).padStart(currentSettings.digits, '0')}/${prefix}`;
  }

  // Save document (Create / Edit)
  async function handleSaveDoc(form) {
    const isNew = !form.id;
    const toSave = { ...form };

    let saved;
    try {
      if (isNew) {
        toSave.id = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        if (toSave.type === 'in') {
          if (!toSave.incomingNo && !toSave.docNumber) {
            toSave.docNumber = await generateDocNumber(toSave.type, toSave.date, settings);
            toSave.incomingNo = toSave.docNumber;
          } else {
            toSave.docNumber = toSave.incomingNo || toSave.docNumber;
            toSave.incomingNo = toSave.docNumber;
          }
        } else {
          if (!toSave.docNumber && !toSave.docCode) {
            toSave.docNumber = await generateDocNumber(toSave.type, toSave.date, settings);
          } else if (toSave.docCode && !toSave.docNumber) {
            toSave.docNumber = toSave.docCode;
          }
        }
        saved = await createDocument(toSave);
      } else {
        if (toSave.type === 'in' && toSave.incomingNo) {
          toSave.docNumber = toSave.incomingNo;
        } else if (toSave.type === 'out' && toSave.docCode) {
          toSave.docNumber = toSave.docCode;
        }
        saved = await updateDocument(toSave.id, toSave);
      }
    } catch (e) {
      console.error(e);
      showToast('ບໍ່ສາມາດບັນທຶກຂໍ້ມູນໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ', 'error');
      return;
    }

    setDocuments((prev) => {
      const exists = prev.some((d) => d.id === saved.id);
      const next = exists
        ? prev.map((d) => (d.id === saved.id ? saved : d))
        : [saved, ...prev];
      next.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      return next;
    });
    showToast(
      isNew
        ? `ບັນທຶກລົງທະບຽນເລກທີ ${saved.docNumber} ສຳເລັດ`
        : `ບັນທຶກການແກ້ໄຂ ${saved.docNumber} ສຳເລັດ`,
      'success'
    );
    setFormModal(null);
    setViewDoc((v) => (v && v.id === saved.id ? saved : v));
  }

  // Quick inline status change
  async function handleStatusChange(doc, newStatus) {
    try {
      const updated = await updateDocument(doc.id, { ...doc, status: newStatus });
      setDocuments((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
      setViewDoc(updated);
      showToast(`ປ່ຽນສະຖານະເປັນ "${newStatus}" ສຳເລັດ`, 'success');
    } catch (e) {
      console.error(e);
      showToast('ປ່ຽນສະຖານະບໍ່ສຳເລັດ', 'error');
    }
  }

  // Delete document
  async function handleDelete(id) {
    if (!isAdmin) {
      showToast('ບໍ່ມີສິດລົບເອກະສານ (ສະເພາະຜູ້ດູແລລະບົບ)', 'error');
      return;
    }
    try {
      await deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      setViewDoc(null);
      showToast('ລົບເອກະສານອອກຈາກລະບົບ ສຳເລັດ', 'success');
    } catch (e) {
      console.error(e);
      showToast('ລົບເອກະສານບໍ່ສຳເລັດ', 'error');
    }
  }

  // Open a document and load its attachment on demand
  async function openDoc(d) {
    setViewDoc(d); // show it right away
    if (d.fileName && !d.fileData) {
      try {
        const full = await getDocument(d.id);
        setViewDoc((v) => (v && v.id === d.id ? full : v));
      } catch (e) {
        console.error(e);
      }
    }
  }

  // Save system settings
  async function handleSaveSettings(newSettings) {
    setSettings(newSettings);
    try {
      await saveSettings(newSettings);
      showToast('ບັນທຶກການຕັ້ງຄ່າລະບົບ ສຳເລັດ', 'success');
    } catch (e) {
      console.error(e);
      showToast('ບັນທຶກການຕັ້ງຄ່າບໍ່ສຳເລັດ', 'error');
    }
  }

  // Seed sample demo data
  async function handleSeedSample() {
    setLoading(true);
    try {
      const samples = await seedSampleData();
      setDocuments(samples);
      showToast('ໂຫຼດຂໍ້ມູນຕົວຢ່າງສຳເລັດ', 'success');
    } catch (e) {
      console.error(e);
      showToast('ໂຫຼດຂໍ້ມູນຕົວຢ່າງບໍ່ສຳເລັດ', 'error');
    }
    setLoading(false);
  }

  // Export JSON backup
  function handleExportBackup() {
    const backupData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      settings,
      documents,
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_documents_${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('ດາວໂຫຼດໄຟລ໌ສຳຮອງສຳເລັດ', 'success');
  }

  // Import JSON backup
  async function handleImportBackup(data) {
    if (!data || !Array.isArray(data.documents)) {
      showToast('ຮູບແບບໄຟລ໌ສຳຮອງບໍ່ຖືກຕ້ອງ', 'error');
      return;
    }
    setLoading(true);
    try {
      if (data.settings) {
        setSettings(data.settings);
        await saveSettings(data.settings);
      }
      for (const doc of data.documents) {
        await upsertDoc(doc);
      }
      setDocuments(await getDocuments());
      showToast(`ກູ້ຄືນຂໍ້ມູນສຳເລັດ ${data.documents.length} ລາຍການ`, 'success');
    } catch (e) {
      console.error(e);
      showToast('ກູ້ຄືນຂໍ້ມູນບໍ່ສຳເລັດ', 'error');
    }
    setLoading(false);
  }

  // Import multiple documents from Excel / CSV into the database
  async function handleImportExcelDocs(newDocs, onProgress) {
    let successCount = 0;
    let failCount = 0;
    const total = newDocs.length;

    for (let i = 0; i < total; i++) {
      const doc = newDocs[i];
      try {
        const toSave = { ...doc };
        if (!toSave.id) {
          toSave.id = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        }
        if (toSave.type === 'in') {
          if (!toSave.docNumber && !toSave.incomingNo) {
            toSave.docNumber = await generateDocNumber(toSave.type, toSave.date, settings);
            toSave.incomingNo = toSave.docNumber;
          } else if (toSave.incomingNo && !toSave.docNumber) {
            toSave.docNumber = toSave.incomingNo;
          } else if (toSave.docNumber && !toSave.incomingNo) {
            toSave.incomingNo = toSave.docNumber;
          }
        } else {
          if (!toSave.docNumber && !toSave.docCode) {
            toSave.docNumber = await generateDocNumber(toSave.type, toSave.date, settings);
          } else if (toSave.docCode && !toSave.docNumber) {
            toSave.docNumber = toSave.docCode;
          }
        }
        await createDocument(toSave);
        successCount++;
      } catch (err) {
        console.error('Failed to import document:', doc, err);
        failCount++;
      }
      if (onProgress) onProgress(i + 1, total);
    }

    await loadAll();
    if (successCount > 0) {
      showToast(
        `ນຳເຂົ້າສຳເລັດ ${successCount} ລາຍການ ${failCount > 0 ? `(ຜິດພາດ ${failCount} ລາຍການ)` : ''}`,
        'success'
      );
    } else {
      showToast('ບໍ່ສາມາດນຳເຂົ້າຂໍ້ມູນໄດ້', 'error');
    }
  }

  // Wipe database
  async function handleWipe() {
    try {
      await Promise.all(documents.map((d) => deleteDocument(d.id)));
      setDocuments([]);
      showToast('ລົບເອກະສານທັງໝົດອອກຈາກລະບົບສຳເລັດ', 'success');
    } catch (e) {
      console.error(e);
      showToast('ລົບເອກະສານບໍ່ສຳເລັດ', 'error');
    }
  }

  // Overdue count for alert
  const overdueDocs = documents.filter(
    (d) =>
      d.type === 'in' &&
      d.status === 'ລໍຖ້າດຳເນີນການ' &&
      d.dueDate &&
      daysUntil(d.dueDate) !== null &&
      daysUntil(d.dueDate) <= 3
  );

  const allNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      id: 'in',
      label: 'ເອກະສານຂາເຂົ້າ',
      icon: Inbox,
      badge: overdueDocs.length > 0 ? overdueDocs.length : null,
    },
    { id: 'out', label: 'ເອກະສານຂາອອກ', icon: Send },
    { id: 'reports', label: 'ລາຍງານແລະສະຖິຕິ', icon: BarChart3 },
    { id: 'users', label: 'ຈັດການຜູ້ໃຊ້', icon: Users },
    { id: 'audit', label: 'ປະຫວັດການໃຊ້ງານ', icon: ClipboardList },
    { id: 'settings', label: 'ຕັ້ງຄ່າ', icon: SettingsIcon },

  ];
  const adminOnly = ['users', 'settings', 'audit'];
  const navItems = allNavItems.filter((item) => !adminOnly.includes(item.id) || isAdmin);

  const viewTitles = {
    dashboard: 'Dashboard',
    in: 'ເອກະສານຂາເຂົ້າ',
    out: 'ເອກະສານຂາອອກ',
    reports: 'ລາຍງານແລະສະຖິຕິ',
    audit: 'ປະຫວັດການໃຊ້ງານ',
    settings: 'ຕັ້ງຄ່າ',
    users: 'ຈັດການຜູ້ໃຊ້',

  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200">
        <SealMark size={56} className="animate-pulse mb-4" />
        <p className="text-sm font-medium tracking-wide">ກຳລັງກະກຽມຂໍ້ມູນ...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg-page)] text-[var(--text-primary)] transition-colors duration-200">
      {/* ==================================================================
          DESKTOP SIDEBAR NAVIGATION
          ================================================================== */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 border-r border-[#c8e6b8] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sticky top-0 h-screen z-30 justify-between">
        <div className="space-y-6">
          {/* Header & Logo */}
          <div className="flex items-center gap-3 px-1">
            <SealMark size={38} color={isDarkMode ? '#7BC55E' : '#2E7D14'} />
            <div className="overflow-hidden">
              <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-thai leading-snug truncate">
                ລະບົບຈັດການເອກະສານ
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[150px]">
                {settings.orgName}
              </p>
            </div>
          </div>

          {/* Quick Add Button */}
          <button
            type="button"
            onClick={() => setFormModal({ defaultType: 'in' })}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-green-600 hover:bg-green-700 active:bg-green-800 text-white font-semibold text-sm shadow-sm transition-all duration-150 cursor-pointer"
          >
            <Plus size={16} /> ບັນທຶກເອກະສານ
          </button>

          {/* Nav List */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = view === item.id;
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${isActive
                    ? 'bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 font-semibold shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      size={18}
                      className={
                        isActive
                          ? 'text-green-700 dark:text-green-500'
                          : 'text-slate-400 dark:text-slate-500'
                      }
                    />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          {/* Signed-in user + logout */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                {user?.name || user?.username}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{user?.role}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="ອອກຈາກລະບົບ"
              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </div>

          {/* Dark Mode Switcher */}
          <button
            type="button"
            onClick={toggleDarkMode}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {isDarkMode ? <Moon size={15} /> : <Sun size={15} />}
              <span>{isDarkMode ? 'ໂໝດມືດ (Dark)' : 'ໂໝດສະຫວ່າງ (Light)'}</span>
            </span>
            <span className="text-[11px] px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 rounded text-slate-600 dark:text-slate-300">
              ສະຫຼັບ
            </span>
          </button>

          {/* Version badge */}
          <div className="text-[11px] text-slate-400 px-3 flex items-center justify-between">
            <span>Doc-510 v2.0</span>
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> ພ້ອມໃຊ້ງານ
            </span>
          </div>
        </div>
      </aside>

      {/* ==================================================================
          MOBILE TOP NAVBAR
          ================================================================== */}
      <div className="md:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <SealMark size={32} color={isDarkMode ? '#3B82F6' : '#1E3A8A'} />
          <div>
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 font-thai leading-tight block">
              ລະບົບຈັດການເອກະສານ
            </span>
            <span className="text-[11px] text-slate-400 truncate max-w-[140px] block">
              {settings.orgName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            onClick={onLogout}
            title="ອອກຈາກລະບົບ"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <LogOut size={18} />
          </button>
          <button
            type="button"
            onClick={() => setMobileNav((o) => !o)}
            className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileNav ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileNav && (
        <div className="md:hidden fixed inset-x-0 top-[57px] bottom-0 z-30 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 space-y-2 animate-in shadow-xl">
            <button
              type="button"
              onClick={() => {
                setFormModal({ defaultType: 'in' });
                setMobileNav(false);
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-green-600 text-white font-semibold text-sm mb-3"
            >
              <Plus size={16} /> ບັນທຶກເອກະສານ
            </button>

            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setView(item.id);
                  setMobileNav(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium ${view === item.id
                  ? 'bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 font-semibold'
                  : 'text-slate-700 dark:text-slate-300'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={18} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-700">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================
          MAIN CONTENT AREA & TOP HEADER
          ================================================================== */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar (Desktop) */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md sticky top-0 z-20">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-thai tracking-tight">
              {viewTitles[view]}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {settings.department || settings.orgName} • ປີ {toBE(new Date().getFullYear())}
            </p>
          </div>

          <div className="flex items-center gap-3 relative">
            {/* Urgent Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="ການແຈ້ງເຕືອນວຽກຕິດຕາມ"
              >
                <Bell size={18} />
                {overdueDocs.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-900" />
                )}
              </button>

              {/* Notification Popover */}
              {notifOpen && (
                <div className="absolute right-0 top-11 w-80 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 z-50 animate-in">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 mb-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      ເອກະສານທີ່ຕ້ອງຕິດຕາມດ່ວນ ({overdueDocs.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {overdueDocs.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">
                      <CheckCircle2 size={24} className="mx-auto mb-1.5 text-emerald-500/80" />
                      ບໍ່ມີເອກະສານທີ່ເກີນຫຼືໃກ້ກຳນົດຕອບກັບ
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {overdueDocs.map((d) => {
                        const days = daysUntil(d.dueDate);
                        const isPast = days < 0;

                        return (
                          <div
                            key={d.id}
                            onClick={() => {
                              openDoc(d);
                              setNotifOpen(false);
                            }}
                            className="p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono-num font-semibold text-green-600 dark:text-green-400">
                                {d.docNumber}
                              </span>
                              <span
                                className={`text-[11px] font-semibold px-1.5 py-0.2 rounded-full ${isPast
                                  ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                  }`}
                              >
                                {isPast ? `ເກີນ ${-days} ວັນ` : `${days} ວັນ`}
                              </span>
                            </div>
                            <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate mt-1">
                              {d.subject}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Action: New Document */}
            <button
              type="button"
              onClick={() => setFormModal({ defaultType: 'in' })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <Plus size={14} /> ບັນທຶກເອກະສານ
            </button>
          </div>
        </header>

        {/* View Content Body */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {view === 'dashboard' && (
            <Dashboard
              documents={documents}
              onView={openDoc}
              onGo={setView}
              onAdd={setFormModal}
            />
          )}
          {view === 'in' && (
            <DocList
              type="in"
              documents={documents}
              onView={openDoc}
              onAdd={() => setFormModal({ defaultType: 'in' })}
              onImport={handleImportExcelDocs}
            />
          )}
          {view === 'out' && (
            <DocList
              type="out"
              documents={documents}
              onView={openDoc}
              onAdd={() => setFormModal({ defaultType: 'out' })}
              onImport={handleImportExcelDocs}
            />
          )}
          {view === 'reports' && <Reports documents={documents} />}
          {view === 'users' && isAdmin && (
            <UsersPage currentUser={user} onToast={showToast} onLogout={onLogout} />
          )}
          {view === "audit" && isAdmin && <AuditPage />}
          {view === 'settings' && isAdmin && (
            <SettingsPanel
              settings={settings}
              onSave={handleSaveSettings}
              onWipe={handleWipe}
              onSeedSample={handleSeedSample}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onImportExcel={handleImportExcelDocs}
            />
          )}
        </div>
      </main>

      {/* ==================================================================
          MODALS & TOAST NOTIFICATIONS
          ================================================================== */}
      {formModal && (
        <DocFormModal
          initial={formModal.initial}
          defaultType={formModal.defaultType || 'in'}
          onClose={() => setFormModal(null)}
          onSave={handleSaveDoc}
        />
      )}

      {viewDoc && (
        <DocViewModal
          doc={viewDoc}
          onClose={() => setViewDoc(null)}
          onEdit={(d) => {
            setViewDoc(null);
            setFormModal({ initial: d, defaultType: d.type });
          }}
          onDelete={handleDelete}
          canDelete={isAdmin}
          onStatusChange={handleStatusChange}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-medium shadow-xl border animate-in ${toast.type === 'error'
            ? 'bg-red-600 text-white border-red-700'
            : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 border-slate-800'
            }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle size={16} />
          ) : (
            <CheckCircle2 size={16} className="text-emerald-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

// ==========================================================================
// Login gate: show the login screen until the user signs in
// ==========================================================================
export default function App() {
  const [user, setUser] = useState(() => (getToken() ? getStoredUser() : null));
  const [notice, setNotice] = useState(null);

  // If the server says the token expired, go back to the login screen
  useEffect(() => {
    function handleExpired() {
      logout();
      setUser(null);
      setNotice('ເຊດຊັນໝົດອາຍຸ, ກະລຸນາເຂົ້າສູ່ລະບົບໃໝ່');
    }
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, []);

  // Log the user out automatically at the exact moment the token expires
  useEffect(() => {
    if (!user) return;
    try {
      const { exp } = JSON.parse(atob(getToken().split('.')[1]));
      const ms = Math.max(exp * 1000 - Date.now(), 0);
      const t = setTimeout(() => window.dispatchEvent(new Event('auth:expired')), ms);
      return () => clearTimeout(t);
    } catch {
      // token couldn't be read; the next request will handle it
    }
  }, [user]);

  // Hide the "session expired" message after 4 seconds 
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const handleLogout = () => {
    logout();
    setUser(null);
  };

  if (!user) {
    return (
      <>
        <Login onLoggedIn={setUser} orgName={DEFAULT_SETTINGS.orgName} />
        {notice && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-medium shadow-xl border bg-red-600 text-white border-red-700">
            <AlertTriangle size={16} />
            <span>{notice}</span>
          </div>
        )}
      </>
    );
  }
  return <MainApp user={user} onLogout={handleLogout} />;
}