import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { formatDateID, formatIDR } from '@/lib/formatters';
import { Badge, Card } from '@/components/ui/Common';

export const PurchasesPage: React.FC = () => {
  const { state, isPeriodClosed, createPurchaseOrder } = useErp();
  const vendors = state.contacts.filter((c) => c.type === 'vendor');

  const [orderDate, setOrderDate] = useState('2026-12-19');
  const [dueDate, setDueDate] = useState('2027-01-02');
  const [vendorId, setVendorId] = useState(vendors[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [qtyPcs, setQtyPcs] = useState(50);
  const [unitCost, setUnitCost] = useState(60000);
  const [isRejectOrSample, setIsRejectOrSample] = useState(false);
  const [isPaidNow, setIsPaidNow] = useState(false);
  const [paymentChannelId, setPaymentChannelId] = useState(state.paymentChannels[1]?.id ?? state.paymentChannels[0]?.id ?? '');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      createPurchaseOrder({
        orderDate,
        dueDate,
        vendorId,
        description,
        qtyPcs: Number(qtyPcs),
        unitCost: Number(unitCost),
        isRejectOrSample,
        isPaidNow,
        paymentChannelId,
      });
      setDescription('');
      setMessage(
        isRejectOrSample
          ? 'Biaya Reject/Sampel dicatat terpisah ke akun 5102 (Biaya Reject & Sampel).'
          : 'Pembelian bahan/maklon dicatat ke Persediaan (1104) & jurnal otomatis terbentuk.'
      );
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Pembelian Bahan, Maklon & Reject/Sampel</h2>
        <p className="text-sm text-slate-500">
          Catat pembelian kain, jasa cetak/maklon, serta pisahkan biaya reject & sampel produksi dari HPP normal.
        </p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{message}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Input Pembelian / Biaya Produksi">
          <form onSubmit={handleSubmit} className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                <input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Jatuh Tempo</label>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Vendor</label>
              <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Keterangan Barang / Jasa</label>
              <input
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="cth: Kain Voal 100 yard / Jasa Cetak Offset"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Qty (Pcs/Unit)</label>
                <input type="number" min={1} value={qtyPcs} onChange={(e) => setQtyPcs(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Harga Satuan (Rp)</label>
                <input type="number" min={1} value={unitCost} onChange={(e) => setUnitCost(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
              <input type="checkbox" checked={isRejectOrSample} onChange={(e) => setIsRejectOrSample(e.target.checked)} className="rounded text-amber-600" />
              Catat sebagai Biaya Reject & Sampel Produksi (Akun 5102, terpisah dari HPP normal)
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input type="checkbox" checked={isPaidNow} onChange={(e) => setIsPaidNow(e.target.checked)} className="rounded text-teal-600" />
              Bayar Tunai / Transfer Sekarang (jika tidak = Utang Usaha)
            </label>

            {isPaidNow && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kanal Pembayaran</label>
                <select value={paymentChannelId} onChange={(e) => setPaymentChannelId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                  {state.paymentChannels.map((ch) => (
                    <option key={ch.id} value={ch.id}>{ch.name}</option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={isPeriodClosed}
              className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white py-2.5 rounded-lg font-medium"
            >
              <Plus className="w-4 h-4" /> Simpan Pembelian ({formatIDR(qtyPcs * unitCost)})
            </button>
          </form>
        </Card>

        <Card title="Riwayat Pembelian & Reject/Sampel" className="lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-3">No. PO</th>
                  <th className="py-2 pr-3">Vendor</th>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3 text-right">Total</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.purchaseOrders.map((po) => (
                  <tr key={po.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-mono text-xs font-semibold">{po.poNo}</div>
                      <div className="text-[11px] text-slate-500">{formatDateID(po.orderDate)}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{po.vendorName}</td>
                    <td className="py-2.5 pr-3 text-xs">
                      {po.items.map((i, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <span>{i.description} ({i.qtyPcs} unit)</span>
                          {i.isRejectOrSample && <Badge variant="warning">Reject/Sampel</Badge>}
                        </div>
                      ))}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold">{formatIDR(po.totalAmount)}</td>
                    <td className="py-2.5 text-right">
                      <Badge variant={po.status === 'paid' ? 'success' : po.status === 'partial' ? 'warning' : 'danger'}>
                        {po.status === 'paid' ? 'Lunas' : po.status === 'partial' ? 'Parsial' : 'Utang'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
