import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';
import type {
  Category,
  Company,
  FavoriteItem,
  OfficialSource,
  Product,
  SearchHistoryItem,
  SyncLog,
} from '../types/catalog.ts';

function toIsoString(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function fetchPublicCatalogFromFirestore(): Promise<{
  companies: Company[];
  categories: Category[];
  products: Product[];
  sources: OfficialSource[];
}> {
  const companies: Company[] = [];
  const categories: Category[] = [];
  const products: Product[] = [];
  const sources: OfficialSource[] = [];

  try {
    const compQ = query(collection(db, 'companies'), where('visibility', '==', 'public'), limit(100));
    const compSnap = await getDocs(compQ);
    compSnap.forEach((d) => {
      const data = d.data();
      companies.push({
        ...(data as Company),
        id: d.id,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      });
    });
  } catch (error) {
    console.warn('Firestore companies read skipped or failed:', error);
  }

  try {
    const catQ = query(collection(db, 'categories'), where('visibility', '==', 'public'), limit(100));
    const catSnap = await getDocs(catQ);
    catSnap.forEach((d) => {
      const data = d.data();
      categories.push({
        ...(data as Category),
        id: d.id,
        createdAt: toIsoString(data.createdAt),
      });
    });
  } catch (error) {
    console.warn('Firestore categories read skipped or failed:', error);
  }

  try {
    const prodQ = query(collection(db, 'products'), where('visibility', '==', 'public'), limit(200));
    const prodSnap = await getDocs(prodQ);
    prodSnap.forEach((d) => {
      const data = d.data();
      products.push({
        ...(data as Product),
        id: d.id,
        lastVerifiedAt: toIsoString(data.lastVerifiedAt),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      });
    });
  } catch (error) {
    console.warn('Firestore products read skipped or failed:', error);
  }

  try {
    const srcQ = query(collection(db, 'official_sources'), where('visibility', '==', 'public'), limit(100));
    const srcSnap = await getDocs(srcQ);
    srcSnap.forEach((d) => {
      const data = d.data();
      sources.push({
        ...(data as OfficialSource),
        id: d.id,
        updatedAt: toIsoString(data.updatedAt),
      });
    });
  } catch (error) {
    console.warn('Firestore official_sources read skipped or failed:', error);
  }

  return { companies, categories, products, sources };
}

export async function upsertUserProfile(uid: string, email: string, displayName?: string, preferredLanguage = 'en'): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    const existing = await getDoc(userRef);
    if (existing.exists()) {
      await updateDoc(userRef, {
        displayName: displayName || '',
        preferredLanguage,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        uid,
        email,
        displayName: displayName || '',
        preferredLanguage,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserFavorites(uid: string): Promise<FavoriteItem[]> {
  const path = 'favorites';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        productId: String(data.productId),
        productSlug: String(data.productSlug),
        productName: String(data.productName),
        modelNumber: String(data.modelNumber),
        companyName: String(data.companyName),
        createdAt: toIsoString(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addUserFavorite(uid: string, product: Product): Promise<FavoriteItem> {
  const favId = `${uid}_${product.id}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `favorites/${favId}`;
  try {
    await setDoc(doc(db, 'favorites', favId), {
      userId: uid,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name.slice(0, 180),
      modelNumber: product.modelNumber.slice(0, 100),
      companyName: product.companyName.slice(0, 120),
      createdAt: serverTimestamp(),
    });
    return {
      id: favId,
      userId: uid,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      modelNumber: product.modelNumber,
      companyName: product.companyName,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeUserFavorite(favId: string): Promise<void> {
  const path = `favorites/${favId}`;
  try {
    await deleteDoc(doc(db, 'favorites', favId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserSearchHistory(uid: string): Promise<SearchHistoryItem[]> {
  const path = 'search_history';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        query: String(data.query),
        resultCount: Number(data.resultCount || 0),
        createdAt: toIsoString(data.createdAt),
      };
    });
  } catch {
    // Fallback without orderBy index if composite index isn't built yet
    try {
      const q = query(collection(db, path), where('userId', '==', uid), limit(20));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            query: String(data.query),
            resultCount: Number(data.resultCount || 0),
            createdAt: toIsoString(data.createdAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function recordUserSearchHistory(uid: string, qText: string, resultCount: number): Promise<void> {
  const id = `${uid}_${Date.now()}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `search_history/${id}`;
  try {
    await setDoc(doc(db, 'search_history', id), {
      userId: uid,
      query: qText.trim().slice(0, 200),
      resultCount,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminSaveCompany(company: Company, isNew: boolean): Promise<void> {
  const path = `companies/${company.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'companies', company.id), {
        id: company.id,
        name: company.name.slice(0, 120),
        slug: company.slug.slice(0, 120),
        officialWebsite: company.officialWebsite.slice(0, 300),
        ...(company.officialLogoUrl ? { officialLogoUrl: company.officialLogoUrl.slice(0, 400) } : {}),
        brandColor: (company.brandColor || '#16A34A').slice(0, 20),
        description: company.description.slice(0, 1000),
        industry: company.industry.slice(0, 120),
        ...(company.headquarters ? { headquarters: company.headquarters.slice(0, 120) } : {}),
        status: company.status,
        recordOrigin: company.recordOrigin,
        visibility: company.visibility,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'companies', company.id), {
        name: company.name.slice(0, 120),
        slug: company.slug.slice(0, 120),
        officialWebsite: company.officialWebsite.slice(0, 300),
        ...(company.officialLogoUrl ? { officialLogoUrl: company.officialLogoUrl.slice(0, 400) } : {}),
        brandColor: (company.brandColor || '#16A34A').slice(0, 20),
        description: company.description.slice(0, 1000),
        industry: company.industry.slice(0, 120),
        ...(company.headquarters ? { headquarters: company.headquarters.slice(0, 120) } : {}),
        status: company.status,
        recordOrigin: company.recordOrigin,
        visibility: company.visibility,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminSaveProduct(product: Product, isNew: boolean): Promise<void> {
  const path = `products/${product.id}`;
  const cleanSpecs: Record<string, string> = {};
  for (const [k, v] of Object.entries(product.specifications || {})) {
    if (v && Object.keys(cleanSpecs).length < 25) {
      cleanSpecs[k] = String(v).slice(0, 120);
    }
  }
  const basePayload = {
    id: product.id,
    companyId: product.companyId.slice(0, 128),
    companyName: product.companyName.slice(0, 120),
    companySlug: product.companySlug.slice(0, 120),
    name: product.name.slice(0, 180),
    slug: product.slug.slice(0, 180),
    modelNumber: product.modelNumber.slice(0, 100),
    partNumber: product.partNumber.slice(0, 100),
    categoryId: product.categoryId.slice(0, 128),
    categoryName: product.categoryName.slice(0, 100),
    categorySlug: product.categorySlug.slice(0, 100),
    description: product.description.slice(0, 2500),
    ...(product.imageUrl ? { imageUrl: product.imageUrl.slice(0, 500) } : {}),
    officialProductUrl: product.officialProductUrl.slice(0, 500),
    ...(product.datasheetUrl ? { datasheetUrl: product.datasheetUrl.slice(0, 500) } : {}),
    specifications: cleanSpecs,
    status: product.status,
    recordOrigin: product.recordOrigin,
    visibility: product.visibility,
    ...(product.sourceUrl ? { sourceUrl: product.sourceUrl.slice(0, 500) } : {}),
    lastVerifiedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'products', product.id), {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'products', product.id), basePayload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSaveCategory(category: Category): Promise<void> {
  const path = `categories/${category.id}`;
  try {
    await setDoc(doc(db, 'categories', category.id), {
      id: category.id,
      name: category.name.slice(0, 100),
      slug: category.slug.slice(0, 100),
      description: category.description.slice(0, 500),
      visibility: category.visibility,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminSaveOfficialSource(source: OfficialSource): Promise<void> {
  const path = `official_sources/${source.id}`;
  try {
    await setDoc(doc(db, 'official_sources', source.id), {
      id: source.id,
      companyId: source.companyId.slice(0, 128),
      companyName: source.companyName.slice(0, 120),
      sourceType: source.sourceType,
      sourceUrl: source.sourceUrl.slice(0, 500),
      integrationStatus: source.integrationStatus,
      ...(source.lastSyncAt ? { lastSyncAt: source.lastSyncAt.slice(0, 64) } : {}),
      syncFrequency: source.syncFrequency,
      ...(source.notes ? { notes: source.notes.slice(0, 500) } : {}),
      visibility: source.visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminLogSyncEvent(log: Omit<SyncLog, 'createdAt'>): Promise<void> {
  const path = `sync_logs/${log.id}`;
  try {
    await setDoc(doc(db, 'sync_logs', log.id), {
      id: log.id,
      sourceId: log.sourceId.slice(0, 128),
      companyName: log.companyName.slice(0, 120),
      status: log.status,
      recordsChecked: log.recordsChecked,
      recordsUpdated: log.recordsUpdated,
      message: log.message.slice(0, 600),
      executedBy: (auth.currentUser?.email || log.executedBy).slice(0, 128),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAdminSyncLogs(): Promise<SyncLog[]> {
  const path = 'sync_logs';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          ...(data as SyncLog),
          id: d.id,
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
