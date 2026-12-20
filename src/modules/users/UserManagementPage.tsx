import React, { useState } from 'react';
import { Database, ShieldAlert, Trash2, UserPlus } from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { Badge, Card } from '@/components/ui/Common';
import type { UserRole } from '@/types/erp';

export const UserManagementPage: React.FC = () => {
  const {
    currentUser,
    isSuperUser,
    usersList,
    createUser,
    toggleUserActive,
    updateUserRole,
    clearAllData,
    loadSimulationData,
  } = useErp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('staff');
  const [loading, setLoading] = useState(false);
  const [confirmClearText, setConfirmClearText] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  if (!isSuperUser) {
    return (
      <Card title="Akses Terbatas">
        <p className="text-sm text-rose-700">
          Halaman ini hanya dapat diakses oleh <strong>Super User</strong>.
        </p>
      </Card>
    );
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await createUser({ fullName, email, password, role });
      setFullName('');
      setEmail('');
      setPassword('');
      setRole('staff');
      setMessage('Pengguna baru berhasil ditambahkan.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleClearData = () => {
    setError('');
    setMessage('');
    if (confirmClearText.trim().toUpperCase() !== 'KOSONGKAN') {
      setError('Ketik KOSONGKAN untuk mengonfirmasi pengosongan data transaksi.');
      return;
    }
    clearAllData();
    setConfirmClearText('');
    setMessage('Seluruh data transaksi, SKU, kontak, dan aset telah dikosongkan (CoA bawaan tetap tersedia).');
  };

  const handleLoadDemo = () => {
    setError('');
    setMessage('');
    loadSimulationData();
    setMessage('Data simulasi 1 bulan (±30 lusin, ±Rp50 juta) berhasil dimuat.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Super User & Manajemen Pengguna</h2>
        <p className="text-sm text-slate-500">
          Kelola akun Super User, Owner, dan Staf Operasional, serta pengaturan data awal sistem.
        </p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{message}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Daftar Pengguna Terdaftar" className="lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-3">Nama & Email</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => {
                  const isSelf = u.uid === currentUser?.uid;
                  return (
                    <tr key={u.uid}>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-800">
                          {u.fullName} {isSelf && <span className="text-xs text-teal-600">(Anda)</span>}
                        </div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <select
                          disabled={isSelf}
                          value={u.role}
                          onChange={(e) => void updateUserRole(u.uid, e.target.value as UserRole)}
                          className="rounded border border-slate-300 px-2 py-1 text-xs disabled:bg-slate-100"
                        >
                          <option value="super_user">Super User</option>
                          <option value="owner">Owner</option>
                          <option value="staff">Staf Operasional</option>
                        </select>
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge variant={u.isActive ? 'success' : 'danger'}>
                          {u.isActive ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-right">
                        {!isSelf && (
                          <button
                            onClick={() => void toggleUserActive(u.uid)}
                            className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
                          >
                            {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Tambah Pengguna Baru">
          <form onSubmit={handleCreateUser} className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nama Lengkap</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="cth: Rina (Staf Gudang)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staf@adiya.id"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Kata Sandi Awal (min. 6 karakter)</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Hak Akses (Role)</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="staff">Staf Operasional</option>
                <option value="owner">Owner</option>
                <option value="super_user">Super User</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white py-2.5 rounded-lg font-medium"
            >
              <UserPlus className="w-4 h-4" /> {loading ? 'Menyimpan...' : 'Buat Akun'}
            </button>
          </form>
        </Card>
      </div>

      {/* Reset / Fresh Start Panel */}
      <Card
        title="Pengosongan Data Awal & Reset Sistem"
        subtitle="Gunakan untuk memulai pembukuan bersih Adiya Store dari nol atau memuat ulang data simulasi"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/60 space-y-3">
            <div className="flex items-center gap-2 text-rose-800 font-semibold text-sm">
              <ShieldAlert className="w-4 h-4" />
              <span>Kosongkan Semua Data (Fresh Start)</span>
            </div>
            <p className="text-xs text-rose-700">
              Menghapus seluruh transaksi, jurnal, SKU, pelanggan, vendor, mutasi bank, dan aset tetap.
              Hanya Chart of Accounts (CoA) bawaan, Kas Tunai, dan akun pengguna yang dipertahankan.
            </p>
            <div className="flex gap-2">
              <input
                value={confirmClearText}
                onChange={(e) => setConfirmClearText(e.target.value)}
                placeholder="Ketik KOSONGKAN"
                className="flex-1 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={handleClearData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" /> Kosongkan Data
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm">
              <Database className="w-4 h-4 text-teal-600" />
              <span>Muat Data Simulasi (Opsional)</span>
            </div>
            <p className="text-xs text-slate-600">
              Mengisi contoh transaksi 1 bulan (±30 lusin terjual, omzet ±Rp50 juta) untuk kebutuhan demo atau pelatihan staf.
            </p>
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium"
            >
              <Database className="w-3.5 h-3.5" /> Muat Data Simulasi 1 Bulan
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
};
