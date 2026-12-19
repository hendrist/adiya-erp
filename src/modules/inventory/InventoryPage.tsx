import React, { useState } from 'react';
import { Check, Calculator, ClipboardCheck } from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { formatDateID, formatIDR, pcsToDozenLabel } from '@/lib/formatters';
import { Badge, Card } from '@/components/ui/Common';

export const InventoryPage: React.FC = () => {
  const {
    state,
    currentUser,
    isPeriodClosed,
    createProductionBatch,
    createStockOpnameDraft,
    approveStockOpname,
  } = useErp();

  const [tab, setTab] = useState<'card' | 'batch' | 'opname'>('card');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const allVariants = state.products.flatMap((p) =>
    p.variants.map((v) => ({ product: p, variant: v }))
  );

  // Batch Calculator state
  const [batchDate, setBatchDate] = useState('2026-12-19');
  const [variantId, setVariantId] = useState(allVariants[0]?.variant.variantId ?? '');
  const [qtyPcs, setQtyPcs] = useState(60); // 5 lusin
  const [fabricCost, setFabricCost] = useState(2400000);
  const [inkSublimCost, setInkSublimCost] = useState(1200000);
  const [cuttingCost, setCuttingCost] = useState(480000);
  const [sewingCost, setSewingCost] = useState(600000);
  const [packagingCost, setPackagingCost] = useState(240000);
  const [rejectSampleCost, setRejectSampleCost] = useState(120000);

  const totalNormalCogs = fabricCost + inkSublimCost + cuttingCost + sewingCost + packagingCost;
  const estCogsPcs = qtyPcs > 0 ? Math.round(totalNormalCogs / qtyPcs) : 0;
  const estCogsDozen = estCogsPcs * 12;

  // Opname state
  const [opnameDate, setOpnameDate] = useState('2026-12-31');
  const [actualMap, setActualMap] = useState<Record<string, number>>(() => {
    const m: Record<string, number> = {};
    for (const { variant } of allVariants) {
      m[variant.variantId] = variant.currentStockPcs;
    }
    return m;
  });

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      createProductionBatch({
        batchDate,
        variantId,
        qtyPcs: Number(qtyPcs),
        fabricCost: Number(fabricCost),
        inkSublimCost: Number(inkSublimCost),
        cuttingCost: Number(cuttingCost),
        sewingCost: Number(sewingCost),
        packagingCost: Number(packagingCost),
        rejectSampleCost: Number(rejectSampleCost),
      });
      setMessage('Batch produksi & HPP berhasil disimpan, stok bertambah & jurnal otomatis terbentuk.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleOpnameDraft = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      createStockOpnameDraft(opnameDate, actualMap);
      setMessage('Draft Stok Opname tersimpan. Menunggu persetujuan Owner untuk jurnal penyesuaian.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleApproveOpname = (id: string) => {
    setError('');
    setMessage('');
    try {
      approveStockOpname(id);
      setMessage('Stok Opname disetujui! Stok fisik diperbarui & jurnal penyesuaian telah diposting.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Kartu Stok, Kalkulator HPP Batch & Stok Opname</h2>
        <p className="text-sm text-slate-500">
          Pantau mutasi stok per SKU, hitung HPP rata-rata per batch/lusin, dan kelola stok opname bulanan.
        </p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{message}</div>}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('card')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'card' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Kartu Stok & Mutasi
        </button>
        <button
          onClick={() => setTab('batch')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'batch' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Kalkulator HPP Batch / Lusin
        </button>
        <button
          onClick={() => setTab('opname')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'opname' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Stok Opname Bulanan
        </button>
      </div>

      {tab === 'card' && (
        <div className="space-y-6">
          <Card title="Posisi Stok Saat Ini per SKU">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3">Produk & Varian</th>
                    <th className="py-2 pr-3 text-right">Stok (Pcs & Lusin)</th>
                    <th className="py-2 pr-3 text-right">HPP Rata-rata / Pcs</th>
                    <th className="py-2 text-right">Nilai Persediaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allVariants.map(({ product, variant }) => (
                    <tr key={variant.variantId}>
                      <td className="py-2.5 pr-3 font-mono text-xs">{variant.sku}</td>
                      <td className="py-2.5 pr-3">
                        <span className="font-medium text-slate-800">{product.name}</span>{' '}
                        <span className="text-xs text-slate-500">({variant.colorMotif})</span>
                      </td>
                      <td className="py-2.5 pr-3 text-right">
                        <Badge variant={variant.currentStockPcs <= product.minStockPcs ? 'warning' : 'success'}>
                          {pcsToDozenLabel(variant.currentStockPcs)}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-3 text-right">{formatIDR(variant.avgCostPerPcs)}</td>
                      <td className="py-2.5 text-right font-semibold">
                        {formatIDR(variant.currentStockPcs * variant.avgCostPerPcs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Riwayat Mutasi Kartu Stok">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">Tanggal</th>
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3">Tipe</th>
                    <th className="py-2 pr-3">Catatan</th>
                    <th className="py-2 text-right">Qty (Pcs)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.stockMovements.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2 pr-3 text-xs">{formatDateID(m.movementDate)}</td>
                      <td className="py-2 pr-3 font-mono text-xs">{m.sku}</td>
                      <td className="py-2 pr-3">
                        <Badge variant={m.qtyPcs >= 0 ? 'success' : 'warning'}>{m.movementType}</Badge>
                      </td>
                      <td className="py-2 pr-3 text-xs text-slate-600">{m.notes}</td>
                      <td className={`py-2 text-right font-semibold ${m.qtyPcs >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {m.qtyPcs > 0 ? `+${m.qtyPcs}` : m.qtyPcs} pcs
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'batch' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Kalkulator HPP per Batch / Lusin">
            <form onSubmit={handleBatchSubmit} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Batch</label>
                  <input type="date" value={batchDate} onChange={(e) => setBatchDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Hasil Jadi (Pcs)</label>
                  <input type="number" min={1} value={qtyPcs} onChange={(e) => setQtyPcs(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Target SKU Varian</label>
                <select value={variantId} onChange={(e) => setVariantId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                  {allVariants.map(({ product, variant }) => (
                    <option key={variant.variantId} value={variant.variantId}>
                      {variant.sku} — {product.name} ({variant.colorMotif})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kain (Rp)</label>
                  <input type="number" min={0} value={fabricCost} onChange={(e) => setFabricCost(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tinta / Sublim</label>
                  <input type="number" min={0} value={inkSublimCost} onChange={(e) => setInkSublimCost(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Cutting</label>
                  <input type="number" min={0} value={cuttingCost} onChange={(e) => setCuttingCost(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Jahit</label>
                  <input type="number" min={0} value={sewingCost} onChange={(e) => setSewingCost(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kemasan</label>
                  <input type="number" min={0} value={packagingCost} onChange={(e) => setPackagingCost(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-amber-700 mb-1">Reject/Sampel</label>
                  <input type="number" min={0} value={rejectSampleCost} onChange={(e) => setRejectSampleCost(Number(e.target.value))} className="w-full rounded-lg border border-amber-300 px-3 py-1.5" />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>Total HPP Normal:</span>
                  <strong>{formatIDR(totalNormalCogs)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Estimasi HPP / Pcs:</span>
                  <strong>{formatIDR(estCogsPcs)}</strong>
                </div>
                <div className="flex justify-between text-teal-800">
                  <span>Estimasi HPP / Lusin:</span>
                  <strong>{formatIDR(estCogsDozen)}</strong>
                </div>
              </div>

              <button
                type="submit"
                disabled={isPeriodClosed}
                className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white py-2.5 rounded-lg font-medium"
              >
                <Calculator className="w-4 h-4" /> Posting Batch ke Stok
              </button>
            </form>
          </Card>

          <Card title="Riwayat Batch Produksi" className="lg:col-span-2">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">Batch</th>
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3 text-right">Qty</th>
                    <th className="py-2 pr-3 text-right">HPP / Pcs</th>
                    <th className="py-2 pr-3 text-right">HPP / Lusin</th>
                    <th className="py-2 text-right">Reject/Sampel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.productionBatches.map((b) => (
                    <tr key={b.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs">{b.batchCode}</td>
                      <td className="py-2.5 pr-3 text-xs">{b.productName}</td>
                      <td className="py-2.5 pr-3 text-right text-xs">{b.qtyDozens} lsn ({b.qtyPcs})</td>
                      <td className="py-2.5 pr-3 text-right">{formatIDR(b.cogsPerPcs)}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-teal-700">{formatIDR(b.cogsPerDozen)}</td>
                      <td className="py-2.5 text-right text-xs text-amber-700">{formatIDR(b.rejectSampleCost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'opname' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Input Stok Opname Fisik (Staf / Owner)">
            <form onSubmit={handleOpnameDraft} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Opname</label>
                <input type="date" value={opnameDate} onChange={(e) => setOpnameDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-2">SKU</th>
                    <th className="py-2 pr-2 text-right">Sistem (Pcs)</th>
                    <th className="py-2 text-right">Aktual Fisik (Pcs)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allVariants.map(({ variant }) => (
                    <tr key={variant.variantId}>
                      <td className="py-2 pr-2 font-mono text-xs">{variant.sku}</td>
                      <td className="py-2 pr-2 text-right">{variant.currentStockPcs}</td>
                      <td className="py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          value={actualMap[variant.variantId] ?? variant.currentStockPcs}
                          onChange={(e) =>
                            setActualMap((prev) => ({ ...prev, [variant.variantId]: Number(e.target.value) }))
                          }
                          className="w-24 text-right rounded border border-slate-300 px-2 py-1"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button
                type="submit"
                disabled={isPeriodClosed}
                className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white py-2.5 rounded-lg font-medium"
              >
                <ClipboardCheck className="w-4 h-4" /> Simpan Draft Stok Opname
              </button>
            </form>
          </Card>

          <Card title="Daftar & Persetujuan Stok Opname" subtitle="Persetujuan & Jurnal Penyesuaian khusus Owner">
            {state.stockOpnames.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada catatan stok opname pada periode ini.</p>
            ) : (
              <div className="space-y-3">
                {state.stockOpnames.map((op) => (
                  <div key={op.id} className="p-3 rounded-lg border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono text-xs font-semibold">{op.opnameNo}</span>
                        <span className="text-xs text-slate-500 ml-2">{formatDateID(op.opnameDate)}</span>
                      </div>
                      <Badge variant={op.status === 'approved' ? 'success' : 'warning'}>
                        {op.status === 'approved' ? 'Disetujui' : 'Draft'}
                      </Badge>
                    </div>
                    <div className="text-xs text-slate-700">
                      Total Selisih Nilai: <strong>{formatIDR(op.totalDiffValue)}</strong>
                    </div>
                    {op.status === 'draft' && currentUser.role === 'owner' && (
                      <button
                        onClick={() => handleApproveOpname(op.id)}
                        disabled={isPeriodClosed}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium"
                      >
                        <Check className="w-3.5 h-3.5" /> Setujui & Posting Jurnal Penyesuaian
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
