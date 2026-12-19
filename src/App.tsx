import React, { useState } from 'react';
import { ErpProvider } from '@/store/ErpContext';
import { AppShell, type NavTab } from '@/components/layout/AppShell';
import { DashboardPage } from '@/modules/dashboard/DashboardPage';
import { MasterDataPage } from '@/modules/master/MasterDataPage';
import { SalesPage } from '@/modules/sales/SalesPage';
import { PurchasesPage } from '@/modules/purchases/PurchasesPage';
import { InventoryPage } from '@/modules/inventory/InventoryPage';
import { FinancePage } from '@/modules/finance/FinancePage';
import { AssetsPage } from '@/modules/assets/AssetsPage';
import { LedgerPage } from '@/modules/ledger/LedgerPage';
import { ReportsPage } from '@/modules/reports/ReportsPage';

const ErpAppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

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
