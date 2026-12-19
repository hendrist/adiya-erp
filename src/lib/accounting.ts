import type {
  Account,
  JournalEntry,
  JournalEntryType,
  JournalLine,
  JournalSourceType,
} from '@/types/erp';
import { generateId } from './formatters';

export function validateJournalBalance(lines: JournalLine[]): {
  valid: boolean;
  totalDebit: number;
  totalCredit: number;
  error?: string;
} {
  if (!lines || lines.length < 2) {
    return {
      valid: false,
      totalDebit: 0,
      totalCredit: 0,
      error: 'Jurnal harus memiliki minimal 2 baris (debit dan kredit).',
    };
  }

  let totalDebit = 0;
  let totalCredit = 0;

  for (const line of lines) {
    const d = Number(line.debit) || 0;
    const c = Number(line.credit) || 0;
    if (d < 0 || c < 0) {
      return {
        valid: false,
        totalDebit,
        totalCredit,
        error: 'Nominal debit atau kredit tidak boleh negatif.',
      };
    }
    if (d > 0 && c > 0) {
      return {
        valid: false,
        totalDebit,
        totalCredit,
        error: `Baris akun ${line.accountCode} tidak boleh mengisi debit dan kredit sekaligus.`,
      };
    }
    if (d === 0 && c === 0) {
      return {
        valid: false,
        totalDebit,
        totalCredit,
        error: `Baris akun ${line.accountCode} harus memiliki nilai debit atau kredit > 0.`,
      };
    }
    totalDebit += d;
    totalCredit += c;
  }

  const roundedDebit = Math.round(totalDebit);
  const roundedCredit = Math.round(totalCredit);

  if (roundedDebit <= 0 || roundedDebit !== roundedCredit) {
    return {
      valid: false,
      totalDebit: roundedDebit,
      totalCredit: roundedCredit,
      error: `Jurnal tidak seimbang! Total Debit (${roundedDebit.toLocaleString('id-ID')}) != Total Kredit (${roundedCredit.toLocaleString('id-ID')}).`,
    };
  }

  return {
    valid: true,
    totalDebit: roundedDebit,
    totalCredit: roundedCredit,
  };
}

export function buildJournalEntry(params: {
  entryNo: string;
  entryDate: string;
  periodCode: string;
  entryType: JournalEntryType;
  sourceType: JournalSourceType;
  sourceId?: string;
  description: string;
  lines: JournalLine[];
  createdBy: string;
  approvedBy?: string;
}): JournalEntry {
  const check = validateJournalBalance(params.lines);
  if (!check.valid) {
    throw new Error(check.error);
  }

  return {
    id: generateId('jrn'),
    entryNo: params.entryNo,
    entryDate: params.entryDate,
    periodCode: params.periodCode,
    entryType: params.entryType,
    sourceType: params.sourceType,
    sourceId: params.sourceId,
    description: params.description,
    status: 'posted',
    totalDebit: check.totalDebit,
    totalCredit: check.totalCredit,
    lines: params.lines.map((l) => ({
      ...l,
      debit: Math.round(l.debit),
      credit: Math.round(l.credit),
    })),
    createdBy: params.createdBy,
    approvedBy: params.approvedBy,
    createdAt: new Date().toISOString(),
  };
}

export interface AccountBalance {
  account: Account;
  totalDebit: number;
  totalCredit: number;
  netBalance: number; // positive in normal balance direction
}

export function calculateAccountBalances(
  accounts: Account[],
  entries: JournalEntry[],
  periodCode?: string
): AccountBalance[] {
  const filtered = periodCode
    ? entries.filter((e) => e.periodCode === periodCode)
    : entries;

  const map = new Map<string, { debit: number; credit: number }>();
  for (const acc of accounts) {
    map.set(acc.code, { debit: 0, credit: 0 });
  }

  for (const entry of filtered) {
    for (const line of entry.lines) {
      const curr = map.get(line.accountCode) ?? { debit: 0, credit: 0 };
      curr.debit += line.debit;
      curr.credit += line.credit;
      map.set(line.accountCode, curr);
    }
  }

  return accounts.map((account) => {
    const totals = map.get(account.code) ?? { debit: 0, credit: 0 };
    const netBalance =
      account.normalBalance === 'debit'
        ? totals.debit - totals.credit
        : totals.credit - totals.debit;
    return {
      account,
      totalDebit: totals.debit,
      totalCredit: totals.credit,
      netBalance,
    };
  });
}

export interface WorksheetRow {
  account: Account;
  unadjustedDebit: number;
  unadjustedCredit: number;
  adjDebit: number;
  adjCredit: number;
  adjustedDebit: number;
  adjustedCredit: number;
  incomeDebit: number;
  incomeCredit: number;
  balanceDebit: number;
  balanceCredit: number;
}

export function calculateWorksheet(
  accounts: Account[],
  entries: JournalEntry[],
  periodCode?: string
): WorksheetRow[] {
  const filtered = periodCode
    ? entries.filter((e) => e.periodCode === periodCode)
    : entries;

  const unadjMap = new Map<string, { d: number; c: number }>();
  const adjMap = new Map<string, { d: number; c: number }>();

  for (const entry of filtered) {
    const isAdj =
      entry.entryType === 'adjustment' ||
      entry.entryType === 'depreciation' ||
      entry.entryType === 'opname';
    const target = isAdj ? adjMap : unadjMap;
    for (const line of entry.lines) {
      const prev = target.get(line.accountCode) ?? { d: 0, c: 0 };
      prev.d += line.debit;
      prev.c += line.credit;
      target.set(line.accountCode, prev);
    }
  }

  return accounts
    .map((account) => {
      const u = unadjMap.get(account.code) ?? { d: 0, c: 0 };
      const a = adjMap.get(account.code) ?? { d: 0, c: 0 };

      const uNet = u.d - u.c;
      const unadjustedDebit = uNet > 0 ? uNet : 0;
      const unadjustedCredit = uNet < 0 ? Math.abs(uNet) : 0;

      const adjDebit = a.d;
      const adjCredit = a.c;

      const totalNet = u.d + a.d - (u.c + a.c);
      const adjustedDebit = totalNet > 0 ? totalNet : 0;
      const adjustedCredit = totalNet < 0 ? Math.abs(totalNet) : 0;

      const isIncomeStmt =
        account.category === 'revenue' ||
        account.category === 'cogs' ||
        account.category === 'expense';

      return {
        account,
        unadjustedDebit,
        unadjustedCredit,
        adjDebit,
        adjCredit,
        adjustedDebit,
        adjustedCredit,
        incomeDebit: isIncomeStmt ? adjustedDebit : 0,
        incomeCredit: isIncomeStmt ? adjustedCredit : 0,
        balanceDebit: !isIncomeStmt ? adjustedDebit : 0,
        balanceCredit: !isIncomeStmt ? adjustedCredit : 0,
      };
    })
    .filter(
      (r) =>
        r.unadjustedDebit > 0 ||
        r.unadjustedCredit > 0 ||
        r.adjDebit > 0 ||
        r.adjCredit > 0
    );
}

export interface FinancialStatements {
  revenue: {
    grossSales: number;
    returnsAndDiscounts: number;
    netSales: number;
  };
  cogs: {
    normalCogs: number;
    rejectAndSample: number;
    totalCogs: number;
  };
  grossProfit: number;
  operatingExpenses: { code: string; name: string; amount: number }[];
  totalOperatingExpenses: number;
  netProfit: number;
  balanceSheet: {
    assets: { code: string; name: string; amount: number }[];
    totalAssets: number;
    liabilities: { code: string; name: string; amount: number }[];
    totalLiabilities: number;
    equities: { code: string; name: string; amount: number }[];
    totalEquity: number;
    totalLiabilitiesAndEquity: number;
  };
  cashFlow: {
    operatingInflow: number;
    operatingOutflow: number;
    netOperating: number;
    investing: number;
    financing: number;
    netCashChange: number;
    endingCashBalance: number;
  };
  taxUmkm: {
    grossMonthlyTurnover: number;
    pphFinalRate: number;
    estimatedPphFinal: number;
  };
}

export function calculateFinancialStatements(
  accounts: Account[],
  entries: JournalEntry[],
  periodCode?: string
): FinancialStatements {
  const balances = calculateAccountBalances(accounts, entries, periodCode);
  const byCode = new Map(balances.map((b) => [b.account.code, b]));

  const grossSales = byCode.get('4101')?.netBalance ?? 0;
  // 4102 (Retur & Diskon) is contra-revenue (debit balance reduces revenue)
  const retAcc = byCode.get('4102');
  const returnsAndDiscounts = retAcc ? retAcc.totalDebit - retAcc.totalCredit : 0;
  const netSales = grossSales - returnsAndDiscounts;

  const normalCogs = byCode.get('5101')?.netBalance ?? 0;
  const rejectAndSample = byCode.get('5102')?.netBalance ?? 0;
  const totalCogs = normalCogs + rejectAndSample;
  const grossProfit = netSales - totalCogs;

  const operatingExpenses = balances
    .filter((b) => b.account.category === 'expense' && b.netBalance !== 0)
    .map((b) => ({
      code: b.account.code,
      name: b.account.name,
      amount: b.netBalance,
    }));
  const totalOperatingExpenses = operatingExpenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = grossProfit - totalOperatingExpenses;

  const assets = balances
    .filter((b) => b.account.category === 'asset' && (b.totalDebit !== 0 || b.totalCredit !== 0))
    .map((b) => ({
      code: b.account.code,
      name: b.account.name,
      // Contra-asset 1202 (Akumulasi Penyusutan) has credit normal balance
      amount: b.account.normalBalance === 'debit' ? b.netBalance : -b.netBalance,
    }));
  const totalAssets = assets.reduce((s, a) => s + a.amount, 0);

  const liabilities = balances
    .filter((b) => b.account.category === 'liability' && b.netBalance !== 0)
    .map((b) => ({
      code: b.account.code,
      name: b.account.name,
      amount: b.netBalance,
    }));
  const totalLiabilities = liabilities.reduce((s, l) => s + l.amount, 0);

  const equities = balances
    .filter((b) => b.account.category === 'equity' && (b.totalDebit !== 0 || b.totalCredit !== 0))
    .map((b) => ({
      code: b.account.code,
      name: b.account.name,
      amount: b.account.code === '3102' ? -(b.totalDebit - b.totalCredit) : b.netBalance,
    }));

  // Add current period Net Profit into Equity presentation
  const equityWithProfit = [
    ...equities,
    { code: '3999', name: 'Laba (Rugi) Periode Berjalan', amount: netProfit },
  ];
  const totalEquity = equityWithProfit.reduce((s, e) => s + e.amount, 0);

  // Cash Flow from Cash & Bank lines (1101 & 1102)
  const filteredEntries = periodCode
    ? entries.filter((e) => e.periodCode === periodCode)
    : entries;

  let operatingInflow = 0;
  let operatingOutflow = 0;
  let investing = 0;
  let financing = 0;

  for (const entry of filteredEntries) {
    const cashLines = entry.lines.filter(
      (l) => l.accountCode === '1101' || l.accountCode === '1102'
    );
    if (cashLines.length === 0) continue;

    const netCash = cashLines.reduce((s, l) => s + l.debit - l.credit, 0);
    const hasAssetPurchase = entry.lines.some((l) => l.accountCode === '1201');
    const hasEquity = entry.lines.some(
      (l) => l.accountCode === '3101' || l.accountCode === '3102'
    );

    if (hasAssetPurchase) {
      investing += netCash;
    } else if (hasEquity) {
      financing += netCash;
    } else {
      if (netCash >= 0) operatingInflow += netCash;
      else operatingOutflow += Math.abs(netCash);
    }
  }

  const netOperating = operatingInflow - operatingOutflow;
  const netCashChange = netOperating + investing + financing;
  const endingCashBalance =
    (byCode.get('1101')?.netBalance ?? 0) + (byCode.get('1102')?.netBalance ?? 0);

  return {
    revenue: {
      grossSales,
      returnsAndDiscounts,
      netSales,
    },
    cogs: {
      normalCogs,
      rejectAndSample,
      totalCogs,
    },
    grossProfit,
    operatingExpenses,
    totalOperatingExpenses,
    netProfit,
    balanceSheet: {
      assets,
      totalAssets,
      liabilities,
      totalLiabilities,
      equities: equityWithProfit,
      totalEquity,
      totalLiabilitiesAndEquity: totalLiabilities + totalEquity,
    },
    cashFlow: {
      operatingInflow,
      operatingOutflow,
      netOperating,
      investing,
      financing,
      netCashChange,
      endingCashBalance,
    },
    taxUmkm: {
      grossMonthlyTurnover: grossSales,
      pphFinalRate: 0.005, // PPh Final UMKM 0,5% (PP 23/2018 / PP 55/2022)
      estimatedPphFinal: Math.round(grossSales * 0.005),
    },
  };
}
