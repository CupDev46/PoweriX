import React from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { ManufacturerBadge, PowerixLargeLogo } from '../components/BrandVisuals.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { SearchBar } from '../components/SearchBar.tsx';
import { useApp } from '../context/AppContext.tsx';
import { PRODUCT_IMAGES } from '../data/verifiedCatalog.ts';
import { safeExternalHref } from '../lib/urlSafety.ts';

const HERO_CATEGORIES = [
  { name: 'PLC Controllers', slug: 'plc-controllers' },
  { name: 'Circuit Breakers', slug: 'circuit-breakers' },
  { name: 'Sensors', slug: 'sensors' },
  { name: 'Relays', slug: 'relays' },
  { name: 'Contactors', slug: 'contactors' },
  { name: 'Power Supplies', slug: 'power-supplies' },
  { name: 'Motors', slug: 'motors' },
  { name: 'Transformers', slug: 'transformers' },
  { name: 'Semiconductors', slug: 'semiconductors' },
  { name: 'Industrial Switches', slug: 'industrial-switches' },
];

export function HomePage() {
  const { t, companies, products, navigate } = useApp();

  const productCountByCompany = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.companySlug, (counts.get(p.companySlug) || 0) + 1);
    }
    return counts;
  }, [products]);

  const featuredCompanies = companies.slice(0, 12);
  const spotlightProducts = products.slice(0, 6);

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#D1DDD5] dark:border-[#25352A] bg-[#EAF0EC] dark:bg-[#050807]">
        <div className="absolute inset-0 industrial-grid-bg pointer-events-none" />
        {/* Animated electrical energy line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] overflow-hidden pointer-events-none">
          <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-[#22C55E] to-transparent energy-trace" />
        </div>

        <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <PowerixLargeLogo />
              </div>

              <h1
                className="font-display font-bold tracking-tight text-[#0B140E] dark:text-[#F5F7F5] leading-[1.08]"
                style={{ fontSize: 'clamp(2rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
              >
                {t.hero.headline}
              </h1>

              <p className="text-base sm:text-lg text-[#4B5E52] dark:text-[#9CA3A0] max-w-2xl leading-relaxed">
                {t.hero.description}
              </p>

              <SearchBar size="hero" showPopularAndRecent />

              <div className="pt-2 space-y-2.5">
                <div className="text-xs font-semibold text-[#4B5E52] dark:text-[#9CA3A0]">
                  {t.hero.popularCategories}
                </div>
                <div className="flex flex-wrap gap-2">
                  {HERO_CATEGORIES.map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => navigate(`/categories/${cat.slug}`)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] text-[#0B140E] dark:text-[#F5F7F5] hover:border-[#22C55E] hover:text-[#16A34A] dark:hover:text-[#22C55E] transition-colors whitespace-nowrap"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative rounded-xl overflow-hidden border border-[#D1DDD5] dark:border-[#25352A] bg-[#0B100D] aspect-[16/11] shadow-2xl shadow-[#16A34A]/10">
                <img
                  src={PRODUCT_IMAGES.heroGrid}
                  alt="Industrial electrical control panel with DIN-rail PLCs and circuit breakers"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050807]/85 via-transparent to-transparent" />
                <div className="absolute bottom-4 start-4 end-4 flex items-center justify-between gap-4 text-xs text-[#F5F7F5]">
                  <div>
                    <div className="font-semibold">Verified Industrial Catalog</div>
                    <div className="text-[#9CA3A0]">
                      {companies.length} manufacturers · {products.length} indexed components
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/search')}
                    className="px-3.5 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold whitespace-nowrap shrink-0 transition-colors"
                  >
                    {t.nav.explore}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Manufacturers */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
              {t.home.featuredManufacturers}
            </h2>
            <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0] max-w-2xl">
              {t.home.featuredManufacturersDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/companies')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#16A34A] dark:text-[#22C55E] hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t.home.viewAllManufacturers} ({companies.length})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {featuredCompanies.map((company) => {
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
                  <div className="flex items-start justify-between gap-2">
                    <ManufacturerBadge company={company} />
                    {count > 0 && (
                      <span className="font-mono-tabular text-xs text-[#4B5E52] dark:text-[#9CA3A0] whitespace-nowrap">
                        {count} {t.home.indexedProducts}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0B140E] dark:text-[#F5F7F5] group-hover:text-[#16A34A] dark:group-hover:text-[#22C55E] transition-colors">
                      {company.name}
                    </h3>
                    <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0] mt-1 line-clamp-2 leading-relaxed">
                      {company.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#D1DDD5]/70 dark:border-[#25352A]/70 text-xs">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/companies/${company.slug}`);
                    }}
                    className="font-semibold text-[#16A34A] dark:text-[#22C55E] hover:underline whitespace-nowrap"
                  >
                    {t.home.viewProducts}
                  </button>
                  {websiteHref && (
                    <a
                      href={websiteHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-[#4B5E52] dark:text-[#9CA3A0] hover:text-[#0B140E] dark:hover:text-[#F5F7F5] whitespace-nowrap"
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
      </section>

      {/* Spotlight Components */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
              {t.home.recentVerifiedComponents}
            </h2>
            <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0]">
              Direct manufacturer part numbers, technical parameters, and official documentation links.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#16A34A] dark:text-[#22C55E] hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t.home.exploreAll}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {spotlightProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
