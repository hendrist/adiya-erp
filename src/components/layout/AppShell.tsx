import React from 'react';
import {
  LayoutDashboard,
  Database,
  ShoppingBag,
  ShoppingCart,
  Boxes,
  Wallet,
  Building2,
  BookOpen,
  FileBarChart2,
  Lock,
  Unlock,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { Badge } from '@/components/ui/Common';

export type NavTab =
  | 'dashboard'
  | 'master'
  | 'sales'
  | 'purchases'
  | 'inventory'
  | 'finance'
  | 'assets'
  | 'ledger'
  | 'reports';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'master', label: 'Master Data & CoA', icon: <Database className="w-4 h-4" /> },
  { id: 'sales', label: 'Penjualan & PO/DP', icon: <ShoppingBag className="w-4 h-4" /> },
  { id: 'purchases', label: 'Pembelian & Reject', icon: <ShoppingCart className="w-4 h-4" /> },
  { id: 'inventory', label: 'Stok & HPP Batch', icon: <Boxes className="w-4 h-4" /> },
  { id: 'finance', label: 'AR/AP & Rekonsiliasi', icon: <Wallet className="w-4 h-4" /> },
  { id: 'assets', label: 'Aset Tetap', icon: <Building2 className="w-4 h-4" /> },
  { id: 'ledger', label: 'Buku Besar & Lajur', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'reports', label: 'Laporan Keuangan', icon: <FileBarChart2 className="w-4 h-4" /> },
];

export const AppShell: React.FC<{
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  children: React.ReactNode;
}> = ({ activeTab, onTabChange, children }) => {
  const {
    currentUser,
    activePeriod,
    isPeriodClosed,
    isFirebaseMode,
    switchDemoRole,
    resetDemoData,
    closeActivePeriod,
    reopenActivePeriod,
  } = useErp();

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-200 flex flex-col shrink-0 no-print">
        <div className="px-5 py-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-teal-500 flex items-center justify-center text-white font-bold text-lg">
              A
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-tight">Adiya Store</h1>
              <p className="text-[11px] text-slate-400">ERP UMKM Tekstil & Cetak</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3 text-xs">
          <div className="bg-slate-800/80 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Mode Backend</span>
              <Badge variant={isFirebaseMode ? 'success' : 'info'}>
                {isFirebaseMode ? 'Firebase Live' : 'Simulasi Lokal'}
              </Badge>
            </div>
            {!isFirebaseMode && (
              <div className="space-y-1.5 pt-1">
                <span className="text-slate-400 block">Simulasi Hak Akses (RBAC):</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => switchDemoRole('owner')}
                    className={`px-2 py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1 ${
                      currentUser.role === 'owner'
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Owner
                  </button>
                  <button
                    onClick={() => switchDemoRole('staff')}
                    className={`px-2 py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1 ${
                      currentUser.role === 'staff'
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Staf
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              if (window.confirm('Reset seluruh data simulasi ke kondisi awal (1 bulan, ~30 lusin, ~Rp50 juta)?')) {
                resetDemoData();
              }
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Data Simulasi</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-slate-700">
              Periode: {activePeriod.label}
            </span>
            {isPeriodClosed ? (
              <Badge variant="danger">
                <Lock className="w-3 h-3 mr-1" /> Tutup Buku (Locked)
              </Badge>
            ) : (
              <Badge variant="success">
                <Unlock className="w-3 h-3 mr-1" /> Terbuka (Open)
              </Badge>
            )}
            {currentUser.role === 'owner' && (
              <button
                onClick={() => {
                  if (isPeriodClosed) reopenActivePeriod();
                  else if (window.confirm(`Tutup buku periode ${activePeriod.label}? Transaksi baru akan dikunci.`)) {
                    closeActivePeriod();
                  }
                }}
                className="text-xs font-medium text-teal-700 hover:text-teal-900 underline ml-1"
              >
                {isPeriodClosed ? 'Buka Kembali Periode' : 'Tutup Buku Sekarang'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-800">{currentUser.fullName}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">
                Role: {currentUser.role === 'owner' ? 'Owner (Full Access)' : 'Staf Operasional'}
              </p>
            </div>
          </div>
        </header>

        {isPeriodClosed && (
          <div className="bg-rose-50 border-b border-rose-200 px-6 py-2 text-xs text-rose-800 flex items-center gap-2 no-print">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              Periode <strong>{activePeriod.label}</strong> telah ditutup oleh {activePeriod.closedBy}.
              Semua input transaksi dan perubahan jurnal dikunci.
            </span>
          </div>
        )}

        <main className="flex-1 p-6 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
};
