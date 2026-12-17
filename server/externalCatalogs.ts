import { getFallbackProductImage } from '../src/data/verifiedCatalog.ts';
import { slugify, safeExternalHref } from '../src/lib/urlSafety.ts';
import type { Product, ProductSpecifications } from '../src/types/catalog.ts';

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

let nexarTokenCache: CachedToken | null = null;
let digikeyTokenCache: CachedToken | null = null;

export function getExternalIntegrationFlags() {
  return {
    nexarConfigured: Boolean(process.env.NEXAR_CLIENT_ID && process.env.NEXAR_CLIENT_SECRET),
    digikeyConfigured: Boolean(process.env.DIGIKEY_CLIENT_ID && process.env.DIGIKEY_CLIENT_SECRET),
    mouserConfigured: Boolean(process.env.MOUSER_SEARCH_API_KEY),
    syncCronConfigured: Boolean(process.env.SYNC_CRON_SECRET),
  };
}

async function getNexarToken(): Promise<string | null> {
  const clientId = process.env.NEXAR_CLIENT_ID;
  const clientSecret = process.env.NEXAR_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  if (nexarTokenCache && Date.now() < nexarTokenCache.expiresAtMs - 60_000) {
    return nexarTokenCache.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
    scope: 'supply.domain',
  });

  const res = await fetch('https://identity.nexar.com/connect/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) {
    throw new Error(`Nexar token request failed (${res.status})`);
  }
  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) throw new Error('Nexar token missing access_token');
  nexarTokenCache = {
    accessToken: json.access_token,
    expiresAtMs: Date.now() + Number(json.expires_in || 3600) * 1000,
  };
  return nexarTokenCache.accessToken;
}

async function getDigiKeyToken(): Promise<string | null> {
  const clientId = process.env.DIGIKEY_CLIENT_ID;
  const clientSecret = process.env.DIGIKEY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  if (digikeyTokenCache && Date.now() < digikeyTokenCache.expiresAtMs - 60_000) {
    return digikeyTokenCache.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch('https://api.digikey.com/v1/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) {
    throw new Error(`DigiKey token request failed (${res.status})`);
  }
  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) throw new Error('DigiKey token missing access_token');
  digikeyTokenCache = {
    accessToken: json.access_token,
    expiresAtMs: Date.now() + Number(json.expires_in || 1800) * 1000,
  };
  return digikeyTokenCache.accessToken;
}

function normalizeSpecKey(rawName: string, rawVal: string, specs: ProductSpecifications) {
  const k = rawName.toLowerCase();
  if (!rawVal) return;
  if (k.includes('voltage') && !specs.voltage) specs.voltage = rawVal;
  else if (k.includes('current') && !specs.current) specs.current = rawVal;
  else if (k.includes('power') && !specs.power) specs.power = rawVal;
  else if (k.includes('frequency') && !specs.frequency) specs.frequency = rawVal;
  else if ((k.includes('mounting') || k.includes('package')) && !specs.mountingType) specs.mountingType = rawVal;
  else if (k.includes('series') && !specs.series) specs.series = rawVal;
  else if (k.includes('operating temp') && !specs.operatingTemp) specs.operatingTemp = rawVal;
  else if (k.includes('dimension') && !specs.dimensions) specs.dimensions = rawVal;
}

export async function searchNexarCatalog(queryText: string, limit = 6): Promise<Product[]> {
  const token = await getNexarToken();
  if (!token) return [];

  const gql = `
    query PowerixSearch($q: String!, $limit: Int!) {
      supSearch(q: $q, limit: $limit) {
        results {
          part {
            mpn
            name
            shortDescription
            manufacturer { name homepageUrl }
            category { name }
            octopartUrl
            bestDatasheet { url }
            bestImage { url }
            specs { attribute { name } displayValue }
          }
        }
      }
    }
  `;

  const res = await fetch('https://api.nexar.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: gql, variables: { q: queryText, limit } }),
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw new Error(`Nexar search failed (${res.status})`);
  const json = (await res.json()) as {
    data?: {
      supSearch?: {
        results?: Array<{
          part?: {
            mpn?: string;
            name?: string;
            shortDescription?: string;
            manufacturer?: { name?: string; homepageUrl?: string };
            category?: { name?: string };
            octopartUrl?: string;
            bestDatasheet?: { url?: string };
            bestImage?: { url?: string };
            specs?: Array<{ attribute?: { name?: string }; displayValue?: string }>;
          };
        }>;
      };
    };
  };

  const now = new Date().toISOString();
  const out: Product[] = [];
  for (const r of json.data?.supSearch?.results || []) {
    const p = r.part;
    if (!p?.mpn || !p.manufacturer?.name) continue;
    const coName = p.manufacturer.name;
    const coSlug = slugify(coName) || 'manufacturer';
    const catName = p.category?.name || 'Electronic Components';
    const catSlug = slugify(catName) || 'semiconductors';
    const officialUrl =
      safeExternalHref(p.octopartUrl) || safeExternalHref(p.manufacturer.homepageUrl);
    if (!officialUrl) continue;

    const specs: ProductSpecifications = {};
    for (const s of p.specs || []) {
      if (s.attribute?.name && s.displayValue) {
        normalizeSpecKey(s.attribute.name, s.displayValue, specs);
      }
    }

    const id = `nexar-${slugify(`${coSlug}-${p.mpn}`)}`.slice(0, 120);
    out.push({
      id,
      companyId: `co-${coSlug}`,
      companyName: coName,
      companySlug: coSlug,
      name: p.name || `${coName} ${p.mpn}`,
      slug: slugify(`${coSlug}-${p.mpn}-${p.name || ''}`).slice(0, 175) || id,
      modelNumber: p.mpn,
      partNumber: p.mpn,
      categoryId: `cat-${catSlug}`,
      categoryName: catName,
      categorySlug: catSlug,
      description: p.shortDescription || `${coName} ${p.mpn} (${catName})`,
      imageUrl: safeExternalHref(p.bestImage?.url) || getFallbackProductImage(catSlug, catName),
      officialProductUrl: officialUrl,
      datasheetUrl: safeExternalHref(p.bestDatasheet?.url) || undefined,
      specifications: specs,
      status: 'active',
      recordOrigin: 'verified',
      visibility: 'public',
      sourceUrl: 'https://api.nexar.com',
      lastVerifiedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  }
  return out;
}

export async function searchDigiKeyCatalog(queryText: string, limit = 6): Promise<Product[]> {
  const clientId = process.env.DIGIKEY_CLIENT_ID;
  const token = await getDigiKeyToken();
  if (!clientId || !token) return [];

  const res = await fetch('https://api.digikey.com/products/v4/search/keyword', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-DIGIKEY-Client-Id': clientId,
      'X-DIGIKEY-Locale-Site': 'US',
      'X-DIGIKEY-Locale-Language': 'en',
      'X-DIGIKEY-Locale-Currency': 'USD',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ Keywords: queryText, Limit: limit, Offset: 0 }),
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw new Error(`DigiKey search failed (${res.status})`);
  const json = (await res.json()) as {
    Products?: Array<{
      ManufacturerProductNumber?: string;
      Manufacturer?: { Name?: string };
      Description?: { ProductDescription?: string; DetailedDescription?: string };
      ProductUrl?: string;
      DatasheetUrl?: string;
      PhotoUrl?: string;
      Category?: { Name?: string };
      Parameters?: Array<{ ParameterText?: string; ValueText?: string }>;
    }>;
  };

  const now = new Date().toISOString();
  const out: Product[] = [];
  for (const p of json.Products || []) {
    if (!p.ManufacturerProductNumber || !p.Manufacturer?.Name) continue;
    const coName = p.Manufacturer.Name;
    const coSlug = slugify(coName) || 'manufacturer';
    const catName = p.Category?.Name || 'Electronic Components';
    const catSlug = slugify(catName) || 'semiconductors';
    const officialUrl = safeExternalHref(p.ProductUrl);
    if (!officialUrl) continue;

    const specs: ProductSpecifications = {};
    for (const param of p.Parameters || []) {
      if (param.ParameterText && param.ValueText) {
        normalizeSpecKey(param.ParameterText, param.ValueText, specs);
      }
    }

    const mpn = p.ManufacturerProductNumber;
    const id = `dk-${slugify(`${coSlug}-${mpn}`)}`.slice(0, 120);
    out.push({
      id,
      companyId: `co-${coSlug}`,
      companyName: coName,
      companySlug: coSlug,
      name: p.Description?.ProductDescription || `${coName} ${mpn}`,
      slug: slugify(`${coSlug}-${mpn}`).slice(0, 175) || id,
      modelNumber: mpn,
      partNumber: mpn,
      categoryId: `cat-${catSlug}`,
      categoryName: catName,
      categorySlug: catSlug,
      description: p.Description?.DetailedDescription || p.Description?.ProductDescription || `${coName} ${mpn}`,
      imageUrl: safeExternalHref(p.PhotoUrl) || getFallbackProductImage(catSlug, catName),
      officialProductUrl: officialUrl,
      datasheetUrl: safeExternalHref(p.DatasheetUrl) || undefined,
      specifications: specs,
      status: 'active',
      recordOrigin: 'verified',
      visibility: 'public',
      sourceUrl: 'https://api.digikey.com',
      lastVerifiedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  }
  return out;
}

export async function searchMouserCatalog(queryText: string, limit = 6): Promise<Product[]> {
  const apiKey = process.env.MOUSER_SEARCH_API_KEY;
  if (!apiKey) return [];

  const res = await fetch(
    `https://api.mouser.com/api/v1/search/keyword?apiKey=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        SearchByKeywordRequest: {
          keyword: queryText,
          records: limit,
          startingRecord: 0,
          searchOptions: 'None',
          searchWithYourSignUpLanguage: 'English',
        },
      }),
      signal: AbortSignal.timeout(7000),
    },
  );
  if (!res.ok) throw new Error(`Mouser search failed (${res.status})`);
  const json = (await res.json()) as {
    SearchResults?: {
      Parts?: Array<{
        Manufacturer?: string;
        ManufacturerPartNumber?: string;
        MouserPartNumber?: string;
        Description?: string;
        Category?: string;
        DataSheetUrl?: string;
        ProductDetailUrl?: string;
        ImagePath?: string;
        ProductAttributes?: Array<{ AttributeName?: string; AttributeValue?: string }>;
      }>;
    };
  };

  const now = new Date().toISOString();
  const out: Product[] = [];
  for (const p of json.SearchResults?.Parts || []) {
    if (!p.ManufacturerPartNumber || !p.Manufacturer) continue;
    const coName = p.Manufacturer;
    const coSlug = slugify(coName) || 'manufacturer';
    const catName = p.Category || 'Electronic Components';
    const catSlug = slugify(catName) || 'semiconductors';
    const officialUrl = safeExternalHref(p.ProductDetailUrl);
    if (!officialUrl) continue;

    const specs: ProductSpecifications = {};
    for (const attr of p.ProductAttributes || []) {
      if (attr.AttributeName && attr.AttributeValue) {
        normalizeSpecKey(attr.AttributeName, attr.AttributeValue, specs);
      }
    }

    const mpn = p.ManufacturerPartNumber;
    const id = `mouser-${slugify(`${coSlug}-${mpn}`)}`.slice(0, 120);
    out.push({
      id,
      companyId: `co-${coSlug}`,
      companyName: coName,
      companySlug: coSlug,
      name: p.Description || `${coName} ${mpn}`,
      slug: slugify(`${coSlug}-${mpn}`).slice(0, 175) || id,
      modelNumber: mpn,
      partNumber: p.MouserPartNumber || mpn,
      categoryId: `cat-${catSlug}`,
      categoryName: catName,
      categorySlug: catSlug,
      description: p.Description || `${coName} ${mpn}`,
      imageUrl: safeExternalHref(p.ImagePath) || getFallbackProductImage(catSlug, catName),
      officialProductUrl: officialUrl,
      datasheetUrl: safeExternalHref(p.DataSheetUrl) || undefined,
      specifications: specs,
      status: 'active',
      recordOrigin: 'verified',
      visibility: 'public',
      sourceUrl: 'https://api.mouser.com',
      lastVerifiedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  }
  return out;
}

export async function queryConfiguredExternalCatalogs(queryText: string): Promise<{
  products: Product[];
  providersUsed: string[];
  errors: string[];
}> {
  if (!queryText.trim()) {
    return { products: [], providersUsed: [], errors: [] };
  }

  const flags = getExternalIntegrationFlags();
  const tasks: Array<{ name: string; run: Promise<Product[]> }> = [];

  if (flags.nexarConfigured) {
    tasks.push({ name: 'Nexar', run: searchNexarCatalog(queryText, 6) });
  }
  if (flags.digikeyConfigured) {
    tasks.push({ name: 'DigiKey', run: searchDigiKeyCatalog(queryText, 6) });
  }
  if (flags.mouserConfigured) {
    tasks.push({ name: 'Mouser', run: searchMouserCatalog(queryText, 6) });
  }

  if (tasks.length === 0) {
    return { products: [], providersUsed: [], errors: [] };
  }

  const settled = await Promise.allSettled(tasks.map((t) => t.run));
  const products: Product[] = [];
  const providersUsed: string[] = [];
  const errors: string[] = [];

  settled.forEach((result, idx) => {
    const providerName = tasks[idx].name;
    if (result.status === 'fulfilled') {
      providersUsed.push(providerName);
      products.push(...result.value);
    } else {
      errors.push(`${providerName}: ${result.reason instanceof Error ? result.reason.message : 'Request failed'}`);
    }
  });

  return { products, providersUsed, errors };
}
