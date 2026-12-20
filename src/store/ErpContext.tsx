import React, { createContext, useContext, useEffect, useState } from 'react';
import { initializeApp, getApps, deleteApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, firebaseConfig, isFirebaseConfigured } from '@/lib/firebase';
import { buildJournalEntry } from '@/lib/accounting';
import { createEmptyState, createInitialSeedState, type ErpDatabaseState } from '@/lib/seed';
import { generateId, toPcs } from '@/lib/formatters';
import type {
  Account,
  AccountingPeriod,
  BankMutation,
  Contact,
  FixedAsset,
  JournalEntry,
  JournalEntryType,
  JournalLine,
  LocalAuthUser,
  PaymentChannel,
  Product,
  ProductionBatch,
  ProductUnit,
  PurchaseOrder,
  SalesOrder,
  StockOpname,
  UserProfile,
  UserRole,
} from '@/types/erp';

const STORAGE_KEY = 'adiya_erp_state_v2';
const USERS_STORAGE_KEY = 'adiya_erp_users_v1';
const SESSION_STORAGE_KEY = 'adiya_erp_session_uid_v1';

const DEFAULT_LOCAL_USERS: LocalAuthUser[] = [
  {
    uid: 'su_adiya_01',
    email: 'owner@adiya.id',
    fullName: 'Super User Adiya Store',
    role: 'super_user',
    isActive: true,
    password: 'AdiyaOwner2026!',
    createdAt: '2026-12-01T00:00:00Z',
  },
];

interface ErpContextValue {
  state: ErpDatabaseState;
  currentUser: UserProfile | null;
  authLoading: boolean;
  isFirebaseMode: boolean;
  isOwnerOrSuper: boolean;
  isSuperUser: boolean;
  usersList: UserProfile[];
  activePeriod: AccountingPeriod;
  isPeriodClosed: boolean;
  // Auth & User Management
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  createUser: (params: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
  }) => Promise<void>;
  toggleUserActive: (uid: string) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole) => Promise<void>;
  // Data lifecycle (Super User)
  clearAllData: () => void;
  loadSimulationData: () => void;
  // Master Data
  addAccount: (acc: Omit<Account, 'id'>) => void;
  addProduct: (prod: Omit<Product, 'id'>) => void;
  addContact: (contact: Omit<Contact, 'id'>) => void;
  addPaymentChannel: (ch: Omit<PaymentChannel, 'id'>) => void;
  // Sales & PO/DP
  createSalesOrder: (params: {
    orderDate: string;
    dueDate: string;
    customerId: string;
    orderType: 'direct_sale' | 'pre_order';
    variantId: string;
    qtyInput: number;
    unitInput: ProductUnit;
    unitPricePcs: number;
    discountAmount: number;
    shippingFee: number;
    dpAmount: number;
    isCashPaid: boolean;
    paymentChannelId: string;
  }) => void;
  fulfillPreOrder: (orderId: string) => void;
  // Purchases & Reject/Sample
  createPurchaseOrder: (params: {
    orderDate: string;
    dueDate: string;
    vendorId: string;
    description: string;
    variantId?: string;
    qtyPcs: number;
    unitCost: number;
    isRejectOrSample: boolean;
    isPaidNow: boolean;
    paymentChannelId: string;
  }) => void;
  // AR/AP Payments
  recordArApPayment: (params: {
    paymentDate: string;
    direction: 'receivable' | 'payable';
    referenceId: string;
    paymentChannelId: string;
    amount: number;
  }) => void;
  // Bank Reconciliation
  addBankMutation: (mut: Omit<BankMutation, 'id' | 'status'>) => void;
  reconcileMutation: (mutationId: string) => void;
  // Inventory & Production Batch
  createProductionBatch: (params: {
    batchDate: string;
    variantId: string;
    qtyPcs: number;
    fabricCost: number;
    inkSublimCost: number;
    cuttingCost: number;
    sewingCost: number;
    packagingCost: number;
    rejectSampleCost: number;
  }) => void;
  createStockOpnameDraft: (opnameDate: string, actualMap: Record<string, number>) => void;
  approveStockOpname: (opnameId: string) => void;
  // Fixed Assets & Depreciation
  addFixedAsset: (
    asset: Omit<FixedAsset, 'id' | 'monthlyDepreciation' | 'accumulatedDepreciation' | 'status'>
  ) => void;
  runMonthlyDepreciation: () => void;
  // Ledger & Period Closing
  postManualJournal: (params: {
    entryDate: string;
    entryType: JournalEntryType;
    description: string;
    lines: JournalLine[];
  }) => void;
  closeActivePeriod: () => void;
  reopenActivePeriod: () => void;
}

const ErpContext = createContext<ErpContextValue | null>(null);

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ErpDatabaseState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as ErpDatabaseState;
    } catch {
      // ignore corrupted local storage
    }
    return createEmptyState();
  });

  const [localUsers, setLocalUsers] = useState<LocalAuthUser[]>(() => {
    try {
      const saved = localStorage.getItem(USERS_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as LocalAuthUser[];
    } catch {
      // ignore
    }
    return DEFAULT_LOCAL_USERS;
  });

  const [localSessionUid, setLocalSessionUid] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [firebaseUser, setFirebaseUser] = useState<UserProfile | null>(null);
  const [firebaseUsersList, setFirebaseUsersList] = useState<UserProfile[]>([]);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(localUsers));
    } catch {
      // ignore
    }
  }, [localUsers]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      try {
        if (!fbUser) {
          setFirebaseUser(null);
          setFirebaseUsersList([]);
          setAuthLoading(false);
          return;
        }
        let profile: UserProfile;
        try {
          const userRef = doc(db!, 'users', fbUser.uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            profile = userSnap.data() as UserProfile;
          } else {
            const allSnap = await getDocs(collection(db!, 'users'));
            const isFirstUser = allSnap.empty;
            profile = {
              uid: fbUser.uid,
              email: fbUser.email ?? '',
              fullName: fbUser.displayName ?? (isFirstUser ? 'Super User Adiya Store' : 'Pengguna Adiya Store'),
              role: isFirstUser ? 'super_user' : 'staff',
              isActive: true,
              createdAt: new Date().toISOString(),
            };
            await setDoc(userRef, profile);
          }
        } catch (fsErr) {
          console.warn('Firestore tidak dapat dijangkau saat memuat profil, menggunakan fallback:', fsErr);
          profile = {
            uid: fbUser.uid,
            email: fbUser.email ?? '',
            fullName: fbUser.displayName ?? 'Super User Adiya Store',
            role: 'super_user',
            isActive: true,
            createdAt: new Date().toISOString(),
          };
        }
        if (!profile.isActive) {
          await signOut(auth!);
          setFirebaseUser(null);
        } else {
          setFirebaseUser(profile);
          if (profile.role === 'super_user' || profile.role === 'owner') {
            try {
              const allUsersSnap = await getDocs(collection(db!, 'users'));
              setFirebaseUsersList(allUsersSnap.docs.map((d) => d.data() as UserProfile));
            } catch {
              setFirebaseUsersList([profile]);
            }
          }
        }
      } catch (err) {
        console.error('Auth listener error:', err);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const currentUser: UserProfile | null = isFirebaseConfigured
    ? firebaseUser
    : localUsers.find((u) => u.uid === localSessionUid && u.isActive) ?? null;

  const isSuperUser = currentUser?.role === 'super_user';
  const isOwnerOrSuper = currentUser?.role === 'super_user' || currentUser?.role === 'owner';

  const usersList: UserProfile[] = isFirebaseConfigured
    ? firebaseUsersList
    : localUsers.map(({ password: _pw, ...rest }) => rest);

  const activePeriod = state.periods[0];
  const isPeriodClosed = activePeriod.status === 'closed';

  const assertAuthenticated = (): UserProfile => {
    if (!currentUser) throw new Error('Silakan login terlebih dahulu.');
    return currentUser;
  };

  const assertPeriodOpen = () => {
    if (isPeriodClosed) {
      throw new Error(
        `Periode ${activePeriod.label} sudah ditutup (locked). Buka kembali oleh Owner/Super User untuk mengubah transaksi.`
      );
    }
  };

  const assertOwnerOrSuper = (actionName: string) => {
    const u = assertAuthenticated();
    if (u.role !== 'owner' && u.role !== 'super_user') {
      throw new Error(`Akses ditolak: Hanya Owner atau Super User yang dapat melakukan ${actionName}.`);
    }
  };

  const assertSuperUser = (actionName: string) => {
    const u = assertAuthenticated();
    if (u.role !== 'super_user') {
      throw new Error(`Akses ditolak: Hanya Super User yang dapat melakukan ${actionName}.`);
    }
  };

  const getAcc = (code: string): Account => {
    const found = state.accounts.find((a) => a.code === code);
    if (!found) throw new Error(`Akun CoA ${code} tidak ditemukan.`);
    return found;
  };

  const makeLine = (code: string, debit: number, credit: number, memo?: string): JournalLine => {
    const a = getAcc(code);
    return { accountId: a.id, accountCode: a.code, accountName: a.name, debit, credit, memo };
  };

  const nextEntryNo = () => {
    const seq = state.journalEntries.length + 1;
    return `JRN-${activePeriod.periodCode.replace('-', '')}-${String(seq).padStart(4, '0')}`;
  };

  const syncDocToFirestore = async (colName: string, id: string, data: unknown) => {
    if (!isFirebaseConfigured || !db) return;
    try {
      await setDoc(doc(db, colName, id), data as Record<string, unknown>);
    } catch (err) {
      console.warn(`Firestore sync warning (${colName}/${id}):`, err);
    }
  };

  const login = async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (isFirebaseConfigured && auth) {
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      if (db) {
        try {
          const snap = await getDoc(doc(db, 'users', cred.user.uid));
          if (snap.exists() && !(snap.data() as UserProfile).isActive) {
            await signOut(auth);
            throw new Error('Akun Anda dinonaktifkan. Hubungi Super User.');
          }
        } catch (err) {
          if ((err as Error).message.includes('dinonaktifkan')) throw err;
          console.warn('Firestore offline saat cek status user, lanjutkan login:', err);
        }
      }
      return;
    }

    const found = localUsers.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!found || found.password !== password) {
      throw new Error('Email atau kata sandi salah.');
    }
    if (!found.isActive) {
      throw new Error('Akun Anda dinonaktifkan. Hubungi Super User.');
    }
    localStorage.setItem(SESSION_STORAGE_KEY, found.uid);
    setLocalSessionUid(found.uid);
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
      setFirebaseUser(null);
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      setLocalSessionUid(null);
    }
  };

  const createUser: ErpContextValue['createUser'] = async ({ fullName, email, password, role }) => {
    assertSuperUser('menambah pengguna baru');
    const normalizedEmail = email.trim().toLowerCase();
    if (!fullName.trim() || !normalizedEmail || password.length < 6) {
      throw new Error('Nama, email valid, dan kata sandi minimal 6 karakter wajib diisi.');
    }

    if (isFirebaseConfigured && db) {
      const appName = 'SecondaryAuth_' + Date.now();
      const existing = getApps().find((a) => a.name === appName);
      const secApp = existing ?? initializeApp(firebaseConfig, appName);
      try {
        const secAuth = getAuth(secApp);
        const cred = await createUserWithEmailAndPassword(secAuth, normalizedEmail, password);
        const profile: UserProfile = {
          uid: cred.user.uid,
          email: normalizedEmail,
          fullName: fullName.trim(),
          role,
          isActive: true,
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'users', cred.user.uid), profile);
        await signOut(secAuth);
        setFirebaseUsersList((prev) => [...prev, profile]);
      } finally {
        await deleteApp(secApp);
      }
      return;
    }

    if (localUsers.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error(`Email ${normalizedEmail} sudah terdaftar.`);
    }
    const newUser: LocalAuthUser = {
      uid: generateId('usr'),
      email: normalizedEmail,
      fullName: fullName.trim(),
      role,
      isActive: true,
      password,
      createdAt: new Date().toISOString(),
    };
    setLocalUsers((prev) => [...prev, newUser]);
  };

  const toggleUserActive = async (uid: string) => {
    assertSuperUser('mengubah status aktif pengguna');
    if (uid === currentUser?.uid) {
      throw new Error('Tidak dapat menonaktifkan akun Anda sendiri.');
    }
    if (isFirebaseConfigured && db) {
      const target = firebaseUsersList.find((u) => u.uid === uid);
      if (!target) return;
      const nextActive = !target.isActive;
      await updateDoc(doc(db, 'users', uid), { isActive: nextActive });
      setFirebaseUsersList((prev) =>
        prev.map((u) => (u.uid === uid ? { ...u, isActive: nextActive } : u))
      );
      return;
    }
    setLocalUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, isActive: !u.isActive } : u))
    );
  };

  const updateUserRole = async (uid: string, role: UserRole) => {
    assertSuperUser('mengubah role pengguna');
    if (uid === currentUser?.uid) {
      throw new Error('Tidak dapat mengubah role akun Anda sendiri.');
    }
    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'users', uid), { role });
      setFirebaseUsersList((prev) =>
        prev.map((u) => (u.uid === uid ? { ...u, role } : u))
      );
      return;
    }
    setLocalUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, role } : u)));
  };

  const clearAllData = () => {
    assertSuperUser('mengosongkan seluruh data transaksi');
    setState(createEmptyState());
  };

  const loadSimulationData = () => {
    assertSuperUser('memuat data simulasi');
    setState(createInitialSeedState());
  };

  const addAccount = (acc: Omit<Account, 'id'>) => {
    assertOwnerOrSuper('menambah akun CoA');
    if (state.accounts.some((a) => a.code === acc.code)) {
      throw new Error(`Kode akun ${acc.code} sudah ada.`);
    }
    const newAcc: Account = { ...acc, id: generateId('acc') };
    setState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, newAcc].sort((a, b) => a.code.localeCompare(b.code)),
    }));
    void syncDocToFirestore('accounts', newAcc.id, newAcc);
  };

  const addProduct = (prod: Omit<Product, 'id'>) => {
    assertAuthenticated();
    const newProd: Product = { ...prod, id: generateId('prod') };
    setState((prev) => ({ ...prev, products: [...prev.products, newProd] }));
    void syncDocToFirestore('products', newProd.id, newProd);
  };

  const addContact = (contact: Omit<Contact, 'id'>) => {
    assertAuthenticated();
    const newContact: Contact = { ...contact, id: generateId('cnt') };
    setState((prev) => ({ ...prev, contacts: [...prev.contacts, newContact] }));
    void syncDocToFirestore('contacts', newContact.id, newContact);
  };

  const addPaymentChannel = (ch: Omit<PaymentChannel, 'id'>) => {
    assertAuthenticated();
    const newCh: PaymentChannel = { ...ch, id: generateId('ch') };
    setState((prev) => ({ ...prev, paymentChannels: [...prev.paymentChannels, newCh] }));
    void syncDocToFirestore('payment_channels', newCh.id, newCh);
  };

  const createSalesOrder: ErpContextValue['createSalesOrder'] = (params) => {
    const u = assertAuthenticated();
    assertPeriodOpen();
    const customer = state.contacts.find((c) => c.id === params.customerId);
    if (!customer) throw new Error('Pelanggan tidak ditemukan.');
    const channel = state.paymentChannels.find((c) => c.id === params.paymentChannelId);
    if (!channel) throw new Error('Kanal pembayaran tidak ditemukan.');

    let foundProduct: Product | undefined;
    let foundVariant: Product['variants'][number] | undefined;
    for (const p of state.products) {
      const v = p.variants.find((vr) => vr.variantId === params.variantId);
      if (v) {
        foundProduct = p;
        foundVariant = v;
        break;
      }
    }
    if (!foundProduct || !foundVariant) throw new Error('Varian SKU tidak ditemukan.');

    const qtyPcs = toPcs(params.qtyInput, params.unitInput);
    const subtotal = qtyPcs * params.unitPricePcs;
    const totalAmount = Math.max(0, subtotal - params.discountAmount + params.shippingFee);
    const orderId = generateId('so');
    const orderNo = `${params.orderType === 'pre_order' ? 'PO' : 'INV'}-${activePeriod.periodCode.replace('-', '')}-${String(state.salesOrders.length + 1).padStart(3, '0')}`;

    const cogsPerPcs = foundVariant.avgCostPerPcs;
    const totalCogs = qtyPcs * cogsPerPcs;

    let newEntry: JournalEntry;
    let status: SalesOrder['status'];
    let paidAmount = 0;

    if (params.orderType === 'pre_order') {
      if (params.dpAmount <= 0) throw new Error('Pre-Order harus memiliki nominal DP > 0.');
      status = 'dp_received';
      paidAmount = params.dpAmount;
      newEntry = buildJournalEntry({
        entryNo: nextEntryNo(),
        entryDate: params.orderDate,
        periodCode: activePeriod.periodCode,
        entryType: 'standard',
        sourceType: 'po_dp',
        sourceId: orderId,
        description: `DP PO ${orderNo} (${customer.name}) - Unearned Revenue`,
        lines: [
          makeLine(channel.coaAccountCode, params.dpAmount, 0, `DP masuk ${channel.name}`),
          makeLine('2102', 0, params.dpAmount, `Uang muka PO ${orderNo}`),
        ],
        createdBy: u.uid,
      });
    } else {
      if (foundVariant.currentStockPcs < qtyPcs) {
        throw new Error(
          `Stok ${foundVariant.sku} tidak cukup (sisa ${foundVariant.currentStockPcs} pcs, butuh ${qtyPcs} pcs).`
        );
      }
      paidAmount = params.isCashPaid ? totalAmount : 0;
      status = params.isCashPaid ? 'paid' : 'fulfilled';

      const lines: JournalLine[] = [];
      if (params.isCashPaid) {
        lines.push(makeLine(channel.coaAccountCode, totalAmount, 0, `Pembayaran tunai ${orderNo}`));
      } else {
        lines.push(makeLine('1103', totalAmount, 0, `Piutang ${customer.name}`));
      }
      if (params.discountAmount > 0) {
        lines.push(makeLine('4102', params.discountAmount, 0, `Diskon penjualan ${orderNo}`));
      }
      lines.push(makeLine('4101', 0, subtotal + params.shippingFee, `Penjualan ${orderNo}`));
      if (totalCogs > 0) {
        lines.push(makeLine('5101', totalCogs, 0, `HPP ${qtyPcs} pcs ${foundVariant.sku}`));
        lines.push(makeLine('1104', 0, totalCogs, `Pengurangan persediaan ${foundVariant.sku}`));
      }

      newEntry = buildJournalEntry({
        entryNo: nextEntryNo(),
        entryDate: params.orderDate,
        periodCode: activePeriod.periodCode,
        entryType: 'standard',
        sourceType: 'sale',
        sourceId: orderId,
        description: `Penjualan ${orderNo} - ${customer.name}`,
        lines,
        createdBy: u.uid,
      });
    }

    const newOrder: SalesOrder = {
      id: orderId,
      orderNo,
      orderDate: params.orderDate,
      dueDate: params.dueDate,
      customerId: customer.id,
      customerName: customer.name,
      orderType: params.orderType,
      status,
      items: [
        {
          productId: foundProduct.id,
          variantId: foundVariant.variantId,
          sku: foundVariant.sku,
          name: `${foundProduct.name} (${foundVariant.colorMotif})`,
          qtyInput: params.qtyInput,
          unitInput: params.unitInput,
          qtyPcs,
          unitPricePcs: params.unitPricePcs,
          cogsPerPcs,
        },
      ],
      subtotal,
      discountAmount: params.discountAmount,
      shippingFee: params.shippingFee,
      totalAmount,
      dpAmount: params.orderType === 'pre_order' ? params.dpAmount : 0,
      paidAmount,
      paymentChannelId: channel.id,
    };

    setState((prev) => {
      const updatedProducts =
        params.orderType === 'direct_sale'
          ? prev.products.map((p) =>
              p.id !== foundProduct!.id
                ? p
                : {
                    ...p,
                    variants: p.variants.map((v) =>
                      v.variantId !== foundVariant!.variantId
                        ? v
                        : { ...v, currentStockPcs: v.currentStockPcs - qtyPcs }
                    ),
                  }
            )
          : prev.products;

      const updatedMovements =
        params.orderType === 'direct_sale'
          ? [
              ...prev.stockMovements,
              {
                id: generateId('sm'),
                productId: foundProduct!.id,
                variantId: foundVariant!.variantId,
                sku: foundVariant!.sku,
                movementDate: params.orderDate,
                movementType: 'out_sale' as const,
                qtyPcs: -qtyPcs,
                unitCost: cogsPerPcs,
                referenceId: orderId,
                notes: `Penjualan ${orderNo}`,
              },
            ]
          : prev.stockMovements;

      return {
        ...prev,
        products: updatedProducts,
        stockMovements: updatedMovements,
        salesOrders: [newOrder, ...prev.salesOrders],
        journalEntries: [newEntry, ...prev.journalEntries],
      };
    });
  };

  const fulfillPreOrder = (orderId: string) => {
    const u = assertAuthenticated();
    assertPeriodOpen();
    const order = state.salesOrders.find((o) => o.id === orderId);
    if (!order || order.status !== 'dp_received') {
      throw new Error('Pesanan PO tidak ditemukan atau sudah dipenuhi.');
    }

    const item = order.items[0];
    const prod = state.products.find((p) => p.id === item.productId);
    const variant = prod?.variants.find((v) => v.variantId === item.variantId);
    if (!variant || variant.currentStockPcs < item.qtyPcs) {
      throw new Error(`Stok ${item.sku} tidak cukup untuk pemenuhan PO (butuh ${item.qtyPcs} pcs).`);
    }

    const remainingAr = Math.max(0, order.totalAmount - order.dpAmount);
    const totalCogs = item.qtyPcs * variant.avgCostPerPcs;

    const lines: JournalLine[] = [];
    if (order.dpAmount > 0) {
      lines.push(makeLine('2102', order.dpAmount, 0, `Pengakuan DP PO ${order.orderNo}`));
    }
    if (remainingAr > 0) {
      lines.push(makeLine('1103', remainingAr, 0, `Sisa tagihan piutang ${order.customerName}`));
    }
    lines.push(makeLine('4101', 0, order.totalAmount, `Pengakuan pendapatan ${order.orderNo}`));
    if (totalCogs > 0) {
      lines.push(makeLine('5101', totalCogs, 0, `HPP pemenuhan ${order.orderNo}`));
      lines.push(makeLine('1104', 0, totalCogs, `Pengurangan persediaan ${item.sku}`));
    }

    const newEntry = buildJournalEntry({
      entryNo: nextEntryNo(),
      entryDate: new Date().toISOString().slice(0, 10),
      periodCode: activePeriod.periodCode,
      entryType: 'standard',
      sourceType: 'po_fulfill',
      sourceId: order.id,
      description: `Pemenuhan PO ${order.orderNo} (${order.customerName}) - Pengakuan Pendapatan`,
      lines,
      createdBy: u.uid,
    });

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id !== item.productId
          ? p
          : {
              ...p,
              variants: p.variants.map((v) =>
                v.variantId !== item.variantId
                  ? v
                  : { ...v, currentStockPcs: v.currentStockPcs - item.qtyPcs }
              ),
            }
      ),
      stockMovements: [
        ...prev.stockMovements,
        {
          id: generateId('sm'),
          productId: item.productId,
          variantId: item.variantId,
          sku: item.sku,
          movementDate: new Date().toISOString().slice(0, 10),
          movementType: 'out_sale',
          qtyPcs: -item.qtyPcs,
          unitCost: variant.avgCostPerPcs,
          referenceId: order.id,
          notes: `Pemenuhan PO ${order.orderNo}`,
        },
      ],
      salesOrders: prev.salesOrders.map((o) =>
        o.id !== order.id
          ? o
          : { ...o, status: remainingAr === 0 ? 'paid' : 'partially_paid' }
      ),
      journalEntries: [newEntry, ...prev.journalEntries],
    }));
  };

  const createPurchaseOrder: ErpContextValue['createPurchaseOrder'] = (params) => {
    const u = assertAuthenticated();
    assertPeriodOpen();
    const vendor = state.contacts.find((c) => c.id === params.vendorId);
    if (!vendor) throw new Error('Vendor tidak ditemukan.');
    const channel = state.paymentChannels.find((c) => c.id === params.paymentChannelId);
    if (!channel) throw new Error('Kanal pembayaran tidak ditemukan.');

    const totalAmount = Math.round(params.qtyPcs * params.unitCost);
    const poId = generateId('po');
    const poNo = `PO-VND-${String(state.purchaseOrders.length + 1).padStart(3, '0')}`;

    const debitCode = params.isRejectOrSample ? '5102' : '1104';
    const creditCode = params.isPaidNow ? channel.coaAccountCode : '2101';

    const newEntry = buildJournalEntry({
      entryNo: nextEntryNo(),
      entryDate: params.orderDate,
      periodCode: activePeriod.periodCode,
      entryType: 'standard',
      sourceType: 'purchase',
      sourceId: poId,
      description: `${params.isRejectOrSample ? '[Reject/Sampel] ' : ''}${poNo} - ${vendor.name}: ${params.description}`,
      lines: [
        makeLine(debitCode, totalAmount, 0, params.description),
        makeLine(
          creditCode,
          0,
          totalAmount,
          params.isPaidNow ? `Bayar via ${channel.name}` : `Utang ${vendor.name}`
        ),
      ],
      createdBy: u.uid,
    });

    const newPo: PurchaseOrder = {
      id: poId,
      poNo,
      orderDate: params.orderDate,
      dueDate: params.dueDate,
      vendorId: vendor.id,
      vendorName: vendor.name,
      status: params.isPaidNow ? 'paid' : 'unpaid',
      items: [
        {
          variantId: params.variantId,
          description: params.description,
          qtyPcs: params.qtyPcs,
          unitCost: params.unitCost,
          isRejectOrSample: params.isRejectOrSample,
        },
      ],
      totalAmount,
      paidAmount: params.isPaidNow ? totalAmount : 0,
      paymentChannelId: params.isPaidNow ? channel.id : undefined,
    };

    setState((prev) => ({
      ...prev,
      purchaseOrders: [newPo, ...prev.purchaseOrders],
      journalEntries: [newEntry, ...prev.journalEntries],
    }));
  };

  const recordArApPayment: ErpContextValue['recordArApPayment'] = (params) => {
    const u = assertAuthenticated();
    assertPeriodOpen();
    const channel = state.paymentChannels.find((c) => c.id === params.paymentChannelId);
    if (!channel) throw new Error('Kanal pembayaran tidak ditemukan.');
    if (params.amount <= 0) throw new Error('Nominal pembayaran harus > 0.');

    if (params.direction === 'receivable') {
      const so = state.salesOrders.find((o) => o.id === params.referenceId);
      if (!so) throw new Error('Faktur penjualan tidak ditemukan.');
      const remaining = so.totalAmount - so.paidAmount;
      if (params.amount > remaining) throw new Error(`Nominal melebihi sisa piutang (${remaining}).`);

      const newEntry = buildJournalEntry({
        entryNo: nextEntryNo(),
        entryDate: params.paymentDate,
        periodCode: activePeriod.periodCode,
        entryType: 'standard',
        sourceType: 'payment',
        sourceId: so.id,
        description: `Penerimaan Piutang ${so.orderNo} (${so.customerName})`,
        lines: [
          makeLine(channel.coaAccountCode, params.amount, 0, `Masuk ${channel.name}`),
          makeLine('1103', 0, params.amount, `Pelunasan ${so.orderNo}`),
        ],
        createdBy: u.uid,
      });

      const newPaid = so.paidAmount + params.amount;
      setState((prev) => ({
        ...prev,
        salesOrders: prev.salesOrders.map((o) =>
          o.id !== so.id
            ? o
            : { ...o, paidAmount: newPaid, status: newPaid >= o.totalAmount ? 'paid' : 'partially_paid' }
        ),
        arApPayments: [
          {
            id: generateId('pay'),
            paymentNo: `PAY-AR-${String(prev.arApPayments.length + 1).padStart(3, '0')}`,
            paymentDate: params.paymentDate,
            direction: 'receivable',
            referenceId: so.id,
            referenceNo: so.orderNo,
            contactName: so.customerName,
            paymentChannelId: channel.id,
            amount: params.amount,
            journalEntryId: newEntry.id,
          },
          ...prev.arApPayments,
        ],
        journalEntries: [newEntry, ...prev.journalEntries],
      }));
    } else {
      const po = state.purchaseOrders.find((p) => p.id === params.referenceId);
      if (!po) throw new Error('Tagihan vendor tidak ditemukan.');
      const remaining = po.totalAmount - po.paidAmount;
      if (params.amount > remaining) throw new Error(`Nominal melebihi sisa utang (${remaining}).`);

      const newEntry = buildJournalEntry({
        entryNo: nextEntryNo(),
        entryDate: params.paymentDate,
        periodCode: activePeriod.periodCode,
        entryType: 'standard',
        sourceType: 'payment',
        sourceId: po.id,
        description: `Pembayaran Utang ${po.poNo} (${po.vendorName})`,
        lines: [
          makeLine('2101', params.amount, 0, `Pelunasan ${po.poNo}`),
          makeLine(channel.coaAccountCode, 0, params.amount, `Keluar ${channel.name}`),
        ],
        createdBy: u.uid,
      });

      const newPaid = po.paidAmount + params.amount;
      setState((prev) => ({
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.id !== po.id
            ? p
            : { ...p, paidAmount: newPaid, status: newPaid >= p.totalAmount ? 'paid' : 'partial' }
        ),
        arApPayments: [
          {
            id: generateId('pay'),
            paymentNo: `PAY-AP-${String(prev.arApPayments.length + 1).padStart(3, '0')}`,
            paymentDate: params.paymentDate,
            direction: 'payable',
            referenceId: po.id,
            referenceNo: po.poNo,
            contactName: po.vendorName,
            paymentChannelId: channel.id,
            amount: params.amount,
            journalEntryId: newEntry.id,
          },
          ...prev.arApPayments,
        ],
        journalEntries: [newEntry, ...prev.journalEntries],
      }));
    }
  };

  const addBankMutation = (mut: Omit<BankMutation, 'id' | 'status'>) => {
    assertAuthenticated();
    const newMut: BankMutation = { ...mut, id: generateId('mut'), status: 'unmatched' };
    setState((prev) => ({ ...prev, bankMutations: [newMut, ...prev.bankMutations] }));
  };

  const reconcileMutation = (mutationId: string) => {
    const u = assertAuthenticated();
    assertPeriodOpen();
    const mut = state.bankMutations.find((m) => m.id === mutationId);
    if (!mut || mut.status === 'matched') {
      throw new Error('Mutasi tidak ditemukan atau sudah direkonsiliasi.');
    }

    const lines: JournalLine[] = [];
    const totalGross = Math.abs(mut.amount) + mut.adminFee + mut.shippingAdjustment;

    if (mut.isRefund) {
      lines.push(makeLine('4102', Math.abs(mut.amount), 0, `Refund pelanggan: ${mut.description}`));
      if (mut.adminFee > 0) lines.push(makeLine('6103', mut.adminFee, 0, 'Fee admin refund'));
      lines.push(makeLine('1102', 0, Math.abs(mut.amount) + mut.adminFee, `Keluar ${mut.channelName}`));
    } else {
      if (mut.adminFee > 0) lines.push(makeLine('6103', mut.adminFee, 0, `Biaya admin ${mut.channelName}`));
      if (mut.shippingAdjustment > 0) lines.push(makeLine('6104', mut.shippingAdjustment, 0, 'Potongan ongkir'));
      if (mut.adminFee + mut.shippingAdjustment > 0) {
        lines.push(
          makeLine('1102', 0, mut.adminFee + mut.shippingAdjustment, `Potongan settlement ${mut.channelName}`)
        );
      }
      if (lines.length === 0) {
        lines.push(makeLine('1102', Math.abs(mut.amount), 0, `Konfirmasi mutasi ${mut.channelName}`));
        lines.push(makeLine('1102', 0, Math.abs(mut.amount), 'Kliring mutasi bank'));
      }
    }

    const newEntry = buildJournalEntry({
      entryNo: nextEntryNo(),
      entryDate: mut.mutationDate,
      periodCode: activePeriod.periodCode,
      entryType: 'standard',
      sourceType: 'bank_recon',
      sourceId: mut.id,
      description: `Rekonsiliasi ${mut.channelName}: ${mut.description} (Total Rp${totalGross.toLocaleString('id-ID')})`,
      lines,
      createdBy: u.uid,
    });

    setState((prev) => ({
      ...prev,
      bankMutations: prev.bankMutations.map((m) =>
        m.id === mut.id ? { ...m, status: 'matched', matchedJournalId: newEntry.id } : m
      ),
      journalEntries: [newEntry, ...prev.journalEntries],
    }));
  };

  const createProductionBatch: ErpContextValue['createProductionBatch'] = (params) => {
    const u = assertAuthenticated();
    assertPeriodOpen();
    let prod: Product | undefined;
    let variant: Product['variants'][number] | undefined;
    for (const p of state.products) {
      const v = p.variants.find((vr) => vr.variantId === params.variantId);
      if (v) {
        prod = p;
        variant = v;
        break;
      }
    }
    if (!prod || !variant) throw new Error('Varian SKU tidak ditemukan.');
    if (params.qtyPcs <= 0) throw new Error('Kuantitas produksi harus > 0 pcs.');

    const totalNormalCogs =
      params.fabricCost +
      params.inkSublimCost +
      params.cuttingCost +
      params.sewingCost +
      params.packagingCost;
    const cogsPerPcs = Math.round(totalNormalCogs / params.qtyPcs);
    const cogsPerDozen = cogsPerPcs * 12;
    const batchId = generateId('batch');
    const batchCode = `BCH-${activePeriod.periodCode.replace('-', '')}-${String(state.productionBatches.length + 1).padStart(2, '0')}`;

    const lines: JournalLine[] = [];
    if (totalNormalCogs > 0) {
      lines.push(makeLine('1104', totalNormalCogs, 0, `Masuk barang jadi ${batchCode} (${params.qtyPcs} pcs)`));
    }
    if (params.rejectSampleCost > 0) {
      lines.push(makeLine('5102', params.rejectSampleCost, 0, `Biaya reject/sampel ${batchCode}`));
    }
    lines.push(makeLine('1102', 0, totalNormalCogs + params.rejectSampleCost, `Biaya produksi ${batchCode}`));

    const newEntry = buildJournalEntry({
      entryNo: nextEntryNo(),
      entryDate: params.batchDate,
      periodCode: activePeriod.periodCode,
      entryType: 'standard',
      sourceType: 'purchase',
      sourceId: batchId,
      description: `Produksi Batch ${batchCode} - ${prod.name} (${variant.colorMotif})`,
      lines,
      createdBy: u.uid,
    });

    const newBatch: ProductionBatch = {
      id: batchId,
      batchCode,
      productId: prod.id,
      variantId: variant.variantId,
      productName: `${prod.name} (${variant.colorMotif})`,
      sku: variant.sku,
      batchDate: params.batchDate,
      qtyPcs: params.qtyPcs,
      qtyDozens: Number((params.qtyPcs / 12).toFixed(2)),
      fabricCost: params.fabricCost,
      inkSublimCost: params.inkSublimCost,
      cuttingCost: params.cuttingCost,
      sewingCost: params.sewingCost,
      packagingCost: params.packagingCost,
      rejectSampleCost: params.rejectSampleCost,
      totalNormalCogs,
      cogsPerPcs,
      cogsPerDozen,
    };

    const oldQty = Math.max(0, variant.currentStockPcs);
    const oldVal = oldQty * variant.avgCostPerPcs;
    const newAvgCost = Math.round((oldVal + totalNormalCogs) / (oldQty + params.qtyPcs));

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id !== prod!.id
          ? p
          : {
              ...p,
              variants: p.variants.map((v) =>
                v.variantId !== variant!.variantId
                  ? v
                  : {
                      ...v,
                      currentStockPcs: v.currentStockPcs + params.qtyPcs,
                      avgCostPerPcs: newAvgCost,
                    }
              ),
            }
      ),
      productionBatches: [newBatch, ...prev.productionBatches],
      stockMovements: [
        {
          id: generateId('sm'),
          productId: prod!.id,
          variantId: variant!.variantId,
          sku: variant!.sku,
          batchId,
          movementDate: params.batchDate,
          movementType: 'in_production',
          qtyPcs: params.qtyPcs,
          unitCost: cogsPerPcs,
          referenceId: batchId,
          notes: `Batch ${batchCode}`,
        },
        ...prev.stockMovements,
      ],
      journalEntries: [newEntry, ...prev.journalEntries],
    }));
  };

  const createStockOpnameDraft = (opnameDate: string, actualMap: Record<string, number>) => {
    const u = assertAuthenticated();
    assertPeriodOpen();
    const items: StockOpname['items'] = [];
    for (const p of state.products) {
      for (const v of p.variants) {
        const actual = actualMap[v.variantId] ?? v.currentStockPcs;
        const diffQtyPcs = actual - v.currentStockPcs;
        items.push({
          productId: p.id,
          variantId: v.variantId,
          sku: v.sku,
          productName: `${p.name} (${v.colorMotif})`,
          systemQtyPcs: v.currentStockPcs,
          actualQtyPcs: actual,
          diffQtyPcs,
          unitCost: v.avgCostPerPcs,
          diffValue: diffQtyPcs * v.avgCostPerPcs,
        });
      }
    }
    const totalDiffValue = items.reduce((s, i) => s + i.diffValue, 0);
    const opname: StockOpname = {
      id: generateId('opn'),
      opnameNo: `OPN-${activePeriod.periodCode.replace('-', '')}-${String(state.stockOpnames.length + 1).padStart(2, '0')}`,
      opnameDate,
      periodCode: activePeriod.periodCode,
      status: 'draft',
      items,
      totalDiffValue,
      createdBy: u.uid,
    };
    setState((prev) => ({ ...prev, stockOpnames: [opname, ...prev.stockOpnames] }));
  };

  const approveStockOpname = (opnameId: string) => {
    assertOwnerOrSuper('menyetujui stok opname');
    const u = assertAuthenticated();
    assertPeriodOpen();
    const opname = state.stockOpnames.find((o) => o.id === opnameId);
    if (!opname || opname.status === 'approved') {
      throw new Error('Stok opname tidak ditemukan atau sudah disetujui.');
    }

    let journalId: string | undefined;
    let newEntry: JournalEntry | undefined;

    if (opname.totalDiffValue !== 0) {
      const absVal = Math.abs(opname.totalDiffValue);
      const lines: JournalLine[] =
        opname.totalDiffValue < 0
          ? [
              makeLine('6106', absVal, 0, `Selisih kurang stok opname ${opname.opnameNo}`),
              makeLine('1104', 0, absVal, 'Penyesuaian nilai persediaan'),
            ]
          : [
              makeLine('1104', absVal, 0, `Selisih lebih stok opname ${opname.opnameNo}`),
              makeLine('6106', 0, absVal, 'Koreksi beban selisih opname'),
            ];

      newEntry = buildJournalEntry({
        entryNo: nextEntryNo(),
        entryDate: opname.opnameDate,
        periodCode: activePeriod.periodCode,
        entryType: 'opname',
        sourceType: 'opname',
        sourceId: opname.id,
        description: `Jurnal Penyesuaian Stok Opname ${opname.opnameNo}`,
        lines,
        createdBy: opname.createdBy,
        approvedBy: u.uid,
      });
      journalId = newEntry.id;
    }

    const diffByVar = new Map(opname.items.map((i) => [i.variantId, i]));

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => ({
        ...p,
        variants: p.variants.map((v) => {
          const item = diffByVar.get(v.variantId);
          return item ? { ...v, currentStockPcs: item.actualQtyPcs } : v;
        }),
      })),
      stockMovements: [
        ...opname.items
          .filter((i) => i.diffQtyPcs !== 0)
          .map((i) => ({
            id: generateId('sm'),
            productId: i.productId,
            variantId: i.variantId,
            sku: i.sku,
            movementDate: opname.opnameDate,
            movementType: 'opname_adj' as const,
            qtyPcs: i.diffQtyPcs,
            unitCost: i.unitCost,
            referenceId: opname.id,
            notes: `Stok Opname ${opname.opnameNo}`,
          })),
        ...prev.stockMovements,
      ],
      stockOpnames: prev.stockOpnames.map((o) =>
        o.id === opname.id
          ? { ...o, status: 'approved', approvedBy: u.uid, journalEntryId: journalId }
          : o
      ),
      journalEntries: newEntry ? [newEntry, ...prev.journalEntries] : prev.journalEntries,
    }));
  };

  const addFixedAsset: ErpContextValue['addFixedAsset'] = (asset) => {
    assertOwnerOrSuper('menambah aset tetap');
    const u = assertAuthenticated();
    assertPeriodOpen();
    const monthlyDepreciation = Math.round(
      (asset.acquisitionCost - asset.salvageValue) / Math.max(1, asset.usefulLifeMonths)
    );
    const newAsset: FixedAsset = {
      ...asset,
      id: generateId('ast'),
      monthlyDepreciation,
      accumulatedDepreciation: 0,
      status: 'active',
    };
    const newEntry = buildJournalEntry({
      entryNo: nextEntryNo(),
      entryDate: asset.acquisitionDate,
      periodCode: activePeriod.periodCode,
      entryType: 'standard',
      sourceType: 'manual',
      sourceId: newAsset.id,
      description: `Perolehan Aset Tetap: ${asset.name}`,
      lines: [
        makeLine('1201', asset.acquisitionCost, 0, asset.name),
        makeLine('1102', 0, asset.acquisitionCost, 'Pembelian aset tetap'),
      ],
      createdBy: u.uid,
    });
    setState((prev) => ({
      ...prev,
      fixedAssets: [...prev.fixedAssets, newAsset],
      journalEntries: [newEntry, ...prev.journalEntries],
    }));
  };

  const runMonthlyDepreciation = () => {
    assertOwnerOrSuper('menjalankan penyusutan aset');
    const u = assertAuthenticated();
    assertPeriodOpen();
    const alreadyRun = state.depreciationLogs.some((l) => l.periodCode === activePeriod.periodCode);
    if (alreadyRun) {
      throw new Error(`Penyusutan periode ${activePeriod.label} sudah dijalankan.`);
    }

    const activeAssets = state.fixedAssets.filter((a) => a.status === 'active');
    const totalDep = activeAssets.reduce((s, a) => s + a.monthlyDepreciation, 0);
    if (totalDep <= 0) throw new Error('Tidak ada aset aktif untuk disusutkan.');

    const newEntry = buildJournalEntry({
      entryNo: nextEntryNo(),
      entryDate: activePeriod.endDate,
      periodCode: activePeriod.periodCode,
      entryType: 'depreciation',
      sourceType: 'depreciation',
      description: `Penyusutan Aset Tetap Bulanan (${activePeriod.label})`,
      lines: [
        makeLine('6105', totalDep, 0, `Beban penyusutan ${activeAssets.length} aset`),
        makeLine('1202', 0, totalDep, 'Akumulasi penyusutan bulan berjalan'),
      ],
      createdBy: u.uid,
      approvedBy: u.uid,
    });

    const newLogs = activeAssets.map((a) => ({
      id: generateId('deplog'),
      assetId: a.id,
      assetName: a.name,
      periodCode: activePeriod.periodCode,
      depreciationAmount: a.monthlyDepreciation,
      journalEntryId: newEntry.id,
      createdAt: new Date().toISOString(),
    }));

    setState((prev) => ({
      ...prev,
      fixedAssets: prev.fixedAssets.map((a) =>
        a.status === 'active'
          ? { ...a, accumulatedDepreciation: a.accumulatedDepreciation + a.monthlyDepreciation }
          : a
      ),
      depreciationLogs: [...newLogs, ...prev.depreciationLogs],
      journalEntries: [newEntry, ...prev.journalEntries],
    }));
  };

  const postManualJournal: ErpContextValue['postManualJournal'] = (params) => {
    const u = assertAuthenticated();
    assertPeriodOpen();
    if (params.entryType !== 'standard') {
      assertOwnerOrSuper('membuat jurnal penyesuaian/khusus');
    }
    const newEntry = buildJournalEntry({
      entryNo: nextEntryNo(),
      entryDate: params.entryDate,
      periodCode: activePeriod.periodCode,
      entryType: params.entryType,
      sourceType: 'manual',
      description: params.description,
      lines: params.lines,
      createdBy: u.uid,
      approvedBy: isOwnerOrSuper ? u.uid : undefined,
    });
    setState((prev) => ({
      ...prev,
      journalEntries: [newEntry, ...prev.journalEntries],
    }));
  };

  const closeActivePeriod = () => {
    assertOwnerOrSuper('menutup buku bulanan');
    const u = assertAuthenticated();
    setState((prev) => ({
      ...prev,
      periods: prev.periods.map((p, idx) =>
        idx === 0
          ? { ...p, status: 'closed', closedBy: u.fullName, closedAt: new Date().toISOString() }
          : p
      ),
    }));
  };

  const reopenActivePeriod = () => {
    assertOwnerOrSuper('membuka kembali periode akuntansi');
    setState((prev) => ({
      ...prev,
      periods: prev.periods.map((p, idx) =>
        idx === 0 ? { ...p, status: 'open', closedBy: undefined, closedAt: undefined } : p
      ),
    }));
  };

  return (
    <ErpContext.Provider
      value={{
        state,
        currentUser,
        authLoading,
        isFirebaseMode: isFirebaseConfigured,
        isOwnerOrSuper,
        isSuperUser,
        usersList,
        activePeriod,
        isPeriodClosed,
        login,
        logout,
        createUser,
        toggleUserActive,
        updateUserRole,
        clearAllData,
        loadSimulationData,
        addAccount,
        addProduct,
        addContact,
        addPaymentChannel,
        createSalesOrder,
        fulfillPreOrder,
        createPurchaseOrder,
        recordArApPayment,
        addBankMutation,
        reconcileMutation,
        createProductionBatch,
        createStockOpnameDraft,
        approveStockOpname,
        addFixedAsset,
        runMonthlyDepreciation,
        postManualJournal,
        closeActivePeriod,
        reopenActivePeriod,
      }}
    >
      {children}
    </ErpContext.Provider>
  );
};

export function useErp(): ErpContextValue {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used inside ErpProvider');
  return ctx;
}
