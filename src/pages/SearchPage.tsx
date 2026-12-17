import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { SearchBar } from '../components/SearchBar.tsx';
import { useApp } from '../context/AppContext.tsx';
import { executeCatalogSearch } from '../lib/searchEngine.ts';
import type { SearchResponse } from '../types/catalog.ts';

function parseParams(searchString: string) {
  const params = new URLSearchParams(searchString);
  const q = params.get('q') || '';
  const company = params.get('company');
  const category = params.get('category');
  return {
    q,
    companies: company ? company.split(',').filter(Boolean) : [],
    categories: category ? category.split(',').filter(Boolean) : [],
  };
}

export function SearchPage() {
  const { t, products, companies, categories, routePath, logSearchQuery, navigate, registerExternalProducts } = useApp();
  const productsRef = useRef(products);
  productsRef.current = products;

  const initial = useMemo(() => {
    const searchStr = routePath.includes('?') ? routePath.slice(routePath.indexOf('?')) : '';
    return parseParams(searchStr);
  }, [routePath]);

  const [queryText, setQueryText] = useState(initial.q);
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>(initial.companies);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(initial.categories);
  const [companyFilterSearch, setCompanyFilterSearch] = useState('');

  // Technical & availability filters
  const [voltageFilter, setVoltageFilter] = useState('');
  const [currentFilter, setCurrentFilter] = useState('');
  const [polesFilter, setPolesFilter] = useState('');
  const [mountingFilter, setMountingFilter] = useState('');
  const [protocolFilter, setProtocolFilter] = useState('');
  const [hasDatasheet, setHasDatasheet] = useState(false);
  const [hasOfficialPage, setHasOfficialPage] = useState(false);
  const [recentlyUpdated, setRecentlyUpdated] = useState(false);
  const [includeExternal, setIncludeExternal] = useState(true);
  const [sortMode, setSortMode] = useState<'relevance' | 'alphabetical' | 'recent'>('relevance');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<SearchResponse>(() =>
    executeCatalogSearch(products, {
      query: initial.q,
      companySlugs: initial.companies,
      categorySlugs: initial.categories,
      page: 1,
      pageSize: 12,
    }),
  );

  // Sync URL query params if route changes externally
  useEffect(() => {
    setQueryText(initial.q);
    setSelectedCompanies(initial.companies);
    setSelectedCategories(initial.categories);
    setPage(1);
  }, [initial.q, initial.companies.join(','), initial.categories.join(',')]);

  const customProductsSignature = useMemo(
    () =>
      products
        .filter((p) => p.recordOrigin === 'admin' || p.recordOrigin === 'demo')
        .map((p) => `${p.id}:${p.updatedAt}`)
        .join('|'),
    [products],
  );

  // Debounced server-side search API call (with deterministic fallback)
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      const payload = {
        query: queryText,
        companySlugs: selectedCompanies,
        categorySlugs: selectedCategories,
        voltage: voltageFilter || undefined,
        current: currentFilter || undefined,
        poles: polesFilter || undefined,
        mountingType: mountingFilter || undefined,
        protocol: protocolFilter || undefined,
        hasDatasheet,
        hasOfficialPage,
        recentlyUpdated,
        includeExternal,
        sort: sortMode,
        page,
        pageSize: 12,
      };
      try {
        const customProducts = productsRef.current.filter(
          (p) => p.recordOrigin === 'admin' || p.recordOrigin === 'demo',
        );
        const res = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, customProducts }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Search request failed');
        const data = (await res.json()) as SearchResponse;
        registerExternalProducts(data.items);
        setSearchResult(data);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        console.warn('Using local catalog search fallback:', err);
        setSearchResult(executeCatalogSearch(productsRef.current, payload));
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    queryText,
    selectedCompanies,
    selectedCategories,
    voltageFilter,
    currentFilter,
    polesFilter,
    mountingFilter,
    protocolFilter,
    hasDatasheet,
    hasOfficialPage,
    recentlyUpdated,
    includeExternal,
    sortMode,
    page,
    customProductsSignature,
    registerExternalProducts,
  ]);

  const handleSearchSubmit = (nextQuery: string) => {
    setQueryText(nextQuery);
    setPage(1);
    const params = new URLSearchParams();
    if (nextQuery) params.set('q', nextQuery);
    if (selectedCompanies.length) params.set('company', selectedCompanies.join(','));
    if (selectedCategories.length) params.set('category', selectedCategories.join(','));
    const qs = params.toString();
    navigate(qs ? `/search?${qs}` : '/search');
    if (nextQuery) {
      const localCount = executeCatalogSearch(products, { query: nextQuery }).total;
      logSearchQuery(nextQuery, localCount);
    }
  };

  const toggleCompany = (slug: string) => {
    setPage(1);
    setSelectedCompanies((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  };

  const toggleCategory = (slug: string) => {
    setPage(1);
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  };

  const resetAllFilters = () => {
    setQueryText('');
    setSelectedCompanies([]);
    setSelectedCategories([]);
    setVoltageFilter('');
    setCurrentFilter('');
    setPolesFilter('');
    setMountingFilter('');
    setProtocolFilter('');
    setHasDatasheet(false);
    setHasOfficialPage(false);
    setRecentlyUpdated(false);
    setPage(1);
    navigate('/search');
  };

  const companyCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of searchResult.facets.companies) map.set(f.slug, f.count);
    return map;
  }, [searchResult.facets.companies]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of searchResult.facets.categories) map.set(f.slug, f.count);
    return map;
  }, [searchResult.facets.categories]);

  const filteredCompanyList = useMemo(() => {
    const q = companyFilterSearch.trim().toLowerCase();
    return companies.filter((c) => !q || c.name.toLowerCase().includes(q));
  }, [companies, companyFilterSearch]);

  // Show relevant technical filters based on selected category
  const showPolesFilter =
    selectedCategories.length === 0 ||
    selectedCategories.some((c) => ['circuit-breakers', 'contactors', 'relays', 'industrial-switches'].includes(c));
  const showProtocolFilter =
    selectedCategories.length === 0 ||
    selectedCategories.some((c) => ['plc-controllers', 'semiconductors', 'industrial-switches', 'power-supplies'].includes(c));

  const activeTags: { label: string; onRemove: () => void }[] = [
    ...(queryText ? [{ label: `"${queryText}"`, onRemove: () => setQueryText('') }] : []),
    ...selectedCompanies.map((slug) => ({
      label: companies.find((c) => c.slug === slug)?.name || slug,
      onRemove: () => toggleCompany(slug),
    })),
    ...selectedCategories.map((slug) => ({
      label: categories.find((c) => c.slug === slug)?.name || slug,
      onRemove: () => toggleCategory(slug),
    })),
    ...(voltageFilter ? [{ label: `Voltage: ${voltageFilter}`, onRemove: () => setVoltageFilter('') }] : []),
    ...(currentFilter ? [{ label: `Current: ${currentFilter}`, onRemove: () => setCurrentFilter('') }] : []),
    ...(polesFilter ? [{ label: `Poles: ${polesFilter}`, onRemove: () => setPolesFilter('') }] : []),
    ...(mountingFilter ? [{ label: `Mounting: ${mountingFilter}`, onRemove: () => setMountingFilter('') }] : []),
    ...(protocolFilter ? [{ label: `Protocol: ${protocolFilter}`, onRemove: () => setProtocolFilter('') }] : []),
    ...(hasDatasheet ? [{ label: t.search.datasheetAvailable, onRemove: () => setHasDatasheet(false) }] : []),
    ...(hasOfficialPage ? [{ label: t.search.officialPageAvailable, onRemove: () => setHasOfficialPage(false) }] : []),
    ...(recentlyUpdated ? [{ label: t.search.recentlyUpdated, onRemove: () => setRecentlyUpdated(false) }] : []),
  ];

  const filterSidebarContent = (
    <div className="space-y-6">
      {/* Manufacturers */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#0B140E] dark:text-[#F5F7F5]">{t.search.manufacturers}</h3>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setPage(1);
                setSelectedCompanies(companies.map((c) => c.slug));
              }}
              className="text-[#16A34A] dark:text-[#22C55E] hover:underline"
            >
              {t.search.selectAll}
            </button>
            <button
              type="button"
              onClick={() => {
                setPage(1);
                setSelectedCompanies([]);
              }}
              className="text-[#4B5E52] dark:text-[#9CA3A0] hover:underline"
            >
              {t.search.clearAll}
            </button>
          </div>
        </div>
        <input
          type="text"
          value={companyFilterSearch}
          onChange={(e) => setCompanyFilterSearch(e.target.value)}
          placeholder="Filter manufacturers..."
          className="w-full px-3 py-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807] text-xs text-[#0B140E] dark:text-[#F5F7F5] focus:outline-none focus:border-[#22C55E]"
        />
        <div className="max-h-60 overflow-y-auto space-y-1.5 pe-1">
          {filteredCompanyList.map((company) => {
            const checked = selectedCompanies.includes(company.slug);
            const count = companyCounts.get(company.slug) || 0;
            return (
              <label
                key={company.id}
                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-[#EAF0EC] dark:hover:bg-[#16231B] cursor-pointer text-xs"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCompany(company.slug)}
                    className="rounded border-[#25352A] text-[#16A34A] focus:ring-[#22C55E]"
                  />
                  <span
                    className="w-1.5 h-3 rounded-xs shrink-0"
                    style={{ backgroundColor: company.brandColor }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-[#0B140E] dark:text-[#F5F7F5]">{company.name}</span>
                </span>
                {count > 0 && (
                  <span className="font-mono-tabular text-[11px] text-[#4B5E52] dark:text-[#9CA3A0]">{count}</span>
                )}
              </label>
            );
          })}
        </div>
      </div>

      {/* Categories */}
      <div className="pt-4 border-t border-[#D1DDD5] dark:border-[#25352A] space-y-2.5">
        <h3 className="text-sm font-semibold text-[#0B140E] dark:text-[#F5F7F5]">{t.search.categories}</h3>
        <div className="max-h-56 overflow-y-auto space-y-1.5 pe-1">
          {categories.map((cat) => {
            const checked = selectedCategories.includes(cat.slug);
            const count = categoryCounts.get(cat.slug) || 0;
            return (
              <label
                key={cat.id}
                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-[#EAF0EC] dark:hover:bg-[#16231B] cursor-pointer text-xs"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(cat.slug)}
                    className="rounded border-[#25352A] text-[#16A34A] focus:ring-[#22C55E]"
                  />
                  <span className="truncate text-[#0B140E] dark:text-[#F5F7F5]">{cat.name}</span>
                </span>
                {count > 0 && (
                  <span className="font-mono-tabular text-[11px] text-[#4B5E52] dark:text-[#9CA3A0]">{count}</span>
                )}
              </label>
            );
          })}
        </div>
      </div>

      {/* Technical Specifications */}
      <div className="pt-4 border-t border-[#D1DDD5] dark:border-[#25352A] space-y-3">
        <h3 className="text-sm font-semibold text-[#0B140E] dark:text-[#F5F7F5]">{t.search.technicalSpecs}</h3>
        <div className="space-y-2.5 text-xs">
          <div>
            <label className="block text-[#4B5E52] dark:text-[#9CA3A0] mb-1">Voltage</label>
            <select
              value={voltageFilter}
              onChange={(e) => {
                setPage(1);
                setVoltageFilter(e.target.value);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807] text-[#0B140E] dark:text-[#F5F7F5]"
            >
              <option value="">Any voltage</option>
              <option value="24V DC">24V DC</option>
              <option value="230V AC">230V AC</option>
              <option value="400V AC">400V AC</option>
              <option value="3.6V">1.8V–3.6V DC</option>
              <option value="650V">650V</option>
            </select>
          </div>

          <div>
            <label className="block text-[#4B5E52] dark:text-[#9CA3A0] mb-1">Current</label>
            <select
              value={currentFilter}
              onChange={(e) => {
                setPage(1);
                setCurrentFilter(e.target.value);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807] text-[#0B140E] dark:text-[#F5F7F5]"
            >
              <option value="">Any current</option>
              <option value="3A">3A</option>
              <option value="9A">9A</option>
              <option value="10A">10A</option>
              <option value="16A">16A</option>
              <option value="40A">40A</option>
              <option value="125A">125A</option>
            </select>
          </div>

          {showPolesFilter && (
            <div>
              <label className="block text-[#4B5E52] dark:text-[#9CA3A0] mb-1">Number of Poles</label>
              <select
                value={polesFilter}
                onChange={(e) => {
                  setPage(1);
                  setPolesFilter(e.target.value);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807] text-[#0B140E] dark:text-[#F5F7F5]"
              >
                <option value="">Any configuration</option>
                <option value="3P">3P (Three-Pole)</option>
                <option value="4P">4P / 4PDT</option>
                <option value="1PDT">1PDT (SPDT)</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-[#4B5E52] dark:text-[#9CA3A0] mb-1">Mounting Type</label>
            <select
              value={mountingFilter}
              onChange={(e) => {
                setPage(1);
                setMountingFilter(e.target.value);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807] text-[#0B140E] dark:text-[#F5F7F5]"
            >
              <option value="">Any mounting</option>
              <option value="DIN Rail">DIN Rail</option>
              <option value="SMD">SMD (Surface Mount)</option>
              <option value="M12">M12 / M30 Threaded</option>
              <option value="Through-Hole">Through-Hole</option>
            </select>
          </div>

          {showProtocolFilter && (
            <div>
              <label className="block text-[#4B5E52] dark:text-[#9CA3A0] mb-1">Communication Protocol</label>
              <select
                value={protocolFilter}
                onChange={(e) => {
                  setPage(1);
                  setProtocolFilter(e.target.value);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807] text-[#0B140E] dark:text-[#F5F7F5]"
              >
                <option value="">Any protocol</option>
                <option value="PROFINET">PROFINET</option>
                <option value="Modbus">Modbus TCP</option>
                <option value="EtherNet/IP">EtherNet/IP</option>
                <option value="CAN">CAN / SPI / I2C</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Availability & Docs */}
      <div className="pt-4 border-t border-[#D1DDD5] dark:border-[#25352A] space-y-2.5">
        <h3 className="text-sm font-semibold text-[#0B140E] dark:text-[#F5F7F5]">{t.search.availabilityAndDocs}</h3>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={hasDatasheet}
            onChange={(e) => {
              setPage(1);
              setHasDatasheet(e.target.checked);
            }}
            className="rounded border-[#25352A] text-[#16A34A]"
          />
          <span>{t.search.datasheetAvailable}</span>
        </label>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={hasOfficialPage}
            onChange={(e) => {
              setPage(1);
              setHasOfficialPage(e.target.checked);
            }}
            className="rounded border-[#25352A] text-[#16A34A]"
          />
          <span>{t.search.officialPageAvailable}</span>
        </label>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={recentlyUpdated}
            onChange={(e) => {
              setPage(1);
              setRecentlyUpdated(e.target.checked);
            }}
            className="rounded border-[#25352A] text-[#16A34A]"
          />
          <span>{t.search.recentlyUpdated}</span>
        </label>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={includeExternal}
            onChange={(e) => {
              setPage(1);
              setIncludeExternal(e.target.checked);
            }}
            className="rounded border-[#25352A] text-[#16A34A]"
          />
          <span>Live Distributor APIs (Nexar / DigiKey / Mouser)</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
          {t.search.title}
        </h1>
        <SearchBar initialValue={queryText} onSubmitQuery={handleSearchSubmit} size="compact" />
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Mobile filter toggle */}
        <div className="w-full lg:hidden flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] text-sm font-medium"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#16A34A]" />
            <span>{t.search.filters}</span>
          </button>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as 'relevance' | 'alphabetical' | 'recent')}
            aria-label={t.search.sortBy}
            className="px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] text-sm"
          >
            <option value="relevance">{t.search.sortRelevance}</option>
            <option value="alphabetical">{t.search.sortAlphabetical}</option>
            <option value="recent">{t.search.sortRecent}</option>
          </select>
        </div>

        {mobileFiltersOpen && (
          <aside className="w-full lg:hidden rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-5">
            {filterSidebarContent}
          </aside>
        )}

        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-5">
          {filterSidebarContent}
        </aside>

        {/* Results Column */}
        <div className="flex-1 min-w-0 w-full space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#D1DDD5] dark:border-[#25352A]">
            <div className="flex flex-wrap items-center gap-3 text-sm text-[#4B5E52] dark:text-[#9CA3A0]">
              <span>
                <span className="font-mono-tabular font-semibold text-[#0B140E] dark:text-[#F5F7F5]">
                  {searchResult.total}
                </span>{' '}
                {t.search.resultsCount}
              </span>
              {searchResult.externalProvidersUsed && searchResult.externalProvidersUsed.length > 0 && (
                <span className="text-xs text-[#16A34A] dark:text-[#22C55E]">
                  · Live sources: {searchResult.externalProvidersUsed.join(', ')}
                </span>
              )}
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs">
              <span className="text-[#4B5E52] dark:text-[#9CA3A0]">{t.search.sortBy}:</span>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as 'relevance' | 'alphabetical' | 'recent')}
                aria-label={t.search.sortBy}
                className="px-3 py-1.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] text-[#0B140E] dark:text-[#F5F7F5]"
              >
                <option value="relevance">{t.search.sortRelevance}</option>
                <option value="alphabetical">{t.search.sortAlphabetical}</option>
                <option value="recent">{t.search.sortRecent}</option>
              </select>
            </div>
          </div>

          {activeTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeTags.map((tag) => (
                <button
                  key={tag.label}
                  type="button"
                  onClick={tag.onRemove}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EAF0EC] dark:bg-[#111A14] border border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A] text-xs font-medium text-[#0B140E] dark:text-[#F5F7F5]"
                >
                  <span>{tag.label}</span>
                  <X className="w-3.5 h-3.5 text-[#16A34A]" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-medium text-[#16A34A] dark:text-[#22C55E] hover:underline px-2"
              >
                {t.search.resetFilters}
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-[#DC2626] bg-[#7F1D1D]/20 p-4 text-sm text-[#FCA5A5]">
              {errorMsg}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-96 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] animate-pulse p-4 space-y-4"
                >
                  <div className="aspect-[4/3] rounded-lg bg-[#EAF0EC] dark:bg-[#1A281F]" />
                  <div className="h-4 w-2/3 rounded bg-[#EAF0EC] dark:bg-[#1A281F]" />
                  <div className="h-3 w-full rounded bg-[#EAF0EC] dark:bg-[#1A281F]" />
                </div>
              ))}
            </div>
          ) : searchResult.items.length === 0 ? (
            <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-12 text-center space-y-3">
              <h2 className="font-display text-xl font-semibold text-[#0B140E] dark:text-[#F5F7F5]">
                {t.search.noResultsTitle}
              </h2>
              <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0] max-w-md mx-auto">
                {t.search.noResultsDesc}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-medium transition-colors"
              >
                {t.search.resetFilters}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {searchResult.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {searchResult.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-6">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] text-xs font-medium disabled:opacity-40 hover:border-[#16A34A]"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>

                  {Array.from({ length: searchResult.totalPages }).map((_, idx) => {
                    const pNum = idx + 1;
                    return (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => setPage(pNum)}
                        className={`px-3 py-2 rounded-lg text-xs font-mono-tabular font-medium border ${
                          pNum === page
                            ? 'bg-[#16A34A] border-[#16A34A] text-white'
                            : 'border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A]'
                        }`}
                      >
                        {pNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={page >= searchResult.totalPages}
                    onClick={() => setPage((p) => Math.min(searchResult.totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] text-xs font-medium disabled:opacity-40 hover:border-[#16A34A]"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
