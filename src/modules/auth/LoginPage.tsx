import React, { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck } from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { Badge } from '@/components/ui/Common';

export const LoginPage: React.FC = () => {
  const { login, isFirebaseMode } = useErp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      const msg = (err as Error).message;
      if (msg.includes('auth/api-key-not-valid')) {
        setError(
          'API Key Firebase tidak valid. Periksa VITE_FIREBASE_API_KEY di GitHub Secrets (harus berawalan AIza... dari Firebase Console).'
        );
      } else if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
        setError('Email atau kata sandi tidak sesuai.');
      } else if (msg.includes('auth/user-not-found')) {
        setError('Akun tidak ditemukan.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-teal-700 to-teal-600 px-6 py-7 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-bold text-xl">
                A
              </div>
              <div>
                <h1 className="text-lg font-bold leading-tight">Adiya Store ERP</h1>
                <p className="text-xs text-teal-100">Sistem Akuntansi & Operasional UMKM</p>
              </div>
            </div>
            <Badge variant="info">{isFirebaseMode ? 'Firebase Live' : 'Local Auth'}</Badge>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Masuk ke Sistem</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Gunakan akun Super User, Owner, atau Staf Operasional Anda.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@adiya.id"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Kata Sandi</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-400 text-white py-2.5 rounded-lg text-sm font-semibold transition-colors"
          >
            {loading ? (
              <span>Memproses...</span>
            ) : (
              <>
                <LogIn className="w-4 h-4" /> Masuk
              </>
            )}
          </button>

          {!isFirebaseMode && (
            <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>Akun Default Super User (Mode Lokal)</span>
              </div>
              <p>
                Email: <code className="font-mono bg-white px-1.5 py-0.5 rounded border">owner@adiya.id</code>
              </p>
              <p>
                Sandi: <code className="font-mono bg-white px-1.5 py-0.5 rounded border">AdiyaOwner2026!</code>
              </p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1 pt-0.5">
                <Lock className="w-3 h-3" /> Buat akun Staf & Owner lainnya di menu Manajemen User setelah masuk.
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
