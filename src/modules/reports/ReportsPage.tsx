import React from 'react';
import { Download, Printer } from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { calculateFinancialStatements } from '@/lib/accounting';
import { exportToCSV, printReportPDF } from '@/lib/export';
import { formatIDR } from '@/lib/formatters';
import { Badge, Card } from '@/components/ui/Common';

export const ReportsPage: React.FC = () => {
  const { state, activePeriod } = useErp();
  const fs = calculateFinancialStatements(state.accounts, state.journalEntries, activePeriod.periodCode);

  const handleExportCsv = () => {
    const rows: (string | number)[][] = [
      ['LAPORAN LABA RUGI', activePeriod.label, ''],
      ['Penjualan Bruto', '', fs.revenue.grossSales],
      ['Retur & Diskon', '', -fs.revenue.returnsAndDiscounts],
      ['Penjualan Bersih', '', fs.revenue.netSales],
      ['HPP Normal', '', -fs.cogs.normalCogs],
      ['Biaya Reject & Sampel', '', -fs.cogs.rejectAndSample],
      ['Laba Kotor', '', fs.grossProfit],
      ...fs.operatingExpenses.map((e) => [e.code, e.name, -e.amount]),
      ['Laba Bersih', '', fs.netProfit],
      ['', '', ''],
      ['NERACA (POSISI KEUANGAN)', activePeriod.label, ''],
      ...fs.balanceSheet.assets.map((a) => [a.code, a.name, a.amount]),
      ['Total Aset', '', fs.balanceSheet.totalAssets],
      ...fs.balanceSheet.liabilities.map((l) => [l.code, l.name, l.amount]),
      ...fs.balanceSheet.equities.map((q) => [q.code, q.name, q.amount]),
      ['Total Liabilitas + Ekuitas', '', fs.balanceSheet.totalLiabilitiesAndEquity],
    ];
    exportToCSV(`laporan-keuangan-adiya-${activePeriod.periodCode}.csv`, ['Kode/Bagian', 'Akun/Keterangan', 'Nominal (IDR)'], rows);
  };

  const isBalanced = Math.round(fs.balanceSheet.totalAssets) === Math.round(fs.balanceSheet.totalLiabilitiesAndEquity);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Laporan Keuangan Final & Pajak UMKM</h2>
          <p className="text-sm text-slate-500">
            Laba Rugi, Neraca, Arus Kas, dan Rekap Omzet PPh Final UMKM 0,5% ({activePeriod.label}).
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-sm font-medium text-slate-700"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={printReportPDF}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-sm font-medium text-white"
          >
            <Printer className="w-4 h-4" /> Cetak / PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Laba Rugi */}
        <Card title="Laporan Laba Rugi" subtitle={`Periode ${activePeriod.label}`}>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Penjualan Bruto</span>
              <span>{formatIDR(fs.revenue.grossSales)}</span>
            </div>
            <div className="flex justify-between text-rose-600">
              <span>Retur & Diskon Penjualan</span>
              <span>({formatIDR(fs.revenue.returnsAndDiscounts)})</span>
            </div>
            <div className="flex justify-between font-semibold border-t border-slate-200 pt-2">
              <span>Penjualan Bersih</span>
              <span>{formatIDR(fs.revenue.netSales)}</span>
            </div>

            <div className="pt-2 space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>HPP Normal</span>
                <span>({formatIDR(fs.cogs.normalCogs)})</span>
              </div>
              <div className="flex justify-between text-amber-700">
                <span>Biaya Reject & Sampel Produksi</span>
                <span>({formatIDR(fs.cogs.rejectAndSample)})</span>
              </div>
            </div>

            <div className="flex justify-between font-semibold border-t border-slate-200 pt-2">
              <span>Laba Kotor</span>
              <span>{formatIDR(fs.grossProfit)}</span>
            </div>

            <div className="pt-2 space-y-1">
              <p className="text-xs font-semibold text-slate-500 uppercase">Beban Operasional</p>
              {fs.operatingExpenses.map((e) => (
                <div key={e.code} className="flex justify-between text-slate-600">
                  <span>{e.code} — {e.name}</span>
                  <span>({formatIDR(e.amount)})</span>
                </div>
              ))}
            </div>

            <div className="flex justify-between text-base font-bold border-t-2 border-slate-300 pt-3 text-teal-800">
              <span>Laba Bersih Operasional</span>
              <span>{formatIDR(fs.netProfit)}</span>
            </div>
          </div>
        </Card>

        {/* Neraca */}
        <Card
          title="Laporan Posisi Keuangan (Neraca)"
          subtitle={`Per ${activePeriod.endDate}`}
          action={<Badge variant={isBalanced ? 'success' : 'danger'}>{isBalanced ? 'Seimbang' : 'Tidak Seimbang'}</Badge>}
        >
          <div className="space-y-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500 uppercase">Aset</p>
              {fs.balanceSheet.assets.map((a) => (
                <div key={a.code} className="flex justify-between">
                  <span>{a.code} — {a.name}</span>
                  <span>{formatIDR(a.amount)}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold border-t border-slate-200 pt-1.5">
                <span>Total Aset</span>
                <span>{formatIDR(fs.balanceSheet.totalAssets)}</span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500 uppercase">Liabilitas (Kewajiban)</p>
              {fs.balanceSheet.liabilities.map((l) => (
                <div key={l.code} className="flex justify-between">
                  <span>{l.code} — {l.name}</span>
                  <span>{formatIDR(l.amount)}</span>
                </div>
              ))}
              <div className="flex justify-between font-semibold border-t border-slate-200 pt-1">
                <span>Total Liabilitas</span>
                <span>{formatIDR(fs.balanceSheet.totalLiabilities)}</span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500 uppercase">Ekuitas</p>
              {fs.balanceSheet.equities.map((q) => (
                <div key={q.code} className="flex justify-between">
                  <span>{q.code} — {q.name}</span>
                  <span>{formatIDR(q.amount)}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold border-t-2 border-slate-300 pt-2 text-teal-800">
                <span>Total Liabilitas + Ekuitas</span>
                <span>{formatIDR(fs.balanceSheet.totalLiabilitiesAndEquity)}</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Arus Kas */}
        <Card title="Laporan Arus Kas" subtitle="Ringkasan Kas & Bank (1101 + 1102)">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Arus Kas Masuk Operasi</span>
              <span className="text-emerald-700">{formatIDR(fs.cashFlow.operatingInflow)}</span>
            </div>
            <div className="flex justify-between">
              <span>Arus Kas Keluar Operasi</span>
              <span className="text-rose-700">({formatIDR(fs.cashFlow.operatingOutflow)})</span>
            </div>
            <div className="flex justify-between font-semibold border-t border-slate-100 pt-1.5">
              <span>Arus Kas Bersih Aktivitas Operasi</span>
              <span>{formatIDR(fs.cashFlow.netOperating)}</span>
            </div>
            <div className="flex justify-between">
              <span>Aktivitas Investasi (Aset Tetap)</span>
              <span>{formatIDR(fs.cashFlow.investing)}</span>
            </div>
            <div className="flex justify-between">
              <span>Aktivitas Pendanaan (Modal / Prive)</span>
              <span>{formatIDR(fs.cashFlow.financing)}</span>
            </div>
            <div className="flex justify-between text-base font-bold border-t-2 border-slate-300 pt-2.5 text-teal-800">
              <span>Saldo Akhir Kas & Bank</span>
              <span>{formatIDR(fs.cashFlow.endingCashBalance)}</span>
            </div>
          </div>
        </Card>

        {/* Pajak UMKM */}
        <Card title="Rekap Omzet & Kepatuhan Pajak UMKM" subtitle="Estimasi PPh Final 0,5% (PP 55/2022)">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span>Omzet Bruto Bulan {activePeriod.label}</span>
              <span className="font-semibold">{formatIDR(fs.taxUmkm.grossMonthlyTurnover)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tarif PPh Final UMKM</span>
              <span>0,5%</span>
            </div>
            <div className="flex justify-between text-base font-bold border-t border-slate-200 pt-2 text-amber-800">
              <span>Estimasi PPh Final Terutang</span>
              <span>{formatIDR(fs.taxUmkm.estimatedPphFinal)}</span>
            </div>
            <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg">
              Catatan: Wajib Pajak Orang Pribadi UMKM beromzet di bawah Rp500 juta/tahun bebas PPh Final (batas kumulatif tahunan). Simpan rekap CSV ini sebagai arsip bukti potong & SPT.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};
