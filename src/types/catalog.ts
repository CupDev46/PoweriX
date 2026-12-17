export type Language = 'en' | 'ar' | 'fr';
export type ThemeMode = 'dark' | 'light';

export type RecordOrigin = 'verified' | 'starter' | 'admin' | 'demo';
export type ProductStatus = 'active' | 'discontinued' | 'draft' | 'archived';
export type CompanyStatus = 'active' | 'draft' | 'archived';

export interface ProductSpecifications {
  voltage?: string;
  current?: string;
  power?: string;
  frequency?: string;
  poles?: string;
  ioCount?: string;
  dimensions?: string;
  protocols?: string;
  mountingType?: string;
  series?: string;
  protectionRating?: string;
  operatingTemp?: string;
  [key: string]: string | undefined;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  officialWebsite: string;
  officialLogoUrl?: string;
  brandColor: string;
  description: string;
  industry: string;
  headquarters?: string;
  status: CompanyStatus;
  recordOrigin: RecordOrigin;
  visibility: 'public' | 'private';
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId?: string;
  description: string;
  visibility: 'public' | 'private';
  createdAt: string;
}

export interface ProductDocument {
  id: string;
  productId: string;
  documentName: string;
  documentUrl: string;
  documentType: 'datasheet' | 'catalog' | 'manual' | 'certificate';
  sourceUrl?: string;
  visibility: 'public' | 'private';
  createdAt: string;
}

export interface Product {
  id: string;
  companyId: string;
  companyName: string;
  companySlug: string;
  name: string;
  slug: string;
  modelNumber: string;
  partNumber: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  description: string;
  imageUrl?: string;
  officialProductUrl: string;
  datasheetUrl?: string;
  specifications: ProductSpecifications;
  status: ProductStatus;
  recordOrigin: RecordOrigin;
  visibility: 'public' | 'private';
  sourceUrl?: string;
  lastVerifiedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfficialSource {
  id: string;
  companyId: string;
  companyName: string;
  sourceType: 'official_api' | 'csv_feed' | 'xml_feed' | 'official_catalog' | 'manual';
  sourceUrl: string;
  integrationStatus: 'active' | 'requires_credentials' | 'manual_only' | 'error';
  lastSyncAt?: string;
  syncFrequency: 'daily' | 'weekly' | 'manual';
  notes?: string;
  visibility: 'public' | 'private';
  updatedAt: string;
}

export interface SyncLog {
  id: string;
  sourceId: string;
  companyName: string;
  status: 'success' | 'failed' | 'skipped' | 'attention_required';
  recordsChecked: number;
  recordsUpdated: number;
  message: string;
  executedBy: string;
  createdAt: string;
}

export interface FavoriteItem {
  id: string;
  userId: string;
  productId: string;
  productSlug: string;
  productName: string;
  modelNumber: string;
  companyName: string;
  createdAt: string;
}

export interface SearchHistoryItem {
  id: string;
  userId?: string;
  query: string;
  resultCount: number;
  createdAt: string;
}

export interface SearchFilters {
  query?: string;
  companySlugs?: string[];
  categorySlugs?: string[];
  voltage?: string;
  current?: string;
  poles?: string;
  mountingType?: string;
  protocol?: string;
  hasDatasheet?: boolean;
  hasOfficialPage?: boolean;
  recentlyUpdated?: boolean;
  sort?: 'relevance' | 'alphabetical' | 'recent';
  page?: number;
  pageSize?: number;
}

export interface SearchResponse {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: {
    companies: { slug: string; name: string; count: number }[];
    categories: { slug: string; name: string; count: number }[];
  };
  normalizedQuery: string;
  externalProvidersUsed?: string[];
  externalErrors?: string[];
}
