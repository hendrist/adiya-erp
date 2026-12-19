import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { calculateAccountBalances, calculateWorksheet, validateJournalBalance } from '@/lib/accounting';
import { formatDateID, formatIDR } from '@/lib/formatters';
import { Badge, Card } from '@/components/ui/Common';
import type { JournalEntryType, JournalLine } from '@/types/erp';

export const LedgerPage: React.FC = () => {
  const { state, currentUser, activePeriod, isPeriodClosed, postManualJournal } = useErp();
  const [tab, setTab] = useState<'ledger' | 'worksheet' | 'manual'>('ledger');
  const [selectedAccCode, setSelectedAccCode] = useState<string>('ALL');

  // Manual / Adjustment Journal Form
  const [entryDate, setEntryDate] = useState('2026-12-31');
  const [entryType, setEntryType] = useState<JournalEntryType>('adjustment');
  const [description, setDescription] = useState('');
  const [lines, setLines] = useState<JournalLine[]>([
    {
      accountId: state.accounts[0]?.id ?? '',
      accountCode: state.accounts[0]?.code ?? '1101',
      accountName: state.accounts[0]?.name ?? 'Kas Tunai',
      debit: 0,
      credit: 0,
    },
    {
      accountId: state.accounts[1]?.id ?? '',
      accountCode: state.accounts[1]?.code ?? '1102',
      accountName: state.accounts[1]?.name ?? 'Bank BCA',
      debit: 0,
      credit: 0,
    },
  ]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const balances = calculateAccountBalances(state.accounts, state.journalEntries, activePeriod.periodCode);
  const worksheet = calculateWorksheet(state.accounts, state.journalEntries, activePeriod.periodCode);
  const balanceCheck = validateJournalBalance(lines);

  const handleLineAccountChange = (idx: number, code: string) => {
    const acc = state.accounts.find((a) => a.code === code);
    if (!acc) return;
    setLines((prev) =>
      prev.map((l, i) =>
        i === idx ? { ...l, accountId: acc.id, accountCode: acc.code, accountName: acc.name } : l
      )
    );
  };

  const handlePostManual = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      postManualJournal({
        entryDate,
        entryType,
        description,
        lines,
      });
      setDescription('');
      setMessage('Jurnal berhasil diposting ke Buku Besar!');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const filteredEntries =
    selectedAccCode === 'ALL'
      ? state.journalEntries
      : state.journalEntries.filter((e) => e.lines.some((l) => l.accountCode === selectedAccCode));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Buku Besar, Jurnal Penyesuaian & Neraca Lajur</h2>
        <p className="text-sm text-slate-500">
          Rekapitulasi saldo per akun, input jurnal penyesuaian/prive (Owner), dan Neraca Lajur 5 kolom.
        </p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{message}</div>}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('ledger')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'ledger' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Buku Besar & Jurnal
        </button>
        <button
          onClick={() => setTab('worksheet')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'worksheet' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Neraca Lajur (Worksheet)
        </button>
        <button
          onClick={() => setTab('manual')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'manual' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Input Jurnal Penyesuaian / Prive
        </button>
      </div>

      {tab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Rekapitulasi Saldo Akun">
            <div className="space-y-1 max-h-[540px] overflow-y-auto">
              <button
                onClick={() => setSelectedAccCode('ALL')}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex justify-between ${
                  selectedAccCode === 'ALL' ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'hover:bg-slate-50'
                }`}
              >
                <span>Semua Akun</span>
                <span>{state.journalEntries.length} Jurnal</span>
              </button>
              {balances.map((b) => (
                <button
                  key={b.account.id}
                  onClick={() => setSelectedAccCode(b.account.code)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs flex justify-between items-center ${
                    selectedAccCode === b.account.code
                      ? 'bg-teal-50 text-teal-800 border border-teal-200'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate pr-2">
                    <strong className="font-mono">{b.account.code}</strong> {b.account.name}
                  </span>
                  <span className="font-semibold shrink-0">{formatIDR(b.netBalance)}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card title="Daftar Jurnal Kronologis" className="lg:col-span-2">
            <div className="space-y-4 max-h-[540px] overflow-y-auto pr-1">
              {filteredEntries.map((j) => (
                <div key={j.id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-800">{j.entryNo}</span>
                      <span className="text-xs text-slate-500 ml-2">{formatDateID(j.entryDate)}</span>
                    </div>
                    <Badge variant={j.entryType === 'standard' ? 'default' : 'info'}>{j.entryType}</Badge>
                  </div>
                  <p className="text-xs font-medium text-slate-700">{j.description}</p>
                  <table className="w-full text-xs bg-white rounded border border-slate-200">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500 text-left">
                        <th className="py-1.5 px-2.5">Akun</th>
                        <th className="py-1.5 px-2.5 text-right">Debit</th>
                        <th className="py-1.5 px-2.5 text-right">Kredit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {j.lines.map((l, idx) => (
                        <tr key={idx}>
                          <td className="py-1.5 px-2.5">
                            <span className="font-mono text-slate-500 mr-1">{l.accountCode}</span>
                            {l.accountName}
                          </td>
                          <td className="py-1.5 px-2.5 text-right">{l.debit > 0 ? formatIDR(l.debit) : '-'}</td>
                          <td className="py-1.5 px-2.5 text-right">{l.credit > 0 ? formatIDR(l.credit) : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'worksheet' && (
        <Card title={`Neraca Lajur (Worksheet) — ${activePeriod.label}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-300 text-slate-600 bg-slate-50">
                  <th rowSpan={2} className="py-2 px-2 text-left">Akun</th>
                  <th colSpan={2} className="py-1 px-2 text-center border-l border-slate-200">Neraca Saldo Awal</th>
                  <th colSpan={2} className="py-1 px-2 text-center border-l border-slate-200">Penyesuaian</th>
                  <th colSpan={2} className="py-1 px-2 text-center border-l border-slate-200">NS Disesuaikan</th>
                  <th colSpan={2} className="py-1 px-2 text-center border-l border-slate-200">Laba Rugi</th>
                  <th colSpan={2} className="py-1 px-2 text-center border-l border-slate-200">Neraca</th>
                </tr>
                <tr className="border-b border-slate-300 text-slate-500 bg-slate-50">
                  <th className="py-1 px-2 text-right border-l border-slate-200">D</th>
                  <th className="py-1 px-2 text-right">K</th>
                  <th className="py-1 px-2 text-right border-l border-slate-200">D</th>
                  <th className="py-1 px-2 text-right">K</th>
                  <th className="py-1 px-2 text-right border-l border-slate-200">D</th>
                  <th className="py-1 px-2 text-right">K</th>
                  <th className="py-1 px-2 text-right border-l border-slate-200">D</th>
                  <th className="py-1 px-2 text-right">K</th>
                  <th className="py-1 px-2 text-right border-l border-slate-200">D</th>
                  <th className="py-1 px-2 text-right">K</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {worksheet.map((r) => (
                  <tr key={r.account.id} className="hover:bg-slate-50">
                    <td className="py-2 px-2 font-medium whitespace-nowrap">
                      <span className="font-mono text-slate-500 mr-1">{r.account.code}</span>
                      {r.account.name}
                    </td>
                    <td className="py-2 px-2 text-right border-l border-slate-100">{r.unadjustedDebit ? formatIDR(r.unadjustedDebit) : '-'}</td>
                    <td className="py-2 px-2 text-right">{r.unadjustedCredit ? formatIDR(r.unadjustedCredit) : '-'}</td>
                    <td className="py-2 px-2 text-right border-l border-slate-100">{r.adjDebit ? formatIDR(r.adjDebit) : '-'}</td>
                    <td className="py-2 px-2 text-right">{r.adjCredit ? formatIDR(r.adjCredit) : '-'}</td>
                    <td className="py-2 px-2 text-right border-l border-slate-100">{r.adjustedDebit ? formatIDR(r.adjustedDebit) : '-'}</td>
                    <td className="py-2 px-2 text-right">{r.adjustedCredit ? formatIDR(r.adjustedCredit) : '-'}</td>
                    <td className="py-2 px-2 text-right border-l border-slate-100">{r.incomeDebit ? formatIDR(r.incomeDebit) : '-'}</td>
                    <td className="py-2 px-2 text-right">{r.incomeCredit ? formatIDR(r.incomeCredit) : '-'}</td>
                    <td className="py-2 px-2 text-right border-l border-slate-100">{r.balanceDebit ? formatIDR(r.balanceDebit) : '-'}</td>
                    <td className="py-2 px-2 text-right">{r.balanceCredit ? formatIDR(r.balanceCredit) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'manual' && (
        <Card title="Input Jurnal Penyesuaian / Prive / Manual" subtitle="Validasi otomatis: Total Debit wajib sama dengan Total Kredit">
          {currentUser.role !== 'owner' && entryType !== 'standard' ? (
            <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg">
              Hanya Owner yang dapat memposting Jurnal Penyesuaian akhir bulan.
            </p>
          ) : null}
          <form onSubmit={handlePostManual} className="space-y-4 text-sm">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tipe Jurnal</label>
                <select value={entryType} onChange={(e) => setEntryType(e.target.value as JournalEntryType)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                  <option value="adjustment">Jurnal Penyesuaian (Owner)</option>
                  <option value="standard">Jurnal Umum / Prive</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Keterangan</label>
                <input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="cth: Prive Pemilik / Penyesuaian Listrik" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </div>
            </div>

            <div className="space-y-2">
              {lines.map((l, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-5">
                    <select value={l.accountCode} onChange={(e) => handleLineAccountChange(idx, e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs">
                      {state.accounts.map((a) => (
                        <option key={a.id} value={a.code}>{a.code} — {a.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-3">
                    <input
                      type="number"
                      min={0}
                      placeholder="Debit"
                      value={l.debit}
                      onChange={(e) => setLines((prev) => prev.map((x, i) => (i === idx ? { ...x, debit: Number(e.target.value), credit: 0 } : x)))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right text-xs"
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="number"
                      min={0}
                      placeholder="Kredit"
                      value={l.credit}
                      onChange={(e) => setLines((prev) => prev.map((x, i) => (i === idx ? { ...x, credit: Number(e.target.value), debit: 0 } : x)))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right text-xs"
                    />
                  </div>
                  <div className="col-span-1 text-right">
                    {lines.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    {
                      accountId: state.accounts[0]?.id ?? '',
                      accountCode: state.accounts[0]?.code ?? '1101',
                      accountName: state.accounts[0]?.name ?? 'Kas Tunai',
                      debit: 0,
                      credit: 0,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Baris Akun
              </button>
            </div>

            <div className={`p-3 rounded-lg border text-xs flex justify-between items-center ${balanceCheck.valid ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
              <span>{balanceCheck.valid ? 'Jurnal Seimbang (Siap Posting)' : balanceCheck.error}</span>
              <span className="font-semibold">
                Debit: {formatIDR(balanceCheck.totalDebit)} | Kredit: {formatIDR(balanceCheck.totalCredit)}
              </span>
            </div>

            <button
              type="submit"
              disabled={isPeriodClosed || !balanceCheck.valid}
              className="px-5 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-medium"
            >
              Posting Jurnal
            </button>
          </form>
        </Card>
      )}
    </div>
  );
};
