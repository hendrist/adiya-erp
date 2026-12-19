import React from 'react';
import { Wallet, AlertTriangle, TrendingUp, PackageX, Lock, Unlock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useErp } from '@/store/ErpContext';
import { calculateFinancialStatements } from '@/lib/accounting';
import { formatDateID, formatIDR, pcsToDozenLabel } from '@/lib/formatters';
import { Badge, Card, StatCard } from '@/components/ui/Common';

export const DashboardPage: React.FC = () => {
  const { state, activePeriod, isPeriodClosed } = useErp();
  const fs = calculateFinancialStatements(state.accounts, state.journalEntries, activePeriod.periodCode);

  const today = new Date().toISOString().slice(0, 10);

  // Total pcs sold in fulfilled/paid orders
  const soldPcs = state.salesOrders
    .filter((o) => o.status !== 'draft' && o.status !== 'dp_received' && o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.qtyPcs, 0), 0);
  const soldDozens = soldPcs / 12;

  const avgMarginPerDozen =
    soldDozens > 0 ? Math.round(fs.grossProfit / soldDozens) : 0;

  // Overdue AR
  const overdueAr = state.salesOrders.filter(
    (o) =>
      o.status !== 'paid' &&
      o.status !== 'cancelled' &&
      o.status !== 'dp_received' &&
      o.totalAmount > o.paidAmount &&
      o.dueDate < today
  );
  const totalOverdueAr = overdueAr.reduce((s, o) => s + (o.totalAmount - o.paidAmount), 0);

  // Low stock variants
  const lowStockItems = state.products.flatMap((p) =>
    p.variants
      .filter((v) => v.currentStockPcs <= p.minStockPcs)
      .map((v) => ({ product: p, variant: v }))
  );

  const chartData = [
    { name: 'Omzet Bersih', nilai: fs.revenue.netSales },
    { name: 'HPP Normal', nilai: fs.cogs.normalCogs },
    { name: 'Reject/Sampel', nilai: fs.cogs.rejectAndSample },
    { name: 'Beban Ops', nilai: fs.totalOperatingExpenses },
    { name: 'Laba Bersih', nilai: fs.netProfit },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Dashboard Ringkas Adiya Store</h2>
          <p className="text-sm text-slate-500">
            Ikhtisar keuangan, margin per lusin, piutang jatuh tempo, dan kondisi stok ({activePeriod.label}).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isPeriodClosed ? (
            <Badge variant="danger">
              <Lock className="w-3.5 h-3.5 mr-1" /> Periode Ditutup
            </Badge>
          ) : (
            <Badge variant="success">
              <Unlock className="w-3.5 h-3.5 mr-1" /> Periode Terbuka
            </Badge>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Saldo Kas & Bank"
          value={formatIDR(fs.cashFlow.endingCashBalance)}
          subtext={`Omzet Bulan Ini: ${formatIDR(fs.revenue.netSales)}`}
          icon={<Wallet className="w-5 h-5" />}
          tone="teal"
        />
        <StatCard
          title="Margin Kotor / Lusin"
          value={formatIDR(avgMarginPerDozen)}
          subtext={`Terjual: ${soldDozens.toFixed(1)} lusin (${soldPcs} pcs)`}
          icon={<TrendingUp className="w-5 h-5" />}
          tone="indigo"
        />
        <StatCard
          title="Piutang Jatuh Tempo"
          value={formatIDR(totalOverdueAr)}
          subtext={`${overdueAr.length} faktur melewati jatuh tempo`}
          icon={<AlertTriangle className="w-5 h-5" />}
          tone={overdueAr.length > 0 ? 'rose' : 'teal'}
        />
        <StatCard
          title="Stok Menipis"
          value={`${lowStockItems.length} Varian`}
          subtext="Di bawah batas minimum stok"
          icon={<PackageX className="w-5 h-5" />}
          tone={lowStockItems.length > 0 ? 'amber' : 'teal'}
        />
      </div>

      {/* Chart + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          title="Ringkasan Laba Rugi Bulan Berjalan"
          subtitle="Perbandingan Omzet, HPP, Reject/Sampel, Beban & Laba Bersih"
          className="lg:col-span-2"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 16, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000000)}jt`}
                />
                <Tooltip formatter={(val: number) => formatIDR(val)} />
                <Bar dataKey="nilai" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Peringatan Operasional" subtitle="Stok menipis & PO menunggu kirim">
          <div className="space-y-3">
            {lowStockItems.length === 0 ? (
              <p className="text-xs text-slate-500">Semua stok SKU dalam batas aman.</p>
            ) : (
              lowStockItems.map(({ product, variant }) => (
                <div
                  key={variant.variantId}
                  className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-semibold text-amber-900">{variant.sku}</p>
                    <p className="text-[11px] text-amber-700">
                      {product.name} ({variant.colorMotif})
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant="warning">{pcsToDozenLabel(variant.currentStockPcs)}</Badge>
                    <p className="text-[10px] text-amber-700 mt-0.5">Min: {product.minStockPcs} pcs</p>
                  </div>
                </div>
              ))
            )}

            {state.salesOrders
              .filter((o) => o.status === 'dp_received')
              .map((po) => (
                <div
                  key={po.id}
                  className="p-3 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-semibold text-teal-900">{po.orderNo} (DP Diterima)</p>
                    <p className="text-[11px] text-teal-700">{po.customerName}</p>
                  </div>
                  <Badge variant="info">DP {formatIDR(po.dpAmount)}</Badge>
                </div>
              ))}
          </div>
        </Card>
      </div>

      {/* Latest Journals */}
      <Card title="Jurnal Otomatis Terbaru" subtitle="Catatan double-entry kronologis (Debit = Kredit)">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                <th className="py-2 pr-4">No. Jurnal</th>
                <th className="py-2 pr-4">Tanggal</th>
                <th className="py-2 pr-4">Deskripsi</th>
                <th className="py-2 pr-4">Tipe</th>
                <th className="py-2 text-right">Nominal (D=K)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.journalEntries.slice(0, 6).map((j) => (
                <tr key={j.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-700">{j.entryNo}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600">{formatDateID(j.entryDate)}</td>
                  <td className="py-2.5 pr-4 text-slate-800">{j.description}</td>
                  <td className="py-2.5 pr-4">
                    <Badge variant={j.entryType === 'standard' ? 'default' : 'info'}>
                      {j.entryType}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-right font-semibold text-slate-900">
                    {formatIDR(j.totalDebit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
