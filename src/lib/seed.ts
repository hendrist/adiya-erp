import type {
  Account,
  AccountingPeriod,
  ArApPayment,
  AssetDepreciationLog,
  BankMutation,
  Contact,
  FixedAsset,
  JournalEntry,
  PaymentChannel,
  Product,
  ProductionBatch,
  PurchaseOrder,
  SalesOrder,
  StockMovement,
  StockOpname,
} from '@/types/erp';
import { buildJournalEntry } from './accounting';

export interface ErpDatabaseState {
  periods: AccountingPeriod[];
  accounts: Account[];
  paymentChannels: PaymentChannel[];
  products: Product[];
  contacts: Contact[];
  journalEntries: JournalEntry[];
  salesOrders: SalesOrder[];
  purchaseOrders: PurchaseOrder[];
  arApPayments: ArApPayment[];
  bankMutations: BankMutation[];
  productionBatches: ProductionBatch[];
  stockMovements: StockMovement[];
  stockOpnames: StockOpname[];
  fixedAssets: FixedAsset[];
  depreciationLogs: AssetDepreciationLog[];
}

export const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'acc_1101', code: '1101', name: 'Kas Tunai', category: 'asset', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_1102', code: '1102', name: 'Bank BCA & QRIS/Marketplace', category: 'asset', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_1103', code: '1103', name: 'Piutang Usaha', category: 'asset', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_1104', code: '1104', name: 'Persediaan Barang & Bahan', category: 'asset', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_1105', code: '1105', name: 'Uang Muka Pembelian', category: 'asset', normalBalance: 'debit', isSystem: false, isActive: true },
  { id: 'acc_1201', code: '1201', name: 'Aset Tetap', category: 'asset', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_1202', code: '1202', name: 'Akumulasi Penyusutan Aset Tetap', category: 'asset', normalBalance: 'credit', isSystem: true, isActive: true },
  { id: 'acc_2101', code: '2101', name: 'Utang Usaha', category: 'liability', normalBalance: 'credit', isSystem: true, isActive: true },
  { id: 'acc_2102', code: '2102', name: 'Pendapatan Diterima di Muka (DP PO)', category: 'liability', normalBalance: 'credit', isSystem: true, isActive: true },
  { id: 'acc_3101', code: '3101', name: 'Modal Pemilik', category: 'equity', normalBalance: 'credit', isSystem: true, isActive: true },
  { id: 'acc_3102', code: '3102', name: 'Prive Pemilik', category: 'equity', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_3103', code: '3103', name: 'Laba Ditahan', category: 'equity', normalBalance: 'credit', isSystem: true, isActive: true },
  { id: 'acc_4101', code: '4101', name: 'Penjualan', category: 'revenue', normalBalance: 'credit', isSystem: true, isActive: true },
  { id: 'acc_4102', code: '4102', name: 'Retur & Diskon Penjualan', category: 'revenue', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_5101', code: '5101', name: 'Harga Pokok Penjualan (HPP)', category: 'cogs', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_5102', code: '5102', name: 'Biaya Reject & Sampel Produksi', category: 'cogs', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_6101', code: '6101', name: 'Beban Gaji & Upah Operasional', category: 'expense', normalBalance: 'debit', isSystem: false, isActive: true },
  { id: 'acc_6102', code: '6102', name: 'Beban Listrik, Air & Internet', category: 'expense', normalBalance: 'debit', isSystem: false, isActive: true },
  { id: 'acc_6103', code: '6103', name: 'Beban Admin Bank & Marketplace', category: 'expense', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_6104', code: '6104', name: 'Beban Ongkos Kirim', category: 'expense', normalBalance: 'debit', isSystem: false, isActive: true },
  { id: 'acc_6105', code: '6105', name: 'Beban Penyusutan Aset Tetap', category: 'expense', normalBalance: 'debit', isSystem: true, isActive: true },
  { id: 'acc_6106', code: '6106', name: 'Beban Selisih Stok Opname', category: 'expense', normalBalance: 'debit', isSystem: true, isActive: true },
];

const accMap = new Map(DEFAULT_ACCOUNTS.map((a) => [a.code, a]));
const line = (code: string, debit: number, credit: number, memo?: string) => {
  const a = accMap.get(code)!;
  return { accountId: a.id, accountCode: a.code, accountName: a.name, debit, credit, memo };
};

export function createEmptyState(): ErpDatabaseState {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const periodCode = `${year}-${month}`;
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(now);

  return {
    periods: [
      {
        periodCode,
        label: monthLabel,
        startDate: `${periodCode}-01`,
        endDate: `${periodCode}-${String(lastDay).padStart(2, '0')}`,
        status: 'open',
      },
    ],
    accounts: DEFAULT_ACCOUNTS,
    paymentChannels: [
      { id: 'ch_cash', name: 'Kas Tunai Toko', type: 'cash', accountNumber: '-', coaAccountCode: '1101', isActive: true },
    ],
    products: [],
    contacts: [],
    journalEntries: [],
    salesOrders: [],
    purchaseOrders: [],
    arApPayments: [],
    bankMutations: [],
    productionBatches: [],
    stockMovements: [],
    stockOpnames: [],
    fixedAssets: [],
    depreciationLogs: [],
  };
}

export function createInitialSeedState(): ErpDatabaseState {
  const periodCode = '2026-12';

  const periods: AccountingPeriod[] = [
    {
      periodCode: '2026-12',
      label: 'Desember 2026',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      status: 'open',
    },
  ];

  const paymentChannels: PaymentChannel[] = [
    { id: 'ch_cash', name: 'Kas Laci Toko', type: 'cash', accountNumber: '-', coaAccountCode: '1101', isActive: true },
    { id: 'ch_bca', name: 'Bank BCA Adiya', type: 'bank', accountNumber: '8820-1145-90', coaAccountCode: '1102', isActive: true },
    { id: 'ch_qris', name: 'QRIS Toko', type: 'qris', accountNumber: 'ID102938475', coaAccountCode: '1102', isActive: true },
    { id: 'ch_shopee', name: 'Shopee / TikTok Shop', type: 'marketplace', accountNumber: 'adiya.store.id', coaAccountCode: '1102', isActive: true },
  ];

  const products: Product[] = [
    {
      id: 'prod_voal',
      skuPrefix: 'HJ-VOAL',
      name: 'Hijab Voal Ultrafine Laser Cut',
      category: 'hijab',
      defaultUnit: 'lusin',
      minStockPcs: 36,
      sellingPricePcs: 115000,
      sellingPriceDozen: 1320000,
      variants: [
        { variantId: 'var_voal_mocca', sku: 'HJ-VOAL-MOC', colorMotif: 'Mocca Latte', currentStockPcs: 60, avgCostPerPcs: 62000 },
        { variantId: 'var_voal_sage', sku: 'HJ-VOAL-SAG', colorMotif: 'Sage Green', currentStockPcs: 48, avgCostPerPcs: 62000 },
      ],
    },
    {
      id: 'prod_print',
      skuPrefix: 'HJ-PRNT',
      name: 'Hijab Printing Sublim Motif Eksklusif',
      category: 'hijab',
      defaultUnit: 'lusin',
      minStockPcs: 24,
      sellingPricePcs: 165000,
      sellingPriceDozen: 1860000,
      variants: [
        { variantId: 'var_print_floral', sku: 'HJ-PRNT-FLR', colorMotif: 'Floral Dusty Pink', currentStockPcs: 30, avgCostPerPcs: 91000 },
        { variantId: 'var_print_geo', sku: 'HJ-PRNT-GEO', colorMotif: 'Geometris Navy', currentStockPcs: 18, avgCostPerPcs: 91000 },
      ],
    },
    {
      id: 'prod_cetak',
      skuPrefix: 'CTK-PKG',
      name: 'Produk Cetak Packaging Box & Hangtag',
      category: 'cetak',
      defaultUnit: 'pcs',
      minStockPcs: 100,
      sellingPricePcs: 18000,
      sellingPriceDozen: 204000,
      variants: [
        { variantId: 'var_cetak_gold', sku: 'CTK-PKG-GLD', colorMotif: 'Foil Gold Custom', currentStockPcs: 240, avgCostPerPcs: 9500 },
      ],
    },
  ];

  const contacts: Contact[] = [
    { id: 'cust_1', type: 'customer', name: 'Butik Zahra Bandung', phone: '0812-3344-5566', address: 'Jl. Dago No. 45, Bandung', tier: 'reseller', paymentTermDays: 14 },
    { id: 'cust_2', type: 'customer', name: 'Reseller Nisa Hijab', phone: '0813-7788-9900', address: 'Jl. Margonda Raya, Depok', tier: 'reseller', paymentTermDays: 30 },
    { id: 'cust_3', type: 'customer', name: 'Pelanggan Marketplace / Retail', phone: '-', address: 'Online', tier: 'retail', paymentTermDays: 0 },
    { id: 'vend_1', type: 'vendor', name: 'CV Tekstil Bandung Jaya', phone: '022-7310-882', address: 'Cigondewah, Bandung', tier: 'supplier', paymentTermDays: 30 },
    { id: 'vend_2', type: 'vendor', name: 'Maklon Sublim & Laser Cut', phone: '0856-9911-2233', address: 'Cimahi Selatan', tier: 'maklon', paymentTermDays: 14 },
    { id: 'vend_3', type: 'vendor', name: 'Percetakan Offset Prima', phone: '021-8890-1122', address: 'Bekasi Timur', tier: 'maklon', paymentTermDays: 14 },
  ];

  const fixedAssets: FixedAsset[] = [
    {
      id: 'ast_1',
      assetCode: 'AST-001',
      name: 'Mesin Jahit High-Speed Juki (2 Unit)',
      category: 'mesin',
      acquisitionDate: '2026-01-15',
      acquisitionCost: 14400000,
      salvageValue: 2400000,
      usefulLifeMonths: 48,
      monthlyDepreciation: 250000,
      accumulatedDepreciation: 2500000,
      status: 'active',
    },
    {
      id: 'ast_2',
      assetCode: 'AST-002',
      name: 'Printer Sublim & Heat Press',
      category: 'mesin',
      acquisitionDate: '2026-03-01',
      acquisitionCost: 21000000,
      salvageValue: 3000000,
      usefulLifeMonths: 60,
      monthlyDepreciation: 300000,
      accumulatedDepreciation: 2700000,
      status: 'active',
    },
    {
      id: 'ast_3',
      assetCode: 'AST-003',
      name: 'Komputer Desain & Rak Display Toko',
      category: 'komputer',
      acquisitionDate: '2026-06-01',
      acquisitionCost: 9600000,
      salvageValue: 1200000,
      usefulLifeMonths: 48,
      monthlyDepreciation: 175000,
      accumulatedDepreciation: 1050000,
      status: 'active',
    },
  ];

  const journalEntries: JournalEntry[] = [
    // 1. Saldo Awal Periode Desember 2026 (Modal + Aset + Persediaan)
    buildJournalEntry({
      entryNo: 'JRN-202612-0001',
      entryDate: '2026-12-01',
      periodCode,
      entryType: 'standard',
      sourceType: 'equity',
      description: 'Saldo Awal Periode Desember 2026 (Kas, Bank, Persediaan, Aset Tetap)',
      lines: [
        line('1101', 4500000, 0, 'Saldo awal kas laci'),
        line('1102', 28500000, 0, 'Saldo awal Bank BCA & QRIS'),
        line('1104', 18500000, 0, 'Saldo awal persediaan kain & hijab'),
        line('1201', 45000000, 0, 'Nilai perolehan aset tetap'),
        line('1202', 0, 6250000, 'Akumulasi penyusutan s.d. Nov 2026'),
        line('3101', 0, 65000000, 'Modal disetor pemilik'),
        line('3103', 0, 25250000, 'Laba ditahan s.d. Nov 2026'),
      ],
      createdBy: 'owner_demo',
    }),
    // 2. Pembelian Kain & Bahan Baku (Termin 30 hari)
    buildJournalEntry({
      entryNo: 'JRN-202612-0002',
      entryDate: '2026-12-03',
      periodCode,
      entryType: 'standard',
      sourceType: 'purchase',
      sourceId: 'po_1',
      description: 'Pembelian kain voal ultrafine & benang (PO-202612-001)',
      lines: [
        line('1104', 14500000, 0, 'Persediaan bahan baku kain'),
        line('2101', 0, 14500000, 'Utang CV Tekstil Bandung Jaya'),
      ],
      createdBy: 'staff_demo',
    }),
    // 3. Biaya Reject & Sampel Produksi Sublim (terpisah dari HPP normal)
    buildJournalEntry({
      entryNo: 'JRN-202612-0003',
      entryDate: '2026-12-05',
      periodCode,
      entryType: 'standard',
      sourceType: 'purchase',
      sourceId: 'po_2',
      description: 'Biaya cetak sampel motif baru & 4 pcs reject sublim (PO-202612-002)',
      lines: [
        line('5102', 650000, 0, 'Biaya reject & sampel produksi'),
        line('1102', 0, 650000, 'Bayar via Bank BCA'),
      ],
      createdBy: 'staff_demo',
    }),
    // 4. Penjualan Reseller #1 (12 Lusin = 144 pcs Hijab Voal, Tunai/Transfer)
    buildJournalEntry({
      entryNo: 'JRN-202612-0004',
      entryDate: '2026-12-07',
      periodCode,
      entryType: 'standard',
      sourceType: 'sale',
      sourceId: 'so_1',
      description: 'Penjualan 12 lusin Hijab Voal ke Butik Zahra (INV-202612-001)',
      lines: [
        line('1102', 15840000, 0, 'Transfer masuk Bank BCA'),
        line('4101', 0, 15840000, 'Penjualan 12 lusin @ Rp1.320.000'),
        line('5101', 8928000, 0, 'HPP 144 pcs @ Rp62.000'),
        line('1104', 0, 8928000, 'Pengurangan persediaan'),
      ],
      createdBy: 'staff_demo',
    }),
    // 5. Penjualan Reseller #2 (10 Lusin = 120 pcs Hijab Printing, Termin 14 hari -> Piutang)
    buildJournalEntry({
      entryNo: 'JRN-202612-0005',
      entryDate: '2026-12-10',
      periodCode,
      entryType: 'standard',
      sourceType: 'sale',
      sourceId: 'so_2',
      description: 'Penjualan termin 10 lusin Hijab Printing ke Reseller Nisa (INV-202612-002)',
      lines: [
        line('1103', 18600000, 0, 'Piutang usaha Reseller Nisa'),
        line('4101', 0, 18600000, 'Penjualan 10 lusin @ Rp1.860.000'),
        line('5101', 10920000, 0, 'HPP 120 pcs @ Rp91.000'),
        line('1104', 0, 10920000, 'Pengurangan persediaan'),
      ],
      createdBy: 'staff_demo',
    }),
    // 6. Cicilan Pertama Piutang Reseller Nisa (Rp 10.000.000)
    buildJournalEntry({
      entryNo: 'JRN-202612-0006',
      entryDate: '2026-12-14',
      periodCode,
      entryType: 'standard',
      sourceType: 'payment',
      sourceId: 'pay_1',
      description: 'Pelunasan parsial piutang INV-202612-002 dari Reseller Nisa',
      lines: [
        line('1102', 10000000, 0, 'Transfer BCA masuk'),
        line('1103', 0, 10000000, 'Pengurangan piutang Reseller Nisa'),
      ],
      createdBy: 'staff_demo',
    }),
    // 7. Penjualan Marketplace & Retail (8 Lusin = 96 pcs campuran + Cetak Box)
    buildJournalEntry({
      entryNo: 'JRN-202612-0007',
      entryDate: '2026-12-15',
      periodCode,
      entryType: 'standard',
      sourceType: 'sale',
      sourceId: 'so_3',
      description: 'Rekap Penjualan Marketplace & Retail (8 lusin + Cetak Box)',
      lines: [
        line('1102', 15960000, 0, 'Settlement Marketplace & QRIS'),
        line('4101', 0, 15960000, 'Omzet penjualan retail & cetak'),
        line('5101', 8452000, 0, 'HPP penjualan retail & cetak'),
        line('1104', 0, 8452000, 'Pengurangan persediaan'),
      ],
      createdBy: 'staff_demo',
    }),
    // 8. Terima DP 50% Pre-Order 4 Lusin Hijab Printing (Unearned Revenue)
    buildJournalEntry({
      entryNo: 'JRN-202612-0008',
      entryDate: '2026-12-17',
      periodCode,
      entryType: 'standard',
      sourceType: 'po_dp',
      sourceId: 'so_4',
      description: 'DP 50% PO-004 (4 lusin Hijab Printing Butik Zahra - Belum dikirim)',
      lines: [
        line('1102', 3720000, 0, 'DP masuk Bank BCA'),
        line('2102', 0, 3720000, 'Pendapatan diterima di muka (kewajiban PO)'),
      ],
      createdBy: 'staff_demo',
    }),
    // 9. Pembayaran Beban Operasional (Gaji Staf, Listrik/Internet, Admin Marketplace)
    buildJournalEntry({
      entryNo: 'JRN-202612-0009',
      entryDate: '2026-12-18',
      periodCode,
      entryType: 'standard',
      sourceType: 'manual',
      description: 'Pembayaran gaji staf operasional, listrik/internet & admin marketplace',
      lines: [
        line('6101', 4200000, 0, 'Gaji 2 staf operasional'),
        line('6102', 850000, 0, 'Listrik workshop & internet'),
        line('6103', 480000, 0, 'Fee admin marketplace & QRIS'),
        line('1102', 0, 5530000, 'Pembayaran via Bank BCA'),
      ],
      createdBy: 'owner_demo',
    }),
  ];

  const salesOrders: SalesOrder[] = [
    {
      id: 'so_1',
      orderNo: 'INV-202612-001',
      orderDate: '2026-12-07',
      dueDate: '2026-12-07',
      customerId: 'cust_1',
      customerName: 'Butik Zahra Bandung',
      orderType: 'direct_sale',
      status: 'paid',
      items: [
        {
          productId: 'prod_voal',
          variantId: 'var_voal_mocca',
          sku: 'HJ-VOAL-MOC',
          name: 'Hijab Voal Ultrafine (Mocca Latte)',
          qtyInput: 12,
          unitInput: 'lusin',
          qtyPcs: 144,
          unitPricePcs: 110000,
          cogsPerPcs: 62000,
        },
      ],
      subtotal: 15840000,
      discountAmount: 0,
      shippingFee: 0,
      totalAmount: 15840000,
      dpAmount: 0,
      paidAmount: 15840000,
      paymentChannelId: 'ch_bca',
    },
    {
      id: 'so_2',
      orderNo: 'INV-202612-002',
      orderDate: '2026-12-10',
      dueDate: '2026-12-16', // sudah jatuh tempo untuk demo aging alert!
      customerId: 'cust_2',
      customerName: 'Reseller Nisa Hijab',
      orderType: 'direct_sale',
      status: 'partially_paid',
      items: [
        {
          productId: 'prod_print',
          variantId: 'var_print_floral',
          sku: 'HJ-PRNT-FLR',
          name: 'Hijab Printing Sublim (Floral Dusty Pink)',
          qtyInput: 10,
          unitInput: 'lusin',
          qtyPcs: 120,
          unitPricePcs: 155000,
          cogsPerPcs: 91000,
        },
      ],
      subtotal: 18600000,
      discountAmount: 0,
      shippingFee: 0,
      totalAmount: 18600000,
      dpAmount: 0,
      paidAmount: 10000000,
      paymentChannelId: 'ch_bca',
    },
    {
      id: 'so_3',
      orderNo: 'INV-202612-003',
      orderDate: '2026-12-15',
      dueDate: '2026-12-15',
      customerId: 'cust_3',
      customerName: 'Pelanggan Marketplace / Retail',
      orderType: 'direct_sale',
      status: 'paid',
      items: [
        {
          productId: 'prod_voal',
          variantId: 'var_voal_sage',
          sku: 'HJ-VOAL-SAG',
          name: 'Hijab Voal Ultrafine (Sage Green)',
          qtyInput: 8,
          unitInput: 'lusin',
          qtyPcs: 96,
          unitPricePcs: 115000,
          cogsPerPcs: 62000,
        },
        {
          productId: 'prod_cetak',
          variantId: 'var_cetak_gold',
          sku: 'CTK-PKG-GLD',
          name: 'Produk Cetak Packaging Box & Hangtag',
          qtyInput: 273,
          unitInput: 'pcs',
          qtyPcs: 273,
          unitPricePcs: 18000,
          cogsPerPcs: 9157,
        },
      ],
      subtotal: 15960000,
      discountAmount: 0,
      shippingFee: 0,
      totalAmount: 15960000,
      dpAmount: 0,
      paidAmount: 15960000,
      paymentChannelId: 'ch_shopee',
    },
    {
      id: 'so_4',
      orderNo: 'PO-202612-004',
      orderDate: '2026-12-17',
      dueDate: '2026-12-28',
      customerId: 'cust_1',
      customerName: 'Butik Zahra Bandung',
      orderType: 'pre_order',
      status: 'dp_received',
      items: [
        {
          productId: 'prod_print',
          variantId: 'var_print_geo',
          sku: 'HJ-PRNT-GEO',
          name: 'Hijab Printing Sublim (Geometris Navy)',
          qtyInput: 4,
          unitInput: 'lusin',
          qtyPcs: 48,
          unitPricePcs: 155000,
          cogsPerPcs: 91000,
        },
      ],
      subtotal: 7440000,
      discountAmount: 0,
      shippingFee: 0,
      totalAmount: 7440000,
      dpAmount: 3720000,
      paidAmount: 3720000,
      paymentChannelId: 'ch_bca',
    },
  ];

  const purchaseOrders: PurchaseOrder[] = [
    {
      id: 'po_1',
      poNo: 'PO-VND-001',
      orderDate: '2026-12-03',
      dueDate: '2027-01-02',
      vendorId: 'vend_1',
      vendorName: 'CV Tekstil Bandung Jaya',
      status: 'unpaid',
      items: [
        {
          productId: 'prod_voal',
          variantId: 'var_voal_mocca',
          description: 'Kain Voal Ultrafine Grade A (Roll)',
          qtyPcs: 200,
          unitCost: 72500,
          isRejectOrSample: false,
        },
      ],
      totalAmount: 14500000,
      paidAmount: 0,
    },
    {
      id: 'po_2',
      poNo: 'PO-VND-002',
      orderDate: '2026-12-05',
      dueDate: '2026-12-05',
      vendorId: 'vend_2',
      vendorName: 'Maklon Sublim & Laser Cut',
      status: 'paid',
      items: [
        {
          description: 'Sampel Motif Baru & Reject Sublim',
          qtyPcs: 10,
          unitCost: 65000,
          isRejectOrSample: true,
        },
      ],
      totalAmount: 650000,
      paidAmount: 650000,
      paymentChannelId: 'ch_bca',
    },
  ];

  const arApPayments: ArApPayment[] = [
    {
      id: 'pay_1',
      paymentNo: 'PAY-AR-001',
      paymentDate: '2026-12-14',
      direction: 'receivable',
      referenceId: 'so_2',
      referenceNo: 'INV-202612-002',
      contactName: 'Reseller Nisa Hijab',
      paymentChannelId: 'ch_bca',
      amount: 10000000,
      journalEntryId: journalEntries[5].id,
    },
  ];

  const bankMutations: BankMutation[] = [
    {
      id: 'mut_1',
      paymentChannelId: 'ch_bca',
      channelName: 'Bank BCA Adiya',
      mutationDate: '2026-12-07',
      description: 'TRF BUTIK ZAHRA INV-001',
      amount: 15840000,
      adminFee: 0,
      shippingAdjustment: 0,
      isRefund: false,
      matchedJournalId: journalEntries[3].id,
      status: 'matched',
    },
    {
      id: 'mut_2',
      paymentChannelId: 'ch_shopee',
      channelName: 'Shopee / TikTok Shop',
      mutationDate: '2026-12-16',
      description: 'Pencairan Dana Marketplace Batch #12 (Potong Admin & Ongkir)',
      amount: 15420000,
      adminFee: 380000,
      shippingAdjustment: 160000,
      isRefund: false,
      status: 'unmatched',
    },
  ];

  const productionBatches: ProductionBatch[] = [
    {
      id: 'batch_1',
      batchCode: 'BCH-202612-01',
      productId: 'prod_voal',
      variantId: 'var_voal_mocca',
      productName: 'Hijab Voal Ultrafine (Mocca Latte)',
      sku: 'HJ-VOAL-MOC',
      batchDate: '2026-12-04',
      qtyPcs: 120,
      qtyDozens: 10,
      fabricCost: 4800000,
      inkSublimCost: 0,
      cuttingCost: 960000,
      sewingCost: 1200000,
      packagingCost: 480000,
      rejectSampleCost: 150000,
      totalNormalCogs: 7440000,
      cogsPerPcs: 62000,
      cogsPerDozen: 744000,
    },
    {
      id: 'batch_2',
      batchCode: 'BCH-202612-02',
      productId: 'prod_print',
      variantId: 'var_print_floral',
      productName: 'Hijab Printing Sublim (Floral Dusty Pink)',
      sku: 'HJ-PRNT-FLR',
      batchDate: '2026-12-06',
      qtyPcs: 120,
      qtyDozens: 10,
      fabricCost: 5040000,
      inkSublimCost: 3000000,
      cuttingCost: 960000,
      sewingCost: 1320000,
      packagingCost: 600000,
      rejectSampleCost: 500000,
      totalNormalCogs: 10920000,
      cogsPerPcs: 91000,
      cogsPerDozen: 1092000,
    },
  ];

  const stockMovements: StockMovement[] = [
    { id: 'sm_1', productId: 'prod_voal', variantId: 'var_voal_mocca', sku: 'HJ-VOAL-MOC', batchId: 'batch_1', movementDate: '2026-12-04', movementType: 'in_production', qtyPcs: 120, unitCost: 62000, referenceId: 'batch_1', notes: 'Produksi Batch #1 (10 lusin)' },
    { id: 'sm_2', productId: 'prod_voal', variantId: 'var_voal_mocca', sku: 'HJ-VOAL-MOC', movementDate: '2026-12-07', movementType: 'out_sale', qtyPcs: -144, unitCost: 62000, referenceId: 'so_1', notes: 'Penjualan INV-202612-001' },
    { id: 'sm_3', productId: 'prod_print', variantId: 'var_print_floral', sku: 'HJ-PRNT-FLR', batchId: 'batch_2', movementDate: '2026-12-06', movementType: 'in_production', qtyPcs: 120, unitCost: 91000, referenceId: 'batch_2', notes: 'Produksi Batch #2 (10 lusin)' },
    { id: 'sm_4', productId: 'prod_print', variantId: 'var_print_floral', sku: 'HJ-PRNT-FLR', movementDate: '2026-12-10', movementType: 'out_sale', qtyPcs: -120, unitCost: 91000, referenceId: 'so_2', notes: 'Penjualan INV-202612-002' },
  ];

  return {
    periods,
    accounts: DEFAULT_ACCOUNTS,
    paymentChannels,
    products,
    contacts,
    journalEntries,
    salesOrders,
    purchaseOrders,
    arApPayments,
    bankMutations,
    productionBatches,
    stockMovements,
    stockOpnames: [],
    fixedAssets,
    depreciationLogs: [],
  };
}
