import React from 'react';
import { Bookmark, ExternalLink, FileText, GitCompareArrows } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { safeExternalHref } from '../lib/urlSafety.ts';
import type { Product } from '../types/catalog.ts';
import { ProductImageFrame } from './BrandVisuals.tsx';

export function ProductCard({ product }: { product: Product }) {
  const { t, navigate, compareIds, toggleCompare, isFavorite, toggleFavorite, companies } = useApp();

  const inCompare = compareIds.includes(product.id);
  const fav = isFavorite(product.id);
  const company = companies.find((c) => c.slug === product.companySlug);
  const officialHref = safeExternalHref(product.officialProductUrl);
  const datasheetHref = safeExternalHref(product.datasheetUrl);

  const specHighlights = [
    product.specifications?.voltage,
    product.specifications?.current,
    product.specifications?.power,
    product.specifications?.poles,
    product.specifications?.mountingType,
  ]
    .filter(Boolean)
    .slice(0, 3);

  const updatedDate = product.updatedAt ? product.updatedAt.slice(0, 10) : '2026-12-01';

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] hover:border-[#16A34A] transition-colors overflow-hidden">
      <div
        onClick={() => navigate(`/products/${product.slug}`)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigate(`/products/${product.slug}`);
          }
        }}
        className="p-4 space-y-3.5 cursor-pointer flex-1 focus-visible:outline-2 focus-visible:outline-[#22C55E]"
      >
        <ProductImageFrame product={product} />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0B140E] dark:text-[#F5F7F5] truncate">
              <span
                className="w-1.5 h-3 rounded-xs shrink-0"
                style={{ backgroundColor: company?.brandColor || '#16A34A' }}
                aria-hidden="true"
              />
              {product.companyName}
            </span>
            <span className="truncate">{product.categoryName}</span>
          </div>

          <h3 className="font-display text-base font-semibold text-[#0B140E] dark:text-[#F5F7F5] group-hover:text-[#16A34A] dark:group-hover:text-[#22C55E] transition-colors line-clamp-2">
            {product.name}
          </h3>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
            <span className="font-mono-tabular text-[#0B140E] dark:text-[#F5F7F5] font-medium">
              {product.modelNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {t.search.partNumber}: {product.partNumber}
            </span>
          </div>
        </div>

        <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0] line-clamp-2 leading-relaxed">
          {product.description}
        </p>

        {specHighlights.length > 0 && (
          <div className="text-xs font-mono-tabular text-[#15803D] dark:text-[#22C55E] truncate">
            {specHighlights.join(' · ')}
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-[#4B5E52] dark:text-[#9CA3A0] pt-1">
          <span>
            {product.recordOrigin === 'verified'
              ? 'Verified catalog'
              : product.recordOrigin === 'admin'
                ? 'Admin indexed'
                : 'Starter record'}
          </span>
          <span className="font-mono-tabular">
            {t.search.lastUpdated} {updatedDate}
          </span>
        </div>
      </div>

      <div className="px-4 py-3 border-t border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5]/60 dark:bg-[#0B100D]/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleCompare(product.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              inCompare
                ? 'bg-[#16A34A] border-[#16A34A] text-white'
                : 'border-[#D1DDD5] dark:border-[#25352A] text-[#0B140E] dark:text-[#F5F7F5] hover:border-[#16A34A]'
            }`}
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span>{inCompare ? t.search.inCompare : t.search.addToCompare}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFavorite(product)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              fav
                ? 'bg-[#064E3B] border-[#16A34A] text-[#F5F7F5]'
                : 'border-[#D1DDD5] dark:border-[#25352A] text-[#0B140E] dark:text-[#F5F7F5] hover:border-[#16A34A]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{fav ? t.search.savedFavorite : t.search.saveFavorite}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {datasheetHref && (
            <a
              href={datasheetHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#15803D] dark:text-[#22C55E] hover:underline whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t.search.downloadDatasheet}</span>
            </a>
          )}
          {officialHref && (
            <a
              href={officialHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#0B140E] dark:text-[#F5F7F5] hover:text-[#22C55E] whitespace-nowrap"
            >
              <span>{t.search.viewOfficialPage}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
