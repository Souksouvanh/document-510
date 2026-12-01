import React, { useState, useEffect, useCallback } from 'react';
import { Plus, KeyRound, Trash2, X } from 'lucide-react';
import { Btn } from './ui.jsx';
import { getUsers, createUser, updateUser, deleteUser } from '../api.js';

const ROLE_LABEL = { admin: 'ຜູ້ດູແລລະບົບ', staff: 'ພະນັກງານ' };

const inputCls =
    'w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 ' +
    'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 ' +
    'focus:outline-none focus:ring-2 focus:ring-green-500/40';

const labelCls = 'block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1';

function Modal({ title, onClose, busy = false, children }) {
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape' && !busy) onClose?.();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose, busy]);

    return (
        <div
            onClick={(e) => {
                if (e.target === e.currentTarget && !busy) onClose?.();
            }}
            className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
        >
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h2>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onClose}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
                    >
                        <X size={16} />
                    </button>
                </div>
                <div className="p-5 space-y-4">{children}</div>
            </div>
        </div>
    );
}

function AddUserModal({ onClose, onCreated, onToast }) {
    const [form, setForm] = useState({ username: '', name: '', password: '', role: 'staff' });
    const [saving, setSaving] = useState(false);
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    async function submit() {
        if (!form.username.trim()) return onToast?.('ກະລຸນາໃສ່ຊື່ຜູ້ໃຊ້', 'error');
        if (form.password.length < 8) return onToast?.('ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 8 ຕົວ', 'error');
        setSaving(true);
        try {
            const user = await createUser(form);
            onCreated?.(user);
            onToast?.('ເພີ່ມຜູ້ໃຊ້ສຳເລັດ', 'success');
            onClose?.();
        } catch (e) {
            onToast?.(e.message, 'error');
        } finally {
            setSaving(false);
        }
    }

    return (
        <Modal title="ເພີ່ມຜູ້ໃຊ້" onClose={onClose} busy={saving}>
            <div>
                <label className={labelCls}>ຊື່ຜູ້ໃຊ້ (ສຳລັບເຂົ້າສູ່ລະບົບ)</label>
                <input className={inputCls} value={form.username} onChange={set('username')} autoFocus />
            </div>
            <div>
                <label className={labelCls}>ຊື່ທີ່ສະແດງ</label>
                <input className={inputCls} value={form.name} onChange={set('name')} />
            </div>
            <div>
                <label className={labelCls}>ລະຫັດຜ່ານ (ຢ່າງໜ້ອຍ 8 ຕົວ)</label>
                <input type="password" className={inputCls} value={form.password} onChange={set('password')} />
            </div>
            <div>
                <label className={labelCls}>ສິດການໃຊ້ງານ</label>
                <select className={inputCls} value={form.role} onChange={set('role')}>
                    <option value="staff">{ROLE_LABEL.staff}</option>
                    <option value="admin">{ROLE_LABEL.admin}</option>
                </select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
                <Btn variant="secondary" size="sm" onClick={onClose} disabled={saving}>ຍົກເລີກ</Btn>
                <Btn variant="primary" size="sm" onClick={saving ? undefined : submit} disabled={saving}>
                    {saving ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກ'}
                </Btn>
            </div>
        </Modal>
    );
}

function ResetPasswordModal({ user, onClose, onToast }) {
    const [password, setPassword] = useState('');
    const [saving, setSaving] = useState(false);

    async function submit() {
        if (password.length < 8) return onToast?.('ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 8 ຕົວ', 'error');
        setSaving(true);
        try {
            await updateUser(user.id, { password });
            onToast?.(`ຕັ້ງລະຫັດຜ່ານໃໝ່ຂອງ ${user.username} ສຳເລັດ`, 'success');
            onClose?.();
        } catch (e) {
            onToast?.(e.message, 'error');
        } finally {
            setSaving(false);
        }
    }

    return (
        <Modal title={`ຕັ້ງລະຫັດຜ່ານໃໝ່: ${user.username}`} onClose={onClose} busy={saving}>
            <div>
                <label className={labelCls}>ລະຫັດຜ່ານໃໝ່ (ຢ່າງໜ້ອຍ 8 ຕົວ)</label>
                <input
                    type="password"
                    className={inputCls}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoFocus
                />
            </div>
            <div className="flex justify-end gap-2 pt-1">
                <Btn variant="secondary" size="sm" onClick={onClose} disabled={saving}>ຍົກເລີກ</Btn>
                <Btn variant="primary" size="sm" onClick={saving ? undefined : submit} disabled={saving}>
                    {saving ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກ'}
                </Btn>
            </div>
        </Modal>
    );
}

export default function UsersPage({ currentUser, onToast }) {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [addOpen, setAddOpen] = useState(false);
    const [resetUser, setResetUser] = useState(null);
    const [confirmId, setConfirmId] = useState(null);

    const load = useCallback(async () => {
        try {
            setUsers(await getUsers());
        } catch (e) {
            onToast(e.message, 'error');
        }
        setLoading(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    async function handleRoleChange(u, role) {
        try {
            const updated = await updateUser(u.id, { role });
            setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
            onToast?.('ປ່ຽນສິດການໃຊ້ງານສຳເລັດ', 'success');
        } catch (e) {
            onToast?.(e.message, 'error');
        }
    }

    async function handleDelete(u) {
        try {
            await deleteUser(u.id);
            setUsers((prev) => prev.filter((x) => x.id !== u.id));
            setConfirmId(null);
            onToast?.(`ລົບຜູ້ໃຊ້ ${u.username} ສຳເລັດ`, 'success');
        } catch (e) {
            onToast?.(e.message, 'error');
        }
    }

    return (
        <div className="space-y-4 max-w-4xl">
            <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    ຜູ້ໃຊ້ທັງໝົດ {users.length} ຄົນ
                </p>
                <Btn variant="primary" size="sm" onClick={() => setAddOpen(true)}>
                    <Plus size={14} /> ເພີ່ມຜູ້ໃຊ້
                </Btn>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
                {loading ? (
                    <p className="p-6 text-sm text-slate-400">ກຳລັງໂຫຼດ...</p>
                ) : (
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                                <th className="px-4 py-3 font-medium">ຊື່</th>
                                <th className="px-4 py-3 font-medium">ຊື່ຜູ້ໃຊ້</th>
                                <th className="px-4 py-3 font-medium">ສິດ</th>
                                <th className="px-4 py-3 font-medium text-right">ຈັດການ</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u) => {
                                const isMe = u.id === currentUser?.id;
                                return (
                                    <tr
                                        key={u.id}
                                        className="border-b last:border-0 border-slate-100 dark:border-slate-800"
                                    >
                                        <td className="px-4 py-3 text-slate-900 dark:text-slate-100">
                                            {u.name}
                                            {isMe && (
                                                <span className="ml-2 text-[11px] text-green-600 dark:text-green-400">
                                                    (ທ່ານ)
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{u.username}</td>
                                        <td className="px-4 py-3">
                                            <select
                                                value={u.role}
                                                disabled={isMe}
                                                title={isMe ? 'ບໍ່ສາມາດປ່ຽນສິດຂອງຕົນເອງ' : ''}
                                                onChange={(e) => handleRoleChange(u, e.target.value)}
                                                className="px-2 py-1 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 disabled:opacity-50"
                                            >
                                                <option value="staff">{ROLE_LABEL.staff}</option>
                                                <option value="admin">{ROLE_LABEL.admin}</option>
                                            </select>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-end gap-2">
                                                {confirmId === u.id ? (
                                                    <>
                                                        <span className="text-xs text-red-600 dark:text-red-400">
                                                            ຢືນຢັນລົບ?
                                                        </span>
                                                        <Btn variant="danger" size="xs" onClick={() => handleDelete(u)}>
                                                            ຢືນຢັນລົບ
                                                        </Btn>
                                                        <Btn variant="ghost" size="xs" onClick={() => setConfirmId(null)}>
                                                            ຍົກເລີກ
                                                        </Btn>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Btn variant="secondary" size="xs" onClick={() => setResetUser(u)}>
                                                            <KeyRound size={13} /> ຕັ້ງລະຫັດຜ່ານໃໝ່
                                                        </Btn>
                                                        {u.role !== 'admin' && (
                                                            <Btn variant="danger" size="xs" onClick={() => setConfirmId(u.id)}>
                                                                <Trash2 size={13} /> ລົບ
                                                            </Btn>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {addOpen && (
                <AddUserModal
                    onClose={() => setAddOpen(false)}
                    onCreated={(u) => setUsers((prev) => [...prev, u])}
                    onToast={onToast}
                />
            )}
            {resetUser && (
                <ResetPasswordModal
                    user={resetUser}
                    onClose={() => setResetUser(null)}
                    onToast={onToast}
                />
            )}
        </div>
    );
}
