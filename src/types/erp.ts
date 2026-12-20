export type UserRole = 'super_user' | 'owner' | 'staff';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface LocalAuthUser extends UserProfile {
  password: string;
}

export type PeriodStatus = 'open' | 'closed';

export interface AccountingPeriod {
  periodCode: string; // e.g., '2026-12'
  label: string;      // e.g., 'Desember 2026'
  startDate: string;
  endDate: string;
  status: PeriodStatus;
  closedBy?: string;
  closedAt?: string;
}

export type AccountCategory = 'asset' | 'liability' | 'equity' | 'revenue' | 'cogs' | 'expense';
export type NormalBalance = 'debit' | 'credit';

export interface Account {
  id: string;
  code: string;
  name: string;
  category: AccountCategory;
  normalBalance: NormalBalance;
  isSystem: boolean;
  isActive: boolean;
}

export type PaymentChannelType = 'cash' | 'bank' | 'qris' | 'marketplace';

export interface PaymentChannel {
  id: string;
  name: string;
  type: PaymentChannelType;
  accountNumber: string;
  coaAccountCode: string;
  isActive: boolean;
}

export type ProductCategory = 'hijab' | 'cetak' | 'bahan';
export type ProductUnit = 'pcs' | 'lusin';

export interface ProductVariant {
  variantId: string;
  sku: string;
  colorMotif: string;
  currentStockPcs: number;
  avgCostPerPcs: number;
}

export interface Product {
  id: string;
  skuPrefix: string;
  name: string;
  category: ProductCategory;
  defaultUnit: ProductUnit;
  minStockPcs: number;
  sellingPricePcs: number;
  sellingPriceDozen: number;
  variants: ProductVariant[];
}

export type ContactType = 'customer' | 'vendor';
export type ContactTier = 'retail' | 'reseller' | 'maklon' | 'supplier';

export interface Contact {
  id: string;
  type: ContactType;
  name: string;
  phone: string;
  address: string;
  tier: ContactTier;
  paymentTermDays: number;
}

export type JournalEntryType = 'standard' | 'adjustment' | 'closing' | 'depreciation' | 'opname';
export type JournalSourceType =
  | 'sale'
  | 'purchase'
  | 'po_dp'
  | 'po_fulfill'
  | 'payment'
  | 'opname'
  | 'depreciation'
  | 'bank_recon'
  | 'equity'
  | 'manual';

export interface JournalLine {
  accountId: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  memo?: string;
}

export interface JournalEntry {
  id: string;
  entryNo: string;
  entryDate: string;
  periodCode: string;
  entryType: JournalEntryType;
  sourceType: JournalSourceType;
  sourceId?: string;
  description: string;
  status: 'posted';
  totalDebit: number;
  totalCredit: number;
  lines: JournalLine[];
  createdBy: string;
  approvedBy?: string;
  createdAt: string;
}

export type SalesOrderType = 'direct_sale' | 'pre_order';
export type SalesOrderStatus = 'draft' | 'dp_received' | 'fulfilled' | 'partially_paid' | 'paid' | 'cancelled';

export interface SalesOrderItem {
  productId: string;
  variantId: string;
  sku: string;
  name: string;
  qtyInput: number;
  unitInput: ProductUnit;
  qtyPcs: number;
  unitPricePcs: number;
  cogsPerPcs: number;
}

export interface SalesOrder {
  id: string;
  orderNo: string;
  orderDate: string;
  dueDate: string;
  customerId: string;
  customerName: string;
  orderType: SalesOrderType;
  status: SalesOrderStatus;
  items: SalesOrderItem[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  dpAmount: number;
  paidAmount: number;
  paymentChannelId: string;
}

export type PurchaseOrderStatus = 'unpaid' | 'partial' | 'paid';

export interface PurchaseOrderItem {
  productId?: string;
  variantId?: string;
  description: string;
  qtyPcs: number;
  unitCost: number;
  isRejectOrSample: boolean;
}

export interface PurchaseOrder {
  id: string;
  poNo: string;
  orderDate: string;
  dueDate: string;
  vendorId: string;
  vendorName: string;
  status: PurchaseOrderStatus;
  items: PurchaseOrderItem[];
  totalAmount: number;
  paidAmount: number;
  paymentChannelId?: string;
}

export interface ArApPayment {
  id: string;
  paymentNo: string;
  paymentDate: string;
  direction: 'receivable' | 'payable';
  referenceId: string;
  referenceNo: string;
  contactName: string;
  paymentChannelId: string;
  amount: number;
  journalEntryId: string;
}

export interface BankMutation {
  id: string;
  paymentChannelId: string;
  channelName: string;
  mutationDate: string;
  description: string;
  amount: number; // positive = inflow, negative = outflow
  adminFee: number;
  shippingAdjustment: number;
  isRefund: boolean;
  matchedJournalId?: string;
  status: 'unmatched' | 'matched';
}

export interface ProductionBatch {
  id: string;
  batchCode: string;
  productId: string;
  variantId: string;
  productName: string;
  sku: string;
  batchDate: string;
  qtyPcs: number;
  qtyDozens: number;
  fabricCost: number;
  inkSublimCost: number;
  cuttingCost: number;
  sewingCost: number;
  packagingCost: number;
  rejectSampleCost: number;
  totalNormalCogs: number;
  cogsPerPcs: number;
  cogsPerDozen: number;
}

export type StockMovementType =
  | 'in_purchase'
  | 'in_production'
  | 'out_sale'
  | 'out_reject_sample'
  | 'opname_adj';

export interface StockMovement {
  id: string;
  productId: string;
  variantId: string;
  sku: string;
  batchId?: string;
  movementDate: string;
  movementType: StockMovementType;
  qtyPcs: number;
  unitCost: number;
  referenceId: string;
  notes?: string;
}

export interface StockOpnameItem {
  productId: string;
  variantId: string;
  sku: string;
  productName: string;
  systemQtyPcs: number;
  actualQtyPcs: number;
  diffQtyPcs: number;
  unitCost: number;
  diffValue: number;
}

export interface StockOpname {
  id: string;
  opnameNo: string;
  opnameDate: string;
  periodCode: string;
  status: 'draft' | 'approved';
  items: StockOpnameItem[];
  totalDiffValue: number;
  createdBy: string;
  approvedBy?: string;
  journalEntryId?: string;
}

export type AssetCategory = 'mesin' | 'komputer' | 'rak' | 'peralatan';

export interface FixedAsset {
  id: string;
  assetCode: string;
  name: string;
  category: AssetCategory;
  acquisitionDate: string;
  acquisitionCost: number;
  salvageValue: number;
  usefulLifeMonths: number;
  monthlyDepreciation: number;
  accumulatedDepreciation: number;
  status: 'active' | 'disposed';
}

export interface AssetDepreciationLog {
  id: string;
  assetId: string;
  assetName: string;
  periodCode: string;
  depreciationAmount: number;
  journalEntryId: string;
  createdAt: string;
}
