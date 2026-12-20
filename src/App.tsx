import React, { useState } from 'react';
import { ErpProvider, useErp } from '@/store/ErpContext';
import { AppShell, type NavTab } from '@/components/layout/AppShell';
import { LoginPage } from '@/modules/auth/LoginPage';
import { DashboardPage } from '@/modules/dashboard/DashboardPage';
import { MasterDataPage } from '@/modules/master/MasterDataPage';
import { SalesPage } from '@/modules/sales/SalesPage';
import { PurchasesPage } from '@/modules/purchases/PurchasesPage';
import { InventoryPage } from '@/modules/inventory/InventoryPage';
import { FinancePage } from '@/modules/finance/FinancePage';
import { AssetsPage } from '@/modules/assets/AssetsPage';
import { LedgerPage } from '@/modules/ledger/LedgerPage';
import { ReportsPage } from '@/modules/reports/ReportsPage';
import { UserManagementPage } from '@/modules/users/UserManagementPage';

const ErpAppContent: React.FC = () => {
  const { currentUser, authLoading } = useErp();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white text-sm">
        Memuat sesi Adiya Store ERP...
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage />;
  }

  return (
    <AppShell activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardPage />}
      {activeTab === 'master' && <MasterDataPage />}
      {activeTab === 'sales' && <SalesPage />}
      {activeTab === 'purchases' && <PurchasesPage />}
      {activeTab === 'inventory' && <InventoryPage />}
      {activeTab === 'finance' && <FinancePage />}
      {activeTab === 'assets' && <AssetsPage />}
      {activeTab === 'ledger' && <LedgerPage />}
      {activeTab === 'reports' && <ReportsPage />}
      {activeTab === 'users' && <UserManagementPage />}
    </AppShell>
  );
};

export const App: React.FC = () => {
  return (
    <ErpProvider>
      <ErpAppContent />
    </ErpProvider>
  );
};

export default App;
