import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useErp } from '@/store/ErpContext';
import { formatIDR, generateId, pcsToDozenLabel } from '@/lib/formatters';
import { Badge, Card } from '@/components/ui/Common';
import type { AccountCategory, ContactTier, ContactType, PaymentChannelType, ProductCategory } from '@/types/erp';

type MasterTab = 'sku' | 'coa' | 'contacts' | 'channels';

export const MasterDataPage: React.FC = () => {
  const { state, currentUser, addAccount, addProduct, addContact, addPaymentChannel } = useErp();
  const [tab, setTab] = useState<MasterTab>('sku');
  const [error, setError] = useState('');

  // SKU Form
  const [skuPrefix, setSkuPrefix] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState<ProductCategory>('hijab');
  const [colorMotif, setColorMotif] = useState('');
  const [pricePcs, setPricePcs] = useState(115000);
  const [minStock, setMinStock] = useState(24);

  // CoA Form
  const [accCode, setAccCode] = useState('');
  const [accName, setAccName] = useState('');
  const [accCat, setAccCat] = useState<AccountCategory>('expense');

  // Contact Form
  const [cntType, setCntType] = useState<ContactType>('customer');
  const [cntName, setCntName] = useState('');
  const [cntPhone, setCntPhone] = useState('');
  const [cntTier, setCntTier] = useState<ContactTier>('reseller');
  const [cntTerm, setCntTerm] = useState(14);

  // Channel Form
  const [chName, setChName] = useState('');
  const [chType, setChType] = useState<PaymentChannelType>('bank');
  const [chNo, setChNo] = useState('');

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const prefix = skuPrefix.trim().toUpperCase();
      addProduct({
        skuPrefix: prefix,
        name: prodName.trim(),
        category: prodCat,
        defaultUnit: prodCat === 'hijab' ? 'lusin' : 'pcs',
        minStockPcs: Number(minStock),
        sellingPricePcs: Number(pricePcs),
        sellingPriceDozen: Number(pricePcs) * 12,
        variants: [
          {
            variantId: generateId('var'),
            sku: `${prefix}-${colorMotif.slice(0, 3).toUpperCase()}`,
            colorMotif: colorMotif.trim(),
            currentStockPcs: 0,
            avgCostPerPcs: 0,
          },
        ],
      });
      setSkuPrefix('');
      setProdName('');
      setColorMotif('');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const normalBalance =
        accCat === 'asset' || accCat === 'cogs' || accCat === 'expense' ? 'debit' : 'credit';
      addAccount({
        code: accCode.trim(),
        name: accName.trim(),
        category: accCat,
        normalBalance,
        isSystem: false,
        isActive: true,
      });
      setAccCode('');
      setAccName('');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    addContact({
      type: cntType,
      name: cntName.trim(),
      phone: cntPhone.trim(),
      address: '-',
      tier: cntTier,
      paymentTermDays: Number(cntTerm),
    });
    setCntName('');
    setCntPhone('');
  };

  const handleAddChannel = (e: React.FormEvent) => {
    e.preventDefault();
    addPaymentChannel({
      name: chName.trim(),
      type: chType,
      accountNumber: chNo.trim() || '-',
      coaAccountCode: chType === 'cash' ? '1101' : '1102',
      isActive: true,
    });
    setChName('');
    setChNo('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Master Data & Chart of Accounts (CoA)</h2>
        <p className="text-sm text-slate-500">
          Kelola SKU (pcs & lusin), varian warna/motif, vendor & reseller, rekening/QRIS, serta CoA.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {(
          [
            ['sku', 'SKU & Varian'],
            ['coa', 'Chart of Accounts (CoA)'],
            ['contacts', 'Pelanggan & Vendor'],
            ['channels', 'Bank / QRIS / Marketplace'],
          ] as [MasterTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === id
                ? 'bg-teal-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'sku' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Daftar SKU & Varian" className="lg:col-span-2">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3">Produk & Varian</th>
                    <th className="py-2 pr-3 text-right">Harga/Pcs</th>
                    <th className="py-2 pr-3 text-right">Harga/Lusin</th>
                    <th className="py-2 text-right">Stok</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.products.flatMap((p) =>
                    p.variants.map((v) => (
                      <tr key={v.variantId}>
                        <td className="py-2.5 pr-3 font-mono text-xs">{v.sku}</td>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-slate-800">{p.name}</div>
                          <div className="text-xs text-slate-500">Varian: {v.colorMotif}</div>
                        </td>
                        <td className="py-2.5 pr-3 text-right">{formatIDR(p.sellingPricePcs)}</td>
                        <td className="py-2.5 pr-3 text-right">{formatIDR(p.sellingPriceDozen)}</td>
                        <td className="py-2.5 text-right">
                          <Badge variant={v.currentStockPcs <= p.minStockPcs ? 'warning' : 'success'}>
                            {pcsToDozenLabel(v.currentStockPcs)}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Tambah SKU Baru">
            <form onSubmit={handleAddProduct} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Prefix SKU</label>
                <input
                  required
                  value={skuPrefix}
                  onChange={(e) => setSkuPrefix(e.target.value)}
                  placeholder="cth: HJ-SILK"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nama Produk</label>
                <input
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="cth: Pashmina Silk Premium"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kategori</label>
                  <select
                    value={prodCat}
                    onChange={(e) => setProdCat(e.target.value as ProductCategory)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="hijab">Hijab</option>
                    <option value="cetak">Produk Cetak</option>
                    <option value="bahan">Bahan Baku</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Warna / Motif</label>
                  <input
                    required
                    value={colorMotif}
                    onChange={(e) => setColorMotif(e.target.value)}
                    placeholder="cth: Ivory"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Harga Jual / Pcs</label>
                  <input
                    type="number"
                    required
                    value={pricePcs}
                    onChange={(e) => setPricePcs(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Min. Stok (Pcs)</label>
                  <input
                    type="number"
                    required
                    value={minStock}
                    onChange={(e) => setMinStock(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white py-2 rounded-lg font-medium"
              >
                <Plus className="w-4 h-4" /> Simpan SKU
              </button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'coa' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Chart of Accounts (CoA)" className="lg:col-span-2">
            <div className="overflow-x-auto max-h-[520px]">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">Kode</th>
                    <th className="py-2 pr-3">Nama Akun</th>
                    <th className="py-2 pr-3">Kategori</th>
                    <th className="py-2">Saldo Normal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.accounts.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2 pr-3 font-mono text-xs font-semibold">{a.code}</td>
                      <td className="py-2 pr-3 text-slate-800">{a.name}</td>
                      <td className="py-2 pr-3">
                        <Badge>{a.category}</Badge>
                      </td>
                      <td className="py-2 text-xs uppercase text-slate-600">{a.normalBalance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Tambah Akun CoA" subtitle="Khusus Owner">
            {currentUser.role !== 'owner' ? (
              <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg">
                Hanya Owner yang dapat menambah atau mengubah Chart of Accounts.
              </p>
            ) : (
              <form onSubmit={handleAddAccount} className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kode Akun</label>
                  <input
                    required
                    value={accCode}
                    onChange={(e) => setAccCode(e.target.value)}
                    placeholder="cth: 6107"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nama Akun</label>
                  <input
                    required
                    value={accName}
                    onChange={(e) => setAccName(e.target.value)}
                    placeholder="cth: Beban Promosi & Iklan"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kategori</label>
                  <select
                    value={accCat}
                    onChange={(e) => setAccCat(e.target.value as AccountCategory)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="asset">Asset (Aset)</option>
                    <option value="liability">Liability (Liabilitas)</option>
                    <option value="equity">Equity (Ekuitas)</option>
                    <option value="revenue">Revenue (Pendapatan)</option>
                    <option value="cogs">COGS (HPP)</option>
                    <option value="expense">Expense (Beban)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white py-2 rounded-lg font-medium"
                >
                  Tambah Akun
                </button>
              </form>
            )}
          </Card>
        </div>
      )}

      {tab === 'contacts' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Daftar Pelanggan & Vendor" className="lg:col-span-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-3">Nama</th>
                  <th className="py-2 pr-3">Tipe</th>
                  <th className="py-2 pr-3">Tier</th>
                  <th className="py-2 pr-3">Telepon</th>
                  <th className="py-2 text-right">Termin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.contacts.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{c.name}</td>
                    <td className="py-2.5 pr-3">
                      <Badge variant={c.type === 'customer' ? 'info' : 'warning'}>
                        {c.type === 'customer' ? 'Pelanggan' : 'Vendor'}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-xs uppercase text-slate-600">{c.tier}</td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">{c.phone}</td>
                    <td className="py-2.5 text-right text-xs">{c.paymentTermDays} hari</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card title="Tambah Kontak">
            <form onSubmit={handleAddContact} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Jenis</label>
                <select
                  value={cntType}
                  onChange={(e) => setCntType(e.target.value as ContactType)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="customer">Pelanggan / Reseller</option>
                  <option value="vendor">Vendor Kain / Maklon / Offset</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nama</label>
                <input
                  required
                  value={cntName}
                  onChange={(e) => setCntName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Telepon</label>
                <input
                  value={cntPhone}
                  onChange={(e) => setCntPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tier</label>
                  <select
                    value={cntTier}
                    onChange={(e) => setCntTier(e.target.value as ContactTier)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="reseller">Reseller</option>
                    <option value="retail">Retail</option>
                    <option value="supplier">Supplier</option>
                    <option value="maklon">Maklon/Offset</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Termin (Hari)</label>
                  <input
                    type="number"
                    value={cntTerm}
                    onChange={(e) => setCntTerm(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-teal-600 hover:bg-teal-700 text-white py-2 rounded-lg font-medium"
              >
                Simpan Kontak
              </button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'channels' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Rekening Bank, QRIS & Marketplace" className="lg:col-span-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-3">Nama Kanal</th>
                  <th className="py-2 pr-3">Tipe</th>
                  <th className="py-2 pr-3">No. Rekening / ID</th>
                  <th className="py-2">Akun CoA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.paymentChannels.map((ch) => (
                  <tr key={ch.id}>
                    <td className="py-2.5 pr-3 font-medium">{ch.name}</td>
                    <td className="py-2.5 pr-3">
                      <Badge>{ch.type}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs">{ch.accountNumber}</td>
                    <td className="py-2.5 font-mono text-xs">{ch.coaAccountCode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card title="Tambah Kanal Pembayaran">
            <form onSubmit={handleAddChannel} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nama Kanal</label>
                <input
                  required
                  value={chName}
                  onChange={(e) => setChName(e.target.value)}
                  placeholder="cth: Bank Mandiri"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tipe</label>
                <select
                  value={chType}
                  onChange={(e) => setChType(e.target.value as PaymentChannelType)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="bank">Bank</option>
                  <option value="qris">QRIS</option>
                  <option value="marketplace">Marketplace</option>
                  <option value="cash">Kas Tunai</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">No. Rekening / ID</label>
                <input
                  value={chNo}
                  onChange={(e) => setChNo(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-teal-600 hover:bg-teal-700 text-white py-2 rounded-lg font-medium"
              >
                Simpan Kanal
              </button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
