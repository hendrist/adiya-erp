import React, { useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { daysBetween, formatDateID, formatIDR } from '@/lib/formatters';
import { Badge, Card } from '@/components/ui/Common';

export const FinancePage: React.FC = () => {
  const { state, isPeriodClosed, recordArApPayment, addBankMutation, reconcileMutation } = useErp();
  const [tab, setTab] = useState<'aging' | 'recon'>('aging');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Payment form state
  const [payDir, setPayDir] = useState<'receivable' | 'payable'>('receivable');
  const [refId, setRefId] = useState('');
  const [payDate, setPayDate] = useState('2026-12-19');
  const [payAmount, setPayAmount] = useState(1000000);
  const [channelId, setChannelId] = useState(state.paymentChannels[1]?.id ?? state.paymentChannels[0]?.id ?? '');

  // Mutation form state
  const [mutChannelId, setMutChannelId] = useState(state.paymentChannels[1]?.id ?? state.paymentChannels[0]?.id ?? '');
  const [mutDate, setMutDate] = useState('2026-12-19');
  const [mutDesc, setMutDesc] = useState('');
  const [mutAmount, setMutAmount] = useState(1500000);
  const [mutAdminFee, setMutAdminFee] = useState(25000);
  const [mutShipping, setMutShipping] = useState(0);
  const [mutRefund, setMutRefund] = useState(false);

  const today = '2026-12-19';

  const openAr = state.salesOrders.filter(
    (o) => o.status !== 'paid' && o.status !== 'cancelled' && o.status !== 'dp_received' && o.totalAmount > o.paidAmount
  );
  const openAp = state.purchaseOrders.filter((p) => p.status !== 'paid' && p.totalAmount > p.paidAmount);

  const getBucket = (dueDate: string) => {
    const overdueDays = daysBetween(dueDate, today);
    if (overdueDays <= 0) return 'Belum Jatuh Tempo';
    if (overdueDays <= 30) return `0–30 Hari (${overdueDays} hr)`;
    if (overdueDays <= 60) return `31–60 Hari (${overdueDays} hr)`;
    return `>60 Hari (${overdueDays} hr)`;
  };

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const targetId =
        refId || (payDir === 'receivable' ? openAr[0]?.id : openAp[0]?.id) || '';
      recordArApPayment({
        paymentDate: payDate,
        direction: payDir,
        referenceId: targetId,
        paymentChannelId: channelId,
        amount: Number(payAmount),
      });
      setMessage('Pembayaran/cicilan parsial berhasil dicatat & dijurnal.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAddMutation = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const ch = state.paymentChannels.find((c) => c.id === mutChannelId);
    addBankMutation({
      paymentChannelId: mutChannelId,
      channelName: ch?.name ?? 'Bank',
      mutationDate: mutDate,
      description: mutDesc,
      amount: Number(mutAmount),
      adminFee: Number(mutAdminFee),
      shippingAdjustment: Number(mutShipping),
      isRefund: mutRefund,
    });
    setMutDesc('');
  };

  const handleReconcile = (id: string) => {
    setError('');
    setMessage('');
    try {
      reconcileMutation(id);
      setMessage('Mutasi berhasil direkonsiliasi & jurnal fee/ongkir/refund terbentuk.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Piutang (AR), Utang (AP) & Rekonsiliasi Bank</h2>
        <p className="text-sm text-slate-500">
          Pantau aging schedule AR/AP (0–30, 31–60, &gt;60 hari), cicilan parsial, dan cocokkan mutasi bank/QRIS/marketplace.
        </p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{message}</div>}

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('aging')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'aging' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Aging Schedule AR / AP & Cicilan
        </button>
        <button
          onClick={() => setTab('recon')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'recon' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Rekonsiliasi Bank / QRIS / Marketplace
        </button>
      </div>

      {tab === 'aging' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card title="Aging Piutang Usaha (AR)">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                      <th className="py-2 pr-3">Faktur</th>
                      <th className="py-2 pr-3">Pelanggan</th>
                      <th className="py-2 pr-3">Jatuh Tempo / Aging</th>
                      <th className="py-2 text-right">Sisa Piutang</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {openAr.length === 0 ? (
                      <tr><td colSpan={4} className="py-4 text-center text-slate-500 text-xs">Tidak ada piutang terbuka.</td></tr>
                    ) : (
                      openAr.map((o) => {
                        const bucket = getBucket(o.dueDate);
                        const isOverdue = o.dueDate < today;
                        return (
                          <tr key={o.id}>
                            <td className="py-2.5 pr-3 font-mono text-xs">{o.orderNo}</td>
                            <td className="py-2.5 pr-3 font-medium">{o.customerName}</td>
                            <td className="py-2.5 pr-3">
                              <div className="text-xs">{formatDateID(o.dueDate)}</div>
                              <Badge variant={isOverdue ? 'danger' : 'info'}>{bucket}</Badge>
                            </td>
                            <td className="py-2.5 text-right font-semibold text-rose-700">
                              {formatIDR(o.totalAmount - o.paidAmount)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card title="Aging Utang Usaha (AP)">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                      <th className="py-2 pr-3">No. PO</th>
                      <th className="py-2 pr-3">Vendor</th>
                      <th className="py-2 pr-3">Jatuh Tempo / Aging</th>
                      <th className="py-2 text-right">Sisa Utang</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {openAp.length === 0 ? (
                      <tr><td colSpan={4} className="py-4 text-center text-slate-500 text-xs">Tidak ada utang terbuka.</td></tr>
                    ) : (
                      openAp.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 pr-3 font-mono text-xs">{p.poNo}</td>
                          <td className="py-2.5 pr-3 font-medium">{p.vendorName}</td>
                          <td className="py-2.5 pr-3">
                            <div className="text-xs">{formatDateID(p.dueDate)}</div>
                            <Badge variant={p.dueDate < today ? 'danger' : 'default'}>{getBucket(p.dueDate)}</Badge>
                          </td>
                          <td className="py-2.5 text-right font-semibold">
                            {formatIDR(p.totalAmount - p.paidAmount)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <Card title="Catat Cicilan / Pelunasan">
            <form onSubmit={handlePayment} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setPayDir('receivable'); setRefId(''); }}
                  className={`py-2 rounded-lg font-medium border ${payDir === 'receivable' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-300'}`}
                >
                  Terima Piutang
                </button>
                <button
                  type="button"
                  onClick={() => { setPayDir('payable'); setRefId(''); }}
                  className={`py-2 rounded-lg font-medium border ${payDir === 'payable' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-300'}`}
                >
                  Bayar Utang
                </button>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Pilih Faktur / PO</label>
                <select value={refId} onChange={(e) => setRefId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                  {payDir === 'receivable'
                    ? openAr.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.orderNo} — {o.customerName} (Sisa {formatIDR(o.totalAmount - o.paidAmount)})
                        </option>
                      ))
                    : openAp.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.poNo} — {p.vendorName} (Sisa {formatIDR(p.totalAmount - p.paidAmount)})
                        </option>
                      ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                  <input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nominal (Rp)</label>
                  <input type="number" min={1} value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kanal Kas / Bank</label>
                <select value={channelId} onChange={(e) => setChannelId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                  {state.paymentChannels.map((ch) => (
                    <option key={ch.id} value={ch.id}>{ch.name}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={isPeriodClosed || (payDir === 'receivable' ? openAr.length === 0 : openAp.length === 0)}
                className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white py-2.5 rounded-lg font-medium"
              >
                Simpan Pembayaran
              </button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'recon' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Daftar Mutasi Rekening / QRIS / Marketplace" className="lg:col-span-2">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">Tanggal & Kanal</th>
                    <th className="py-2 pr-3">Keterangan</th>
                    <th className="py-2 pr-3 text-right">Mutasi</th>
                    <th className="py-2 pr-3 text-right">Fee / Ongkir</th>
                    <th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.bankMutations.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-3">
                        <div className="text-xs font-semibold">{m.channelName}</div>
                        <div className="text-[11px] text-slate-500">{formatDateID(m.mutationDate)}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-xs">
                        {m.description}
                        {m.isRefund && <Badge variant="danger">Refund</Badge>}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold">{formatIDR(m.amount)}</td>
                      <td className="py-2.5 pr-3 text-right text-xs text-slate-600">
                        Fee: {formatIDR(m.adminFee)}
                        {m.shippingAdjustment > 0 && <div>Ongkir: {formatIDR(m.shippingAdjustment)}</div>}
                      </td>
                      <td className="py-2.5 text-right">
                        {m.status === 'matched' ? (
                          <Badge variant="success">Cocok</Badge>
                        ) : (
                          <button
                            onClick={() => handleReconcile(m.id)}
                            disabled={isPeriodClosed}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white text-xs font-medium"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Cocokkan & Jurnal
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Input Mutasi / Settlement">
            <form onSubmit={handleAddMutation} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kanal</label>
                <select value={mutChannelId} onChange={(e) => setMutChannelId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                  {state.paymentChannels.map((ch) => (
                    <option key={ch.id} value={ch.id}>{ch.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                <input type="date" value={mutDate} onChange={(e) => setMutDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Keterangan Mutasi</label>
                <input required value={mutDesc} onChange={(e) => setMutDesc(e.target.value)} placeholder="cth: Settlement QRIS / Refund" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nominal Bersih</label>
                  <input type="number" value={mutAmount} onChange={(e) => setMutAmount(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Fee Admin</label>
                  <input type="number" min={0} value={mutAdminFee} onChange={(e) => setMutAdminFee(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Potongan Ongkir (Rp)</label>
                <input type="number" min={0} value={mutShipping} onChange={(e) => setMutShipping(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-rose-700">
                <input type="checkbox" checked={mutRefund} onChange={(e) => setMutRefund(e.target.checked)} className="rounded text-rose-600" />
                Tandai sebagai Refund Pelanggan
              </label>
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1 bg-teal-600 hover:bg-teal-700 text-white py-2 rounded-lg font-medium"
              >
                <Plus className="w-4 h-4" /> Tambah Mutasi
              </button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
