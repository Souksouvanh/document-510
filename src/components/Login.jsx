import React, { useState, useEffect } from 'react';
import { LogIn, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { SealMark } from './ui.jsx';
import { login } from '../api.js';

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function Login({ onLoggedIn, orgName }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(0);

    // 1. Counts down once per second while locked
    useEffect(() => {
        if (secondsLeft <= 0) return;
        const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
        return () => clearTimeout(t);
    }, [secondsLeft]);

    async function handleSubmit(e) {
        e.preventDefault();
        if (secondsLeft > 0) return;
        setError('');
        setBusy(true);
        try {
            const user = await login(username.trim(), password);
            onLoggedIn(user);
        } catch (err) {
            if (err instanceof TypeError) {
                setError('ເຊື່ອມຕໍ່ເຊີບເວີບໍ່ໄດ້');
            } else if (err.status === 429) {
                setSecondsLeft(Number(err.retryAfter) || 60);
                const mins = err.retryAfter ? Math.ceil(Number(err.retryAfter) / 60) : null;
                setError(
                    mins
                        ? `ພະຍາຍາມເຂົ້າສູ່ລະບົບຫຼາຍເກີນໄປ ກະລຸນາລອງໃໝ່ອີກ ${mins} ນາທີ`
                        : 'ພະຍາຍາມເຂົ້າສູ່ລະບົບຫຼາຍເກີນໄປ ກະລຸນາລອງໃໝ່ພາຍຫຼັງ'
                );
            } else if (err.status === 409) {
                setError('ບັນຊີນີ້ກຳລັງເຂົ້າໃຊ້ງານຢູ່ ກະລຸນາອອກຈາກລະບົບກ່ອນ');
            } else if (err.status === 401) {
                setError('ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ');
            } else {
                setError(err.message || 'ເກີດຂໍ້ຜິດພາດ ກະລຸນາລອງໃໝ່');
            }
        }
        setBusy(false);
    }

    const inputCls =
        'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-500';

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-7 space-y-5"
            >
                <div className="flex flex-col items-center text-center gap-2">
                    <SealMark size={52} color="#2E7D14" />
                    <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        ລະບົບຈັດການເອກະສານ
                    </h1>
                    {orgName && <p className="text-xs text-slate-500 dark:text-slate-400">{orgName}</p>}
                </div>

                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        ຊື່ຜູ້ໃຊ້
                    </label>
                    <input
                        className={inputCls}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoComplete="username"
                        autoFocus
                        required
                    />
                </div>

                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        ລະຫັດຜ່ານ
                    </label>
                    <div className="relative">
                        <input
                            type={showPassword ? 'text' : 'password'}
                            className={`${inputCls} pr-10`}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="flex items-center gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 rounded-lg px-3 py-2">
                        <AlertTriangle size={14} /> {error}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={busy || secondsLeft > 0}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
                >
                    <LogIn size={16} />{' '}
                    {busy
                        ? 'ກຳລັງເຂົ້າສູ່ລະບົບ...'
                        : secondsLeft > 0
                            ? `ລໍຖ້າ ${fmt(secondsLeft)}`
                            : 'ເຂົ້າສູ່ລະບົບ'}
                </button>
            </form>
        </div>
    );
}
