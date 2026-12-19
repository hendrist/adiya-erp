import React, { useState } from 'react';
import { Play, Plus } from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { formatDateID, formatIDR } from '@/lib/formatters';
import { Badge, Card } from '@/components/ui/Common';
import type { AssetCategory } from '@/types/erp';

export const AssetsPage: React.FC = () => {
  const { state, currentUser, activePeriod, isPeriodClosed, addFixedAsset, runMonthlyDepreciation } = useErp();

  const [assetCode, setAssetCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AssetCategory>('mesin');
  const [acqDate, setAcqDate] = useState('2026-12-19');
  const [acqCost, setAcqCost] = useState(5000000);
  const [salvageValue, setSalvageValue] = useState(500000);
  const [usefulLifeMonths, setUsefulLifeMonths] = useState(36);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const alreadyDepreciated = state.depreciationLogs.some(
    (l) => l.periodCode === activePeriod.periodCode
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      addFixedAsset({
        assetCode: assetCode.trim().toUpperCase(),
        name: name.trim(),
        category,
        acquisitionDate: acqDate,
        acquisitionCost: Number(acqCost),
        salvageValue: Number(salvageValue),
        usefulLifeMonths: Number(usefulLifeMonths),
      });
      setAssetCode('');
      setName('');
      setMessage('Aset tetap baru ditambahkan & jurnal perolehan terbentuk.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleRunDepreciation = () => {
    setError('');
    setMessage('');
    try {
      runMonthlyDepreciation();
      setMessage(`Jurnal penyusutan garis lurus periode ${activePeriod.label} berhasil diposting!`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Aset Tetap & Penyusutan Garis Lurus</h2>
          <p className="text-sm text-slate-500">
            Kelola mesin, komputer, rak, dan peralatan dengan perhitungan penyusutan bulanan otomatis.
          </p>
        </div>
        {currentUser.role === 'owner' && (
          <button
            onClick={handleRunDepreciation}
            disabled={isPeriodClosed || alreadyDepreciated}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white text-sm font-medium"
          >
            <Play className="w-4 h-4" />
            {alreadyDepreciated
              ? `Penyusutan ${activePeriod.label} Sudah Dijalankan`
              : `Jalankan Penyusutan ${activePeriod.label}`}
          </button>
        )}
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{message}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Daftar Aset Tetap" className="lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-3">Kode & Nama Aset</th>
                  <th className="py-2 pr-3 text-right">Harga Perolehan</th>
                  <th className="py-2 pr-3 text-right">Penyusutan / Bln</th>
                  <th className="py-2 pr-3 text-right">Akum. Penyusutan</th>
                  <th className="py-2 text-right">Nilai Buku</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.fixedAssets.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-slate-800">{a.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {a.assetCode} • <Badge>{a.category}</Badge> • {formatDateID(a.acquisitionDate)}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-right">{formatIDR(a.acquisitionCost)}</td>
                    <td className="py-2.5 pr-3 text-right text-amber-700">{formatIDR(a.monthlyDepreciation)}</td>
                    <td className="py-2.5 pr-3 text-right">{formatIDR(a.accumulatedDepreciation)}</td>
                    <td className="py-2.5 text-right font-semibold text-teal-700">
                      {formatIDR(a.acquisitionCost - a.accumulatedDepreciation)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Tambah Aset Tetap" subtitle="Khusus Owner">
          {currentUser.role !== 'owner' ? (
            <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg">
              Hanya Owner yang dapat menambah aset tetap atau menjalankan penyusutan bulanan.
            </p>
          ) : (
            <form onSubmit={handleAdd} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kode Aset</label>
                  <input required value={assetCode} onChange={(e) => setAssetCode(e.target.value)} placeholder="AST-004" className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kategori</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value as AssetCategory)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5">
                    <option value="mesin">Mesin</option>
                    <option value="komputer">Komputer</option>
                    <option value="rak">Rak</option>
                    <option value="peralatan">Peralatan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nama Aset</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="cth: Mesin Obras 4 Benang" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Perolehan</label>
                <input type="date" value={acqDate} onChange={(e) => setAcqDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Harga Perolehan</label>
                  <input type="number" min={1} value={acqCost} onChange={(e) => setAcqCost(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nilai Residu</label>
                  <input type="number" min={0} value={salvageValue} onChange={(e) => setSalvageValue(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Umur Manfaat (Bulan)</label>
                <input type="number" min={1} value={usefulLifeMonths} onChange={(e) => setUsefulLifeMonths(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
              <button
                type="submit"
                disabled={isPeriodClosed}
                className="w-full flex items-center justify-center gap-1 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white py-2.5 rounded-lg font-medium"
              >
                <Plus className="w-4 h-4" /> Simpan Aset Tetap
              </button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
