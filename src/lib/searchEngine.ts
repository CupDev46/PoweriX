import type { Product, SearchFilters, SearchResponse } from '../types/catalog.ts';

export function normalizeQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/\s+/g, ' ');
}

function compactToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function trigrams(value: string): Set<string> {
  const padded = `  ${value.toLowerCase()} `;
  const set = new Set<string>();
  for (let i = 0; i <= padded.length - 3; i++) {
    set.add(padded.slice(i, i + 3));
  }
  return set;
}

function trigramSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  const ta = trigrams(a);
  const tb = trigrams(b);
  let intersection = 0;
  for (const t of ta) {
    if (tb.has(t)) intersection++;
  }
  return (2 * intersection) / (ta.size + tb.size);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > 3) return 4;

  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[b.length];
}

export function scoreProductMatch(product: Product, normalizedQuery: string): number {
  if (!normalizedQuery) return 1;

  const qCompact = compactToken(normalizedQuery);
  const model = product.modelNumber.toLowerCase();
  const part = product.partNumber.toLowerCase();
  const modelCompact = compactToken(product.modelNumber);
  const partCompact = compactToken(product.partNumber);
  const name = product.name.toLowerCase();
  const company = product.companyName.toLowerCase();
  const category = product.categoryName.toLowerCase();
  const desc = product.description.toLowerCase();
  const specsText = Object.values(product.specifications || {})
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  let score = 0;

  // Exact or prefix model / part number priority
  if (model === normalizedQuery || part === normalizedQuery || (qCompact.length >= 3 && (modelCompact === qCompact || partCompact === qCompact))) {
    score += 1000;
  } else if (model.startsWith(normalizedQuery) || part.startsWith(normalizedQuery) || (qCompact.length >= 3 && (modelCompact.startsWith(qCompact) || partCompact.startsWith(qCompact)))) {
    score += 750;
  } else if (model.includes(normalizedQuery) || part.includes(normalizedQuery) || (qCompact.length >= 3 && (modelCompact.includes(qCompact) || partCompact.includes(qCompact)))) {
    score += 550;
  }

  // Exact phrase in name/company/category
  if (name.includes(normalizedQuery)) score += 320;
  if (company.includes(normalizedQuery)) score += 220;
  if (category.includes(normalizedQuery)) score += 180;
  if (specsText.includes(normalizedQuery)) score += 140;
  if (desc.includes(normalizedQuery)) score += 90;

  // Token-by-token matching (handles multi-term queries like "Circuit Breaker 3P 16A")
  const tokens = normalizedQuery.split(' ').filter((t) => t.length >= 2);
  if (tokens.length > 0) {
    const searchableBlob = `${name} ${model} ${part} ${company} ${category} ${specsText} ${desc}`;
    const blobWords = searchableBlob.split(/[\s,/()-]+/).filter(Boolean);
    let matchedTokens = 0;
    let fuzzyBonus = 0;

    for (const token of tokens) {
      const tokenCompact = compactToken(token);
      if (
        model.includes(token) ||
        part.includes(token) ||
        (tokenCompact.length >= 3 && (modelCompact.includes(tokenCompact) || partCompact.includes(tokenCompact)))
      ) {
        matchedTokens++;
        score += 120;
        continue;
      }
      if (searchableBlob.includes(token)) {
        matchedTokens++;
        score += 75;
        continue;
      }
      // Fuzzy spelling-mistake tolerance on words of length >= 4
      if (token.length >= 4) {
        let bestDist = 99;
        for (const w of blobWords) {
          if (Math.abs(w.length - token.length) > 2) continue;
          const dist = levenshtein(token, w);
          if (dist < bestDist) bestDist = dist;
          if (dist <= 1) break;
        }
        const maxAllowed = token.length >= 7 ? 2 : 1;
        if (bestDist <= maxAllowed) {
          matchedTokens += 0.85;
          fuzzyBonus += 45;
        }
      }
    }

    if (matchedTokens >= tokens.length) {
      score += 240 + fuzzyBonus;
    } else if (matchedTokens > 0) {
      score += matchedTokens * 40 + fuzzyBonus;
    }
  }

  // Trigram similarity fallback for partial typos
  if (score === 0 && normalizedQuery.length >= 3) {
    const sim = Math.max(
      trigramSimilarity(normalizedQuery, product.name),
      trigramSimilarity(normalizedQuery, product.modelNumber),
      trigramSimilarity(normalizedQuery, product.companyName),
      trigramSimilarity(normalizedQuery, product.categoryName),
    );
    if (sim >= 0.24) {
      score = Math.round(sim * 200);
    }
  }

  return score;
}

export function executeCatalogSearch(allProducts: Product[], filters: SearchFilters): SearchResponse {
  const normalized = normalizeQuery(filters.query || '');
  const activeProducts = allProducts.filter((p) => p.status !== 'archived' && p.visibility === 'public');

  // Step 1: Query matching & relevance scoring
  const scored = activeProducts
    .map((product) => ({
      product,
      score: scoreProductMatch(product, normalized),
    }))
    .filter(({ score }) => (normalized ? score > 0 : true));

  // Step 2: Facet counts before company/category narrowing (or after query)
  const companyFacetMap = new Map<string, { slug: string; name: string; count: number }>();
  const categoryFacetMap = new Map<string, { slug: string; name: string; count: number }>();
  for (const { product } of scored) {
    const prevCo = companyFacetMap.get(product.companySlug);
    companyFacetMap.set(product.companySlug, {
      slug: product.companySlug,
      name: product.companyName,
      count: (prevCo?.count ?? 0) + 1,
    });
    const prevCat = categoryFacetMap.get(product.categorySlug);
    categoryFacetMap.set(product.categorySlug, {
      slug: product.categorySlug,
      name: product.categoryName,
      count: (prevCat?.count ?? 0) + 1,
    });
  }

  // Step 3: Apply sidebar filters
  const filtered = scored.filter(({ product }) => {
    if (filters.companySlugs && filters.companySlugs.length > 0) {
      if (!filters.companySlugs.includes(product.companySlug)) return false;
    }
    if (filters.categorySlugs && filters.categorySlugs.length > 0) {
      if (!filters.categorySlugs.includes(product.categorySlug)) return false;
    }
    if (filters.voltage) {
      const v = (product.specifications?.voltage || '').toLowerCase();
      if (!v.includes(filters.voltage.toLowerCase())) return false;
    }
    if (filters.current) {
      const c = (product.specifications?.current || '').toLowerCase();
      if (!c.includes(filters.current.toLowerCase())) return false;
    }
    if (filters.poles) {
      const p = (product.specifications?.poles || '').toLowerCase();
      if (!p.includes(filters.poles.toLowerCase())) return false;
    }
    if (filters.mountingType) {
      const m = (product.specifications?.mountingType || '').toLowerCase();
      if (!m.includes(filters.mountingType.toLowerCase())) return false;
    }
    if (filters.protocol) {
      const pr = (product.specifications?.protocols || '').toLowerCase();
      if (!pr.includes(filters.protocol.toLowerCase())) return false;
    }
    if (filters.hasDatasheet && !product.datasheetUrl) return false;
    if (filters.hasOfficialPage && !product.officialProductUrl) return false;
    if (filters.recentlyUpdated) {
      const updatedMs = new Date(product.updatedAt).getTime();
      const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 60;
      if (Number.isFinite(updatedMs) && updatedMs < cutoff) return false;
    }
    return true;
  });

  // Step 4: Sorting
  const sortMode = filters.sort || 'relevance';
  filtered.sort((a, b) => {
    if (sortMode === 'alphabetical') {
      return a.product.name.localeCompare(b.product.name);
    }
    if (sortMode === 'recent') {
      return new Date(b.product.updatedAt).getTime() - new Date(a.product.updatedAt).getTime();
    }
    if (b.score !== a.score) return b.score - a.score;
    return a.product.name.localeCompare(b.product.name);
  });

  const pageSize = Math.max(1, Math.min(48, filters.pageSize || 12));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(totalPages, filters.page || 1));
  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize).map((x) => x.product);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    facets: {
      companies: Array.from(companyFacetMap.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      categories: Array.from(categoryFacetMap.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    },
    normalizedQuery: normalized,
  };
}

export function getSearchSuggestions(allProducts: Product[], rawQuery: string, maxResults = 7): {
  type: 'product' | 'manufacturer' | 'category';
  label: string;
  sublabel: string;
  query: string;
  slug?: string;
}[] {
  const q = normalizeQuery(rawQuery);
  if (!q) return [];

  const suggestions: {
    type: 'product' | 'manufacturer' | 'category';
    label: string;
    sublabel: string;
    query: string;
    slug?: string;
    score: number;
  }[] = [];

  const seenCompanies = new Set<string>();
  const seenCategories = new Set<string>();

  for (const p of allProducts) {
    if (p.companyName.toLowerCase().includes(q) && !seenCompanies.has(p.companySlug)) {
      seenCompanies.add(p.companySlug);
      suggestions.push({
        type: 'manufacturer',
        label: p.companyName,
        sublabel: 'Manufacturer',
        query: p.companyName,
        slug: p.companySlug,
        score: p.companyName.toLowerCase().startsWith(q) ? 900 : 600,
      });
    }
    if (p.categoryName.toLowerCase().includes(q) && !seenCategories.has(p.categorySlug)) {
      seenCategories.add(p.categorySlug);
      suggestions.push({
        type: 'category',
        label: p.categoryName,
        sublabel: 'Category',
        query: p.categoryName,
        slug: p.categorySlug,
        score: p.categoryName.toLowerCase().startsWith(q) ? 850 : 550,
      });
    }
    const prodScore = scoreProductMatch(p, q);
    if (prodScore > 0) {
      suggestions.push({
        type: 'product',
        label: `${p.modelNumber} — ${p.name}`,
        sublabel: `${p.companyName} · ${p.categoryName}`,
        query: p.modelNumber,
        slug: p.slug,
        score: prodScore,
      });
    }
  }

  return suggestions
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults)
    .map(({ score: _s, ...rest }) => rest);
}

export function findAlternativeProducts(allProducts: Product[], target: Product, limit = 4): Product[] {
  return allProducts
    .filter(
      (p) =>
        p.id !== target.id &&
        p.categorySlug === target.categorySlug &&
        p.companySlug !== target.companySlug &&
        p.status === 'active',
    )
    .sort((a, b) => {
      let aMatch = 0;
      let bMatch = 0;
      if (target.specifications?.current && a.specifications?.current === target.specifications.current) aMatch += 2;
      if (target.specifications?.current && b.specifications?.current === target.specifications.current) bMatch += 2;
      if (target.specifications?.poles && a.specifications?.poles === target.specifications.poles) aMatch += 2;
      if (target.specifications?.poles && b.specifications?.poles === target.specifications.poles) bMatch += 2;
      if (target.specifications?.voltage && a.specifications?.voltage === target.specifications.voltage) aMatch += 1;
      if (target.specifications?.voltage && b.specifications?.voltage === target.specifications.voltage) bMatch += 1;
      return bMatch - aMatch;
    })
    .slice(0, limit);
}

export function findRelatedProducts(allProducts: Product[], target: Product, limit = 4): Product[] {
  return allProducts
    .filter(
      (p) =>
        p.id !== target.id &&
        (p.companySlug === target.companySlug || p.categorySlug === target.categorySlug) &&
        p.status === 'active',
    )
    .sort((a, b) => {
      const aSameCo = a.companySlug === target.companySlug ? 1 : 0;
      const bSameCo = b.companySlug === target.companySlug ? 1 : 0;
      return bSameCo - aSameCo;
    })
    .slice(0, limit);
}
