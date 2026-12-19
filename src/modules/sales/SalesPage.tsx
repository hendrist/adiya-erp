import React, { useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { formatDateID, formatIDR, pcsToDozenLabel } from '@/lib/formatters';
import { Badge, Card } from '@/components/ui/Common';
import type { ProductUnit } from '@/types/erp';

export const SalesPage: React.FC = () => {
  const { state, isPeriodClosed, createSalesOrder, fulfillPreOrder } = useErp();
  const customers = state.contacts.filter((c) => c.type === 'customer');
  const allVariants = state.products.flatMap((p) =>
    p.variants.map((v) => ({ product: p, variant: v }))
  );

  const [orderType, setOrderType] = useState<'direct_sale' | 'pre_order'>('direct_sale');
  const [orderDate, setOrderDate] = useState('2026-12-19');
  const [dueDate, setDueDate] = useState('2026-12-26');
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [variantId, setVariantId] = useState(allVariants[0]?.variant.variantId ?? '');
  const [qtyInput, setQtyInput] = useState(2);
  const [unitInput, setUnitInput] = useState<ProductUnit>('lusin');
  const [unitPricePcs, setUnitPricePcs] = useState(allVariants[0]?.product.sellingPricePcs ?? 115000);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [shippingFee, setShippingFee] = useState(0);
  const [dpAmount, setDpAmount] = useState(1000000);
  const [isCashPaid, setIsCashPaid] = useState(true);
  const [paymentChannelId, setPaymentChannelId] = useState(state.paymentChannels[1]?.id ?? state.paymentChannels[0]?.id ?? '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleVariantChange = (vId: string) => {
    setVariantId(vId);
    const found = allVariants.find((x) => x.variant.variantId === vId);
    if (found) setUnitPricePcs(found.product.sellingPricePcs);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      createSalesOrder({
        orderDate,
        dueDate,
        customerId,
        orderType,
        variantId,
        qtyInput: Number(qtyInput),
        unitInput,
        unitPricePcs: Number(unitPricePcs),
        discountAmount: Number(discountAmount),
        shippingFee: Number(shippingFee),
        dpAmount: Number(dpAmount),
        isCashPaid,
        paymentChannelId,
      });
      setMessage(
        orderType === 'pre_order'
          ? 'Pre-Order & DP berhasil dicatat sebagai Kewajiban (Unearned Revenue).'
          : 'Penjualan berhasil dicatat beserta jurnal otomatis & pengurangan stok.'
      );
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleFulfill = (orderId: string) => {
    setError('');
    setMessage('');
    try {
      fulfillPreOrder(orderId);
      setMessage('PO berhasil dipenuhi! Pendapatan diakui & HPP + pengurangan stok telah dijurnal.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Penjualan & Buku Pesanan / DP (Unearned Revenue)</h2>
        <p className="text-sm text-slate-500">
          Catat penjualan tunai/termin atau Pre-Order dengan DP (diakui sebagai kewajiban sampai barang dikirim).
        </p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{message}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Input Transaksi Penjualan / PO">
          <form onSubmit={handleSubmit} className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrderType('direct_sale')}
                className={`py-2 rounded-lg font-medium border ${
                  orderType === 'direct_sale'
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-slate-600 border-slate-300'
                }`}
              >
                Penjualan Langsung
              </button>
              <button
                type="button"
                onClick={() => setOrderType('pre_order')}
                className={`py-2 rounded-lg font-medium border ${
                  orderType === 'pre_order'
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-slate-600 border-slate-300'
                }`}
              >
                Pre-Order (DP)
              </button>
            </div>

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
              <label className="block text-xs font-medium text-slate-600 mb-1">Pelanggan / Reseller</label>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">SKU & Varian</label>
              <select value={variantId} onChange={(e) => handleVariantChange(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                {allVariants.map(({ product, variant }) => (
                  <option key={variant.variantId} value={variant.variantId}>
                    {variant.sku} — {product.name} ({variant.colorMotif}) [Stok: {variant.currentStockPcs} pcs]
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Qty</label>
                <input type="number" min={1} value={qtyInput} onChange={(e) => setQtyInput(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Satuan</label>
                <select value={unitInput} onChange={(e) => setUnitInput(e.target.value as ProductUnit)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5">
                  <option value="lusin">Lusin (12 pcs)</option>
                  <option value="pcs">Pcs</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Harga / Pcs</label>
                <input type="number" value={unitPricePcs} onChange={(e) => setUnitPricePcs(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Diskon (Rp)</label>
                <input type="number" min={0} value={discountAmount} onChange={(e) => setDiscountAmount(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Ongkir (Rp)</label>
                <input type="number" min={0} value={shippingFee} onChange={(e) => setShippingFee(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
            </div>

            {orderType === 'pre_order' ? (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nominal DP Diterima (Rp)</label>
                <input type="number" min={1} value={dpAmount} onChange={(e) => setDpAmount(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
              </div>
            ) : (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pt-1">
                <input type="checkbox" checked={isCashPaid} onChange={(e) => setIsCashPaid(e.target.checked)} className="rounded text-teal-600" />
                Lunas Tunai / Transfer Langsung (jika tidak dicentang = Termin / Piutang)
              </label>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Kanal Pembayaran</label>
              <select value={paymentChannelId} onChange={(e) => setPaymentChannelId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                {state.paymentChannels.map((ch) => (
                  <option key={ch.id} value={ch.id}>{ch.name}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isPeriodClosed}
              className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white py-2.5 rounded-lg font-medium"
            >
              <Plus className="w-4 h-4" /> Simpan & Bentuk Jurnal
            </button>
          </form>
        </Card>

        <Card title="Daftar Penjualan & Pre-Order (DP)" className="lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-3">No. Order</th>
                  <th className="py-2 pr-3">Pelanggan</th>
                  <th className="py-2 pr-3">Item & Qty</th>
                  <th className="py-2 pr-3 text-right">Total</th>
                  <th className="py-2 pr-3 text-right">Dibayar / DP</th>
                  <th className="py-2 text-right">Status / Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.salesOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-mono text-xs font-semibold">{o.orderNo}</div>
                      <div className="text-[11px] text-slate-500">{formatDateID(o.orderDate)}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{o.customerName}</td>
                    <td className="py-2.5 pr-3 text-xs">
                      {o.items.map((i, idx) => (
                        <div key={idx}>
                          {i.sku} • {pcsToDozenLabel(i.qtyPcs)}
                        </div>
                      ))}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold">{formatIDR(o.totalAmount)}</td>
                    <td className="py-2.5 pr-3 text-right text-xs">{formatIDR(o.paidAmount)}</td>
                    <td className="py-2.5 text-right">
                      {o.status === 'dp_received' ? (
                        <button
                          onClick={() => handleFulfill(o.id)}
                          disabled={isPeriodClosed}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white text-xs font-medium"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Kirim & Akui Omzet
                        </button>
                      ) : (
                        <Badge
                          variant={
                            o.status === 'paid'
                              ? 'success'
                              : o.status === 'partially_paid'
                              ? 'warning'
                              : 'info'
                          }
                        >
                          {o.status === 'paid'
                            ? 'Lunas'
                            : o.status === 'partially_paid'
                            ? 'Cicilan'
                            : 'Piutang'}
                        </Badge>
                      )}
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
