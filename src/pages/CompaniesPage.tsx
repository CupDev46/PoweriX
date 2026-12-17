import React, { useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink, FileText, Search } from 'lucide-react';
import { ManufacturerBadge } from '../components/BrandVisuals.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { useApp } from '../context/AppContext.tsx';
import { executeCatalogSearch } from '../lib/searchEngine.ts';
import { safeExternalHref } from '../lib/urlSafety.ts';

export function CompaniesDirectoryPage() {
  const { t, companies, products, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');

  const productCountByCompany = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.companySlug, (counts.get(p.companySlug) || 0) + 1);
    }
    return counts;
  }, [products]);

  const industries = useMemo(
    () => Array.from(new Set(companies.map((c) => c.industry))).sort(),
    [companies],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => {
      if (industryFilter && c.industry !== industryFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [companies, search, industryFilter]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
          {t.nav.companies}
        </h1>
        <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0] max-w-2xl">
          Searchable directory of {companies.length} global electrical, industrial automation, and semiconductor manufacturers.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#16A34A] absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search manufacturers by name or domain..."
            className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] text-sm focus:outline-none focus:border-[#22C55E]"
          />
        </div>

        <select
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          aria-label="Filter by industry"
          className="px-4 py-2.5 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] text-sm"
        >
          <option value="">All industries</option>
          {industries.map((ind) => (
            <option key={ind} value={ind}>
              {ind}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((company) => {
          const count = productCountByCompany.get(company.slug) || 0;
          const websiteHref = safeExternalHref(company.officialWebsite);
          return (
            <div
              key={company.id}
              onClick={() => navigate(`/companies/${company.slug}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/companies/${company.slug}`);
                }
              }}
              className="group cursor-pointer rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] hover:border-[#16A34A] p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <ManufacturerBadge company={company} />
                  {count > 0 && (
                    <span className="font-mono-tabular text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
                      {count} {t.home.indexedProducts}
                    </span>
                  )}
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold group-hover:text-[#16A34A] dark:group-hover:text-[#22C55E] transition-colors">
                    {company.name}
                  </h2>
                  <div className="text-xs text-[#15803D] dark:text-[#22C55E] mt-0.5">
                    {company.industry}{company.headquarters ? ` · ${company.headquarters}` : ''}
                  </div>
                  <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0] mt-2 leading-relaxed">
                    {company.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#D1DDD5]/70 dark:border-[#25352A]/70 text-xs">
                <span className="font-semibold text-[#16A34A] dark:text-[#22C55E]">
                  {t.home.viewProducts}
                </span>
                {websiteHref && (
                  <a
                    href={websiteHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-[#4B5E52] dark:text-[#9CA3A0] hover:text-[#0B140E] dark:hover:text-[#F5F7F5]"
                  >
                    <span>{t.home.officialWebsite}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CompanyDetailPage({ slug }: { slug: string }) {
  const { t, companies, products, navigate } = useApp();
  const [brandQuery, setBrandQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const company = useMemo(() => companies.find((c) => c.slug === slug), [companies, slug]);

  const companyProducts = useMemo(
    () => products.filter((p) => p.companySlug === slug),
    [products, slug],
  );

  const brandCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of companyProducts) map.set(p.categorySlug, p.categoryName);
    return Array.from(map.entries()).map(([cSlug, name]) => ({ slug: cSlug, name }));
  }, [companyProducts]);

  const filteredProducts = useMemo(() => {
    return executeCatalogSearch(companyProducts, {
      query: brandQuery,
      categorySlugs: selectedCategory ? [selectedCategory] : undefined,
      pageSize: 48,
    }).items;
  }, [companyProducts, brandQuery, selectedCategory]);

  const docs = useMemo(
    () => companyProducts.filter((p) => Boolean(safeExternalHref(p.datasheetUrl))),
    [companyProducts],
  );

  const relatedCompanies = useMemo(() => {
    if (!company) return [];
    const targetCats = new Set(companyProducts.map((p) => p.categorySlug));
    return companies
      .filter((c) => c.slug !== company.slug)
      .filter((c) => {
        if (targetCats.size === 0) return c.industry === company.industry;
        return products.some((p) => p.companySlug === c.slug && targetCats.has(p.categorySlug));
      })
      .slice(0, 4);
  }, [company, companyProducts, companies, products]);

  if (!company) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Manufacturer not found</h1>
        <button
          type="button"
          onClick={() => navigate('/companies')}
          className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-sm font-medium"
        >
          Back to Manufacturers
        </button>
      </div>
    );
  }

  const websiteHref = safeExternalHref(company.officialWebsite);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-10">
      <button
        type="button"
        onClick={() => navigate('/companies')}
        className="inline-flex items-center gap-1.5 text-xs text-[#4B5E52] dark:text-[#9CA3A0] hover:text-[#22C55E]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>All Manufacturers</span>
      </button>

      {/* Brand Header */}
      <section className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <ManufacturerBadge company={company} />
          <h1 className="font-display text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
            {company.name}
          </h1>
          <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
            {company.industry}
            {company.headquarters ? ` · ${company.headquarters}` : ''}
            {companyProducts.length > 0 ? ` · ${companyProducts.length} ${t.home.indexedProducts}` : ''}
          </div>
          <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0] leading-relaxed">
            {company.description}
          </p>
        </div>

        {websiteHref && (
          <a
            href={websiteHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <span>{t.home.officialWebsite}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </section>

      {/* Manufacturer-scoped search & filters */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-[#16A34A] absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={brandQuery}
              onChange={(e) => setBrandQuery(e.target.value)}
              placeholder={`Search within ${company.name} products...`}
              className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] text-sm focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          {brandCategories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  selectedCategory === ''
                    ? 'bg-[#16A34A] border-[#16A34A] text-white'
                    : 'border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A]'
                }`}
              >
                All
              </button>
              {brandCategories.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => setSelectedCategory(c.slug)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    selectedCategory === c.slug
                      ? 'bg-[#16A34A] border-[#16A34A] text-white'
                      : 'border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-10 text-center space-y-2">
            <h2 className="font-display text-lg font-semibold">
              No indexed products match this filter for {company.name}
            </h2>
            <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
              Clear the manufacturer search or explore their official catalog via the link above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Datasheets & Catalogs */}
      {docs.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold">Indexed Official Datasheets</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {docs.map((p) => {
              const href = safeExternalHref(p.datasheetUrl);
              if (!href) return null;
              return (
                <a
                  key={p.id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] hover:border-[#16A34A] p-4 text-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium truncate">{p.name}</div>
                      <div className="font-mono-tabular text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
                        {p.modelNumber}
                      </div>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#4B5E52] shrink-0" />
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* Related Manufacturers */}
      {relatedCompanies.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold">Related Manufacturers</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedCompanies.map((rc) => (
              <button
                key={rc.id}
                type="button"
                onClick={() => navigate(`/companies/${rc.slug}`)}
                className="text-start rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] hover:border-[#16A34A] p-4 space-y-2 transition-colors"
              >
                <ManufacturerBadge company={rc} compact />
                <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0] line-clamp-2">
                  {rc.description}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
