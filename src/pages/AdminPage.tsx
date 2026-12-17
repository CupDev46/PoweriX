import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  FileUp,
  Layers,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  adminDeleteProduct,
  adminLogSyncEvent,
  adminSaveCategory,
  adminSaveCompany,
  adminSaveOfficialSource,
  adminSaveProduct,
  fetchAdminSyncLogs,
} from '../lib/catalogStore.ts';
import { slugify } from '../lib/urlSafety.ts';
import type { Category, Company, OfficialSource, Product, SyncLog } from '../types/catalog.ts';

type AdminTab = 'products' | 'companies' | 'categories' | 'sync' | 'import';

interface HealthStatus {
  integrations: {
    nexarConfigured: boolean;
    digikeyConfigured: boolean;
    mouserConfigured: boolean;
    syncCronConfigured?: boolean;
  };
}

export function AdminPage() {
  const {
    user,
    authReady,
    isAdmin,
    loginWithGoogle,
    companies,
    categories,
    products,
    officialSources,
    refreshCatalog,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('products');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [syncingSourceId, setSyncingSourceId] = useState<string | null>(null);
  const [validatingUrl, setValidatingUrl] = useState<string | null>(null);

  // Confirm delete dialog
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Product form state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pCompanySlug, setPCompanySlug] = useState(companies[0]?.slug || 'siemens');
  const [pCategorySlug, setPCategorySlug] = useState(categories[0]?.slug || 'plc-controllers');
  const [pModel, setPModel] = useState('');
  const [pPart, setPPart] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pOfficialUrl, setPOfficialUrl] = useState('');
  const [pDatasheetUrl, setPDatasheetUrl] = useState('');
  const [pVoltage, setPVoltage] = useState('');
  const [pCurrent, setPCurrent] = useState('');
  const [pMounting, setPMounting] = useState('');
  const [pOrigin, setPOrigin] = useState<'verified' | 'admin' | 'demo'>('admin');
  const [savingProduct, setSavingProduct] = useState(false);

  // Company form state
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cWebsite, setCWebsite] = useState('');
  const [cLogoUrl, setCLogoUrl] = useState('');
  const [cColor, setCColor] = useState('#16A34A');
  const [cIndustry, setCIndustry] = useState('');
  const [cHq, setCHq] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [savingCompany, setSavingCompany] = useState(false);

  // Category form state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Import state
  const [importMode, setImportMode] = useState<'csv' | 'json'>('json');
  const [importPayload, setImportPayload] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setHealth(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchAdminSyncLogs()
        .then(setSyncLogs)
        .catch(() => {});
    }
  }, [isAdmin]);

  if (!authReady) {
    return (
      <div className="max-w-[1120px] mx-auto px-4 py-16 text-center text-sm text-[#4B5E52] dark:text-[#9CA3A0]">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-8 text-center space-y-4">
          <ShieldAlert className="w-8 h-8 text-[#16A34A] mx-auto" />
          <h1 className="font-display text-2xl font-bold">Administrator Authentication</h1>
          <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0]">
            Sign in with your authorized administrator Google account to manage POWERIX manufacturers, products, and catalog synchronization.
          </p>
          <button
            type="button"
            onClick={() => loginWithGoogle()}
            className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-xl border border-[#DC2626] bg-white dark:bg-[#111A14] p-8 text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-[#DC2626] mx-auto" />
          <h1 className="font-display text-xl font-bold">Access Restricted</h1>
          <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0]">
            Signed in as <span className="font-mono-tabular">{user.email}</span>. Administrator authorization is required to modify catalog records.
          </p>
        </div>
      </div>
    );
  }

  const resetProductForm = () => {
    setEditingProductId(null);
    setPName('');
    setPModel('');
    setPPart('');
    setPDesc('');
    setPOfficialUrl('');
    setPDatasheetUrl('');
    setPVoltage('');
    setPCurrent('');
    setPMounting('');
    setPOrigin('admin');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const company = companies.find((c) => c.slug === pCompanySlug);
    const category = categories.find((c) => c.slug === pCategorySlug);
    if (!company || !category || !pName.trim() || !pModel.trim() || !pOfficialUrl.trim()) {
      pushToast('error', 'Name, Manufacturer, Category, Model Number, and Official URL are required.');
      return;
    }

    setSavingProduct(true);
    try {
      const id = editingProductId || `prod-${slugify(`${company.slug}-${pModel}`)}-${Date.now().toString(36)}`.slice(0, 120);
      const slug = slugify(`${company.slug}-${pModel}-${pName}`).slice(0, 175) || id;
      const now = new Date().toISOString();
      const record: Product = {
        id,
        companyId: company.id,
        companyName: company.name,
        companySlug: company.slug,
        name: pName.trim(),
        slug,
        modelNumber: pModel.trim(),
        partNumber: (pPart || pModel).trim(),
        categoryId: category.id,
        categoryName: category.name,
        categorySlug: category.slug,
        description: pDesc.trim() || `${company.name} ${pModel.trim()} (${category.name})`,
        officialProductUrl: pOfficialUrl.trim(),
        datasheetUrl: pDatasheetUrl.trim() || undefined,
        specifications: {
          ...(pVoltage.trim() ? { voltage: pVoltage.trim() } : {}),
          ...(pCurrent.trim() ? { current: pCurrent.trim() } : {}),
          ...(pMounting.trim() ? { mountingType: pMounting.trim() } : {}),
        },
        status: 'active',
        recordOrigin: pOrigin,
        visibility: 'public',
        sourceUrl: company.officialWebsite,
        lastVerifiedAt: now,
        createdAt: now,
        updatedAt: now,
      };
      await adminSaveProduct(record, !editingProductId);
      await refreshCatalog();
      pushToast('success', editingProductId ? 'Product updated.' : 'Product added to Firestore.');
      resetProductForm();
    } catch (err) {
      console.error(err);
      pushToast('error', 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const startEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setPName(p.name);
    setPCompanySlug(p.companySlug);
    setPCategorySlug(p.categorySlug);
    setPModel(p.modelNumber);
    setPPart(p.partNumber);
    setPDesc(p.description);
    setPOfficialUrl(p.officialProductUrl);
    setPDatasheetUrl(p.datasheetUrl || '');
    setPVoltage(p.specifications?.voltage || '');
    setPCurrent(p.specifications?.current || '');
    setPMounting(p.specifications?.mountingType || '');
    setPOrigin(p.recordOrigin === 'starter' ? 'verified' : p.recordOrigin);
    setTab('products');
  };

  const confirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    try {
      await adminDeleteProduct(deleteTarget.id);
      await refreshCatalog();
      pushToast('info', `Deleted ${deleteTarget.modelNumber}.`);
    } catch {
      pushToast('error', 'Only Firestore-persisted records can be deleted from the database.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim() || !cWebsite.trim()) {
      pushToast('error', 'Manufacturer name and official website are required.');
      return;
    }
    setSavingCompany(true);
    try {
      const slug = slugify(cName);
      const id = editingCompanyId || `co-${slug}`;
      const now = new Date().toISOString();
      const record: Company = {
        id,
        name: cName.trim(),
        slug,
        officialWebsite: cWebsite.trim(),
        officialLogoUrl: cLogoUrl.trim() || undefined,
        brandColor: cColor || '#16A34A',
        industry: cIndustry.trim() || 'Industrial Electrical & Electronics',
        headquarters: cHq.trim() || undefined,
        description: cDesc.trim() || `${cName.trim()} industrial component manufacturer.`,
        status: 'active',
        recordOrigin: 'admin',
        visibility: 'public',
        createdAt: now,
        updatedAt: now,
      };
      await adminSaveCompany(record, !editingCompanyId);
      await refreshCatalog();
      pushToast('success', editingCompanyId ? 'Manufacturer updated.' : 'Manufacturer added.');
      setEditingCompanyId(null);
      setCName('');
      setCWebsite('');
      setCLogoUrl('');
      setCIndustry('');
      setCHq('');
      setCDesc('');
    } catch {
      pushToast('error', 'Failed to save manufacturer.');
    } finally {
      setSavingCompany(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const slug = slugify(catName);
    const record: Category = {
      id: `cat-${slug}`,
      name: catName.trim(),
      slug,
      description: catDesc.trim() || `${catName.trim()} industrial components.`,
      visibility: 'public',
      createdAt: new Date().toISOString(),
    };
    await adminSaveCategory(record);
    await refreshCatalog();
    pushToast('success', `Category "${record.name}" saved.`);
    setCatName('');
    setCatDesc('');
  };

  const handleValidateUrl = async (product: Product) => {
    setValidatingUrl(product.id);
    try {
      const res = await fetch('/api/validate-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: product.officialProductUrl }),
      });
      const data = await res.json();
      if (data.ok) {
        pushToast('success', `${product.modelNumber} URL OK (HTTP ${data.status}, ${data.latencyMs}ms)`);
      } else {
        pushToast('error', `${product.modelNumber} URL check: ${data.error || `HTTP ${data.status}`}`);
      }
    } catch {
      pushToast('error', 'URL validation failed.');
    } finally {
      setValidatingUrl(null);
    }
  };

  const handleRunSync = async (source: OfficialSource) => {
    setSyncingSourceId(source.id);
    try {
      const res = await fetch('/api/sync/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: source.id,
          sourceUrl: source.sourceUrl,
          sourceType: source.sourceType,
          companyName: source.companyName,
        }),
      });
      const data = await res.json();
      const updatedSource: OfficialSource = {
        ...source,
        integrationStatus: data.status === 'success' ? 'active' : data.status === 'attention_required' ? 'requires_credentials' : source.integrationStatus,
        lastSyncAt: data.checkedAt,
        updatedAt: data.checkedAt,
      };
      await adminSaveOfficialSource(updatedSource);
      await adminLogSyncEvent({
        id: `log-${Date.now().toString(36)}`,
        sourceId: source.id,
        companyName: source.companyName,
        status: data.status,
        recordsChecked: data.recordsChecked || 0,
        recordsUpdated: data.recordsUpdated || 0,
        message: data.message,
        executedBy: user.email || user.uid,
      });
      await refreshCatalog();
      const logs = await fetchAdminSyncLogs();
      setSyncLogs(logs);
      pushToast(data.status === 'success' ? 'success' : 'info', data.message);
    } catch {
      pushToast('error', 'Sync execution failed.');
    } finally {
      setSyncingSourceId(null);
    }
  };

  const handleBulkImport = async () => {
    if (!importPayload.trim()) return;
    setImporting(true);
    setImportErrors([]);
    const errors: string[] = [];
    let importedCount = 0;

    try {
      let rows: Record<string, string>[] = [];
      if (importMode === 'json') {
        const parsed = JSON.parse(importPayload);
        if (!Array.isArray(parsed)) throw new Error('JSON must be an array of product objects.');
        rows = parsed;
      } else {
        const lines = importPayload.split(/\r?\n/).filter((l) => l.trim());
        if (lines.length < 2) throw new Error('CSV requires a header row and at least one data row.');
        const headers = lines[0].split(',').map((h) => h.trim());
        rows = lines.slice(1).map((line) => {
          const cols = line.split(',').map((c) => c.trim());
          const obj: Record<string, string> = {};
          headers.forEach((h, i) => {
            obj[h] = cols[i] || '';
          });
          return obj;
        });
      }

      for (let i = 0; i < Math.min(rows.length, 50); i++) {
        const r = rows[i];
        const co = companies.find(
          (c) =>
            c.slug === slugify(r.company || r.companySlug || '') ||
            c.name.toLowerCase() === (r.company || '').toLowerCase(),
        );
        const cat = categories.find(
          (c) =>
            c.slug === slugify(r.category || r.categorySlug || '') ||
            c.name.toLowerCase() === (r.category || '').toLowerCase(),
        );
        if (!co || !cat || !r.name || !r.modelNumber || !r.officialProductUrl) {
          errors.push(`Row ${i + 1}: Missing valid company, category, name, modelNumber, or officialProductUrl.`);
          continue;
        }
        const now = new Date().toISOString();
        const id = `imp-${slugify(`${co.slug}-${r.modelNumber}`)}-${Date.now().toString(36).slice(-4)}`.slice(0, 120);
        const product: Product = {
          id,
          companyId: co.id,
          companyName: co.name,
          companySlug: co.slug,
          name: r.name,
          slug: slugify(`${co.slug}-${r.modelNumber}-${r.name}`).slice(0, 175),
          modelNumber: r.modelNumber,
          partNumber: r.partNumber || r.modelNumber,
          categoryId: cat.id,
          categoryName: cat.name,
          categorySlug: cat.slug,
          description: r.description || `${co.name} ${r.modelNumber}`,
          officialProductUrl: r.officialProductUrl,
          datasheetUrl: r.datasheetUrl || undefined,
          specifications: {
            ...(r.voltage ? { voltage: r.voltage } : {}),
            ...(r.current ? { current: r.current } : {}),
          },
          status: 'active',
          recordOrigin: 'admin',
          visibility: 'public',
          lastVerifiedAt: now,
          createdAt: now,
          updatedAt: now,
        };
        await adminSaveProduct(product, true);
        importedCount++;
      }

      await refreshCatalog();
      setImportErrors(errors);
      pushToast('success', `Imported ${importedCount} products${errors.length ? ` (${errors.length} failed)` : ''}.`);
    } catch (err) {
      setImportErrors([err instanceof Error ? err.message : 'Invalid import format.']);
    } finally {
      setImporting(false);
    }
  };

  const attentionSourcesCount = officialSources.filter((s) => s.integrationStatus !== 'active').length;
  const successfulSyncsCount = syncLogs.filter((l) => l.status === 'success').length;
  const failedSyncsCount = syncLogs.filter((l) => l.status === 'failed' || l.status === 'attention_required').length;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
            POWERIX Admin Console
          </h1>
          <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0] mt-1">
            Signed in as {user.email} · Catalog management, URL verification, and synchronization status
          </p>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-4">
          <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">Manufacturers</div>
          <div className="font-mono-tabular text-2xl font-bold mt-1">{companies.length}</div>
        </div>
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-4">
          <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">Indexed Products</div>
          <div className="font-mono-tabular text-2xl font-bold mt-1">{products.length}</div>
        </div>
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-4">
          <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">Sources Attention Needed</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#D97706] mt-1">{attentionSourcesCount}</div>
        </div>
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-4">
          <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">Successful Sync Checks</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#16A34A] dark:text-[#22C55E] mt-1">
            {successfulSyncsCount}
          </div>
        </div>
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-4">
          <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">Failed / Credential Gaps</div>
          <div className="font-mono-tabular text-2xl font-bold text-[#DC2626] mt-1">{failedSyncsCount}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#D1DDD5] dark:border-[#25352A] pb-3">
        {(
          [
            ['products', 'Products'],
            ['companies', 'Manufacturers'],
            ['categories', 'Categories'],
            ['sync', 'Data Sources & Sync'],
            ['import', 'CSV / JSON Import'],
          ] as [AdminTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === key
                ? 'bg-[#16A34A] text-white'
                : 'border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] hover:border-[#16A34A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab: Products */}
      {tab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-5 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">
                {editingProductId ? 'Edit Product' : 'Add Product'}
              </h2>
              {editingProductId && (
                <button type="button" onClick={resetProductForm} className="text-xs text-[#16A34A] hover:underline">
                  Cancel edit
                </button>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Product title (e.g. TeSys Deca Contactor LC1D12P7)"
                className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={pCompanySlug}
                  onChange={(e) => setPCompanySlug(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
                <select
                  value={pCategorySlug}
                  onChange={(e) => setPCategorySlug(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={pModel}
                  onChange={(e) => setPModel(e.target.value)}
                  placeholder="Model number *"
                  className="px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
                />
                <input
                  type="text"
                  value={pPart}
                  onChange={(e) => setPPart(e.target.value)}
                  placeholder="Part number / SKU"
                  className="px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
                />
              </div>
              <input
                type="url"
                required
                value={pOfficialUrl}
                onChange={(e) => setPOfficialUrl(e.target.value)}
                placeholder="Official manufacturer product URL *"
                className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
              />
              <input
                type="url"
                value={pDatasheetUrl}
                onChange={(e) => setPDatasheetUrl(e.target.value)}
                placeholder="Official datasheet PDF URL (optional)"
                className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={pVoltage}
                  onChange={(e) => setPVoltage(e.target.value)}
                  placeholder="Voltage"
                  className="px-2.5 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
                />
                <input
                  type="text"
                  value={pCurrent}
                  onChange={(e) => setPCurrent(e.target.value)}
                  placeholder="Current"
                  className="px-2.5 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
                />
                <input
                  type="text"
                  value={pMounting}
                  onChange={(e) => setPMounting(e.target.value)}
                  placeholder="Mounting"
                  className="px-2.5 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
                />
              </div>
              <select
                value={pOrigin}
                onChange={(e) => setPOrigin(e.target.value as 'verified' | 'admin' | 'demo')}
                className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
              >
                <option value="admin">Origin: Admin Indexed</option>
                <option value="verified">Origin: Verified Record</option>
                <option value="demo">Origin: Demo Record</option>
              </select>
              <textarea
                rows={3}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                placeholder="Technical description..."
                className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
              />
              <button
                type="submit"
                disabled={savingProduct}
                className="w-full py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold disabled:opacity-50"
              >
                {savingProduct ? 'Saving...' : editingProductId ? 'Update Product' : 'Save Product'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D1DDD5] dark:border-[#25352A] font-display font-semibold text-sm">
              Indexed Products ({products.length})
            </div>
            <div className="divide-y divide-[#D1DDD5]/70 dark:divide-[#25352A]/70 max-h-[640px] overflow-y-auto">
              {products.map((p) => (
                <div key={p.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0B140E] dark:text-[#F5F7F5] truncate">{p.name}</div>
                    <div className="font-mono-tabular text-[#4B5E52] dark:text-[#9CA3A0] mt-0.5">
                      {p.companyName} · {p.modelNumber} · {p.recordOrigin}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={validatingUrl === p.id}
                      onClick={() => handleValidateUrl(p)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A]"
                    >
                      {validatingUrl === p.id ? 'Checking...' : 'Validate URL'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditProduct(p)}
                      aria-label={`Edit ${p.modelNumber}`}
                      className="p-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Delete ${p.modelNumber}`}
                      className="p-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] hover:border-[#DC2626] text-[#DC2626]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Companies */}
      {tab === 'companies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveCompany}
            className="lg:col-span-5 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-6 space-y-3 text-xs"
          >
            <h2 className="font-display text-lg font-semibold">
              {editingCompanyId ? 'Edit Manufacturer' : 'Add Manufacturer'}
            </h2>
            <input
              type="text"
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Manufacturer name *"
              className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
            />
            <input
              type="url"
              required
              value={cWebsite}
              onChange={(e) => setCWebsite(e.target.value)}
              placeholder="Official website URL *"
              className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
            />
            <input
              type="url"
              value={cLogoUrl}
              onChange={(e) => setCLogoUrl(e.target.value)}
              placeholder="Official logo image URL (optional)"
              className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={cIndustry}
                onChange={(e) => setCIndustry(e.target.value)}
                placeholder="Industry focus"
                className="px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
              />
              <input
                type="text"
                value={cHq}
                onChange={(e) => setCHq(e.target.value)}
                placeholder="Headquarters"
                className="px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
              />
            </div>
            <div className="flex items-center gap-2">
              <label>Brand accent:</label>
              <input type="color" value={cColor} onChange={(e) => setCColor(e.target.value)} />
            </div>
            <textarea
              rows={3}
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
              placeholder="Company description..."
              className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
            />
            <button
              type="submit"
              disabled={savingCompany}
              className="w-full py-2.5 rounded-lg bg-[#16A34A] text-white font-semibold"
            >
              {savingCompany ? 'Saving...' : 'Save Manufacturer'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] divide-y divide-[#D1DDD5]/70 dark:divide-[#25352A]/70 max-h-[580px] overflow-y-auto">
            {companies.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-[#4B5E52] dark:text-[#9CA3A0] truncate">{c.officialWebsite}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCompanyId(c.id);
                    setCName(c.name);
                    setCWebsite(c.officialWebsite);
                    setCLogoUrl(c.officialLogoUrl || '');
                    setCColor(c.brandColor || '#16A34A');
                    setCIndustry(c.industry);
                    setCHq(c.headquarters || '');
                    setCDesc(c.description);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A]"
                >
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Categories */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleAddCategory}
            className="lg:col-span-4 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-6 space-y-3 text-xs"
          >
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#16A34A]" />
              <span>Add Category</span>
            </h2>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name"
              className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
            />
            <textarea
              rows={3}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Category description..."
              className="w-full px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807]"
            />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-[#16A34A] text-white font-semibold">
              Save Category
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-4 space-y-1"
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Layers className="w-4 h-4 text-[#16A34A]" />
                  <span>{cat.name}</span>
                </div>
                <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">{cat.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Sync */}
      {tab === 'sync' && (
        <div className="space-y-6">
          {health && (
            <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-5 space-y-2 text-xs">
              <div className="font-semibold text-sm">External Partner API Credentials Status</div>
              <div className="flex flex-wrap gap-6 text-[#4B5E52] dark:text-[#9CA3A0]">
                <span>Nexar/Octopart: {health.integrations.nexarConfigured ? 'Configured' : 'Requires server credentials'}</span>
                <span>DigiKey API: {health.integrations.digikeyConfigured ? 'Configured' : 'Requires server credentials'}</span>
                <span>Mouser API: {health.integrations.mouserConfigured ? 'Configured' : 'Requires server credentials'}</span>
                <span>Sync Cron Secret: {health.integrations.syncCronConfigured ? 'Configured' : 'Requires SYNC_CRON_SECRET'}</span>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D1DDD5] dark:border-[#25352A] font-display font-semibold text-sm">
              Official Manufacturer Sources
            </div>
            <div className="divide-y divide-[#D1DDD5]/70 dark:divide-[#25352A]/70">
              {officialSources.map((src) => (
                <div key={src.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      {src.integrationStatus === 'active' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#D97706]" />
                      )}
                      <span>{src.companyName}</span>
                      <span className="font-mono-tabular text-xs font-normal text-[#4B5E52] dark:text-[#9CA3A0]">
                        ({src.sourceType} · {src.syncFrequency})
                      </span>
                    </div>
                    <div className="text-[#4B5E52] dark:text-[#9CA3A0]">
                      Status: <span className="font-medium">{src.integrationStatus}</span>
                      {src.lastSyncAt ? ` · Last checked ${src.lastSyncAt.slice(0, 19)}` : ''}
                    </div>
                    {src.notes && <div className="text-[#4B5E52] dark:text-[#9CA3A0]">{src.notes}</div>}
                  </div>

                  <button
                    type="button"
                    disabled={syncingSourceId === src.id}
                    onClick={() => handleRunSync(src)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold shrink-0 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingSourceId === src.id ? 'animate-spin' : ''}`} />
                    <span>{syncingSourceId === src.id ? 'Checking...' : 'Run Sync Check'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D1DDD5] dark:border-[#25352A] font-display font-semibold text-sm">
              Synchronization Logs ({syncLogs.length})
            </div>
            {syncLogs.length === 0 ? (
              <div className="p-6 text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
                No synchronization runs logged yet. Trigger a sync check above to verify live source status.
              </div>
            ) : (
              <div className="divide-y divide-[#D1DDD5]/70 dark:divide-[#25352A]/70">
                {syncLogs.map((log) => (
                  <div key={log.id} className="p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold">{log.companyName}</span> ·{' '}
                      <span className="font-mono-tabular">{log.status}</span> — {log.message}
                    </div>
                    <span className="font-mono-tabular text-[#4B5E52] dark:text-[#9CA3A0] shrink-0">
                      {log.createdAt.slice(0, 19)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Bulk Import */}
      {tab === 'import' && (
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 font-display text-lg font-semibold">
              <FileUp className="w-5 h-5 text-[#16A34A]" />
              <span>Bulk Product Import</span>
            </div>
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => setImportMode('json')}
                className={`px-3 py-1.5 rounded-lg border ${importMode === 'json' ? 'bg-[#16A34A] border-[#16A34A] text-white' : 'border-[#D1DDD5] dark:border-[#25352A]'}`}
              >
                JSON
              </button>
              <button
                type="button"
                onClick={() => setImportMode('csv')}
                className={`px-3 py-1.5 rounded-lg border ${importMode === 'csv' ? 'bg-[#16A34A] border-[#16A34A] text-white' : 'border-[#D1DDD5] dark:border-[#25352A]'}`}
              >
                CSV
              </button>
            </div>
          </div>

          <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
            {importMode === 'json'
              ? 'Paste a JSON array of objects with fields: company, category, name, modelNumber, partNumber, officialProductUrl, datasheetUrl, voltage, current, description.'
              : 'Paste CSV with header row: company,category,name,modelNumber,partNumber,officialProductUrl,voltage,current'}
          </p>

          <textarea
            rows={8}
            value={importPayload}
            onChange={(e) => setImportPayload(e.target.value)}
            placeholder={
              importMode === 'json'
                ? '[{"company":"Siemens","category":"PLC Controllers","name":"SIMATIC S7-1200 CPU 1212C","modelNumber":"CPU 1212C","partNumber":"6ES7212-1AE40-0XB0","officialProductUrl":"https://mall.industry.siemens.com/mall/en/WW/Catalog/Product/6ES7212-1AE40-0XB0","voltage":"24V DC"}]'
                : 'company,category,name,modelNumber,partNumber,officialProductUrl,voltage,current'
            }
            className="w-full p-3 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807] font-mono-tabular text-xs"
          />

          <button
            type="button"
            disabled={importing}
            onClick={handleBulkImport}
            className="px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold disabled:opacity-50"
          >
            {importing ? 'Importing...' : `Import ${importMode.toUpperCase()} Records`}
          </button>

          {importErrors.length > 0 && (
            <div className="rounded-lg border border-[#DC2626] p-3 text-xs text-[#FCA5A5] space-y-1">
              {importErrors.map((err, i) => (
                <div key={i}>{err}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold">Confirm Delete</h3>
            <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0]">
              Remove <span className="font-semibold text-[#0B140E] dark:text-[#F5F7F5]">{deleteTarget.name}</span> ({deleteTarget.modelNumber}) from Firestore?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                className="px-4 py-2 rounded-lg bg-[#DC2626] text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
