import React, { useEffect, useMemo } from 'react';
import { ArrowLeft, Bookmark, ExternalLink, FileText, GitCompareArrows } from 'lucide-react';
import { ManufacturerBadge, ProductImageFrame } from '../components/BrandVisuals.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { useApp } from '../context/AppContext.tsx';
import { findAlternativeProducts, findRelatedProducts } from '../lib/searchEngine.ts';
import { safeExternalHref } from '../lib/urlSafety.ts';

export function ProductDetailsPage({ slug }: { slug: string }) {
  const {
    t,
    products,
    companies,
    compareIds,
    toggleCompare,
    isFavorite,
    toggleFavorite,
    markProductViewed,
    navigate,
  } = useApp();

  const product = useMemo(
    () => products.find((p) => p.slug === slug) || products.find((p) => p.id === slug),
    [products, slug],
  );

  useEffect(() => {
    if (product) {
      markProductViewed(product.id);
    }
  }, [product, markProductViewed]);

  const company = useMemo(
    () => companies.find((c) => c.slug === product?.companySlug),
    [companies, product],
  );

  const alternatives = useMemo(
    () => (product ? findAlternativeProducts(products, product, 4) : []),
    [products, product],
  );

  const related = useMemo(
    () => (product ? findRelatedProducts(products, product, 4) : []),
    [products, product],
  );

  if (!product) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Component not found</h1>
        <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0]">
          The requested component identifier could not be located in the indexed catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate('/search')}
          className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-sm font-medium"
        >
          {t.product.backToSearch}
        </button>
      </div>
    );
  }

  const officialHref = safeExternalHref(product.officialProductUrl);
  const datasheetHref = safeExternalHref(product.datasheetUrl);
  const inCompare = compareIds.includes(product.id);
  const fav = isFavorite(product.id);

  const specRows = [
    ['Voltage', product.specifications?.voltage],
    ['Current', product.specifications?.current],
    ['Power Rating', product.specifications?.power],
    ['Frequency', product.specifications?.frequency],
    ['Poles / Contacts', product.specifications?.poles],
    ['I/O Count', product.specifications?.ioCount],
    ['Communication Protocols', product.specifications?.protocols],
    ['Mounting Type', product.specifications?.mountingType],
    ['Dimensions', product.specifications?.dimensions],
    ['Product Series', product.specifications?.series],
    ['Protection Rating', product.specifications?.protectionRating],
    ['Operating Temperature', product.specifications?.operatingTemp],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-12">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
        <button
          type="button"
          onClick={() => navigate('/search')}
          className="inline-flex items-center gap-1 hover:text-[#22C55E] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.product.backToSearch}</span>
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate(`/categories/${product.categorySlug}`)}
          className="hover:text-[#22C55E]"
        >
          {product.categoryName}
        </button>
        <span aria-hidden="true">/</span>
        <span className="font-mono-tabular text-[#0B140E] dark:text-[#F5F7F5]">{product.modelNumber}</span>
      </div>

      {/* Main Overview Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Gallery */}
        <div className="lg:col-span-5 space-y-3">
          <ProductImageFrame product={product} className="aspect-[4/3]" />
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-3">
              <div className="text-[11px] text-[#4B5E52] dark:text-[#9CA3A0]">{t.search.modelNumber}</div>
              <div className="font-mono-tabular text-sm font-semibold mt-0.5">{product.modelNumber}</div>
            </div>
            <div className="rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-3">
              <div className="text-[11px] text-[#4B5E52] dark:text-[#9CA3A0]">{t.search.partNumber}</div>
              <div className="font-mono-tabular text-sm font-semibold mt-0.5">{product.partNumber}</div>
            </div>
          </div>
        </div>

        {/* Summary & Actions */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {company ? (
                <button
                  type="button"
                  onClick={() => navigate(`/companies/${company.slug}`)}
                  className="hover:opacity-90 transition-opacity"
                >
                  <ManufacturerBadge company={company} />
                </button>
              ) : (
                <span className="text-sm font-semibold">{product.companyName}</span>
              )}
              <span className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
                {product.categoryName} · {product.status}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
              {product.name}
            </h1>

            <p className="text-sm sm:text-base text-[#4B5E52] dark:text-[#9CA3A0] leading-relaxed">
              {product.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {officialHref && (
              <a
                href={officialHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors"
              >
                <span>{t.product.viewOfficialPage}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}

            {datasheetHref && (
              <a
                href={datasheetHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#16A34A] text-[#16A34A] dark:text-[#22C55E] hover:bg-[#16A34A]/10 text-sm font-semibold transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>{t.product.downloadDatasheet}</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
                inCompare
                  ? 'bg-[#064E3B] border-[#22C55E] text-white'
                  : 'border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A]'
              }`}
            >
              <GitCompareArrows className="w-4 h-4" />
              <span>{inCompare ? t.search.inCompare : t.search.addToCompare}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(product)}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
                fav
                  ? 'bg-[#064E3B] border-[#22C55E] text-white'
                  : 'border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A]'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>{fav ? t.search.savedFavorite : t.search.saveFavorite}</span>
            </button>
          </div>

          {/* Specifications Table */}
          <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D1DDD5] dark:border-[#25352A]">
              <h2 className="font-display text-base font-semibold text-[#0B140E] dark:text-[#F5F7F5]">
                {t.product.specifications}
              </h2>
            </div>
            <dl className="divide-y divide-[#D1DDD5]/70 dark:divide-[#25352A]/70 text-sm">
              {specRows.map(([label, val]) => (
                <div key={label} className="grid grid-cols-1 sm:grid-cols-3 gap-1 px-5 py-3">
                  <dt className="text-[#4B5E52] dark:text-[#9CA3A0]">{label}</dt>
                  <dd className="sm:col-span-2 font-mono-tabular font-medium text-[#0B140E] dark:text-[#F5F7F5]">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Documentation & Source */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-5 space-y-2">
              <h3 className="font-display text-sm font-semibold">{t.product.documentation}</h3>
              {datasheetHref ? (
                <a
                  href={datasheetHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-[#16A34A] dark:text-[#22C55E] hover:underline"
                >
                  <FileText className="w-4 h-4" />
                  <span>{product.companyName} {product.modelNumber} Datasheet PDF</span>
                </a>
              ) : (
                <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">{t.product.noDatasheet}</p>
              )}
            </div>

            <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-5 space-y-2 text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
              <h3 className="font-display text-sm font-semibold text-[#0B140E] dark:text-[#F5F7F5]">
                {t.product.sourceInfo}
              </h3>
              <div>
                Source: <span className="font-mono-tabular">{product.sourceUrl || product.companyName}</span>
              </div>
              <div>
                Record Type:{' '}
                <span className="text-[#0B140E] dark:text-[#F5F7F5] font-medium">
                  {product.recordOrigin}
                </span>
              </div>
              <div>
                Last Verified:{' '}
                <span className="font-mono-tabular">{product.lastVerifiedAt.slice(0, 10)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Alternative Products from Other Manufacturers */}
      {alternatives.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
            {t.product.alternatives}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {alternatives.map((alt) => (
              <ProductCard key={alt.id} product={alt} />
            ))}
          </div>
        </section>
      )}

      {/* Related Components */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
            {t.product.relatedProducts}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
