import React, { useMemo, useState } from 'react';
import { ExternalLink, FileText, Plus, Trash2 } from 'lucide-react';
import { ProductImageFrame } from '../components/BrandVisuals.tsx';
import { useApp } from '../context/AppContext.tsx';
import { safeExternalHref } from '../lib/urlSafety.ts';
import type { Product } from '../types/catalog.ts';

interface SpecRow {
  key: string;
  label: string;
  getValue: (p: Product) => string;
}

const COMPARE_ROWS: SpecRow[] = [
  { key: 'manufacturer', label: 'Manufacturer', getValue: (p) => p.companyName },
  { key: 'model', label: 'Model', getValue: (p) => p.modelNumber },
  { key: 'partNumber', label: 'Part Number', getValue: (p) => p.partNumber },
  { key: 'category', label: 'Category', getValue: (p) => p.categoryName },
  { key: 'voltage', label: 'Voltage', getValue: (p) => p.specifications?.voltage || '—' },
  { key: 'current', label: 'Current', getValue: (p) => p.specifications?.current || '—' },
  { key: 'power', label: 'Power', getValue: (p) => p.specifications?.power || '—' },
  { key: 'frequency', label: 'Frequency', getValue: (p) => p.specifications?.frequency || '—' },
  { key: 'poles', label: 'Poles / Contacts', getValue: (p) => p.specifications?.poles || '—' },
  { key: 'ioCount', label: 'I/O Count', getValue: (p) => p.specifications?.ioCount || '—' },
  { key: 'protocols', label: 'Protocols', getValue: (p) => p.specifications?.protocols || '—' },
  { key: 'mountingType', label: 'Mounting Type', getValue: (p) => p.specifications?.mountingType || '—' },
  { key: 'dimensions', label: 'Dimensions', getValue: (p) => p.specifications?.dimensions || '—' },
  { key: 'protectionRating', label: 'Protection', getValue: (p) => p.specifications?.protectionRating || '—' },
  { key: 'operatingTemp', label: 'Operating Temp', getValue: (p) => p.specifications?.operatingTemp || '—' },
];

export function ComparePage() {
  const { t, products, compareProducts, toggleCompare, removeFromCompare, clearCompare, navigate } = useApp();
  const [highlightDiff, setHighlightDiff] = useState(true);
  const [pickerValue, setPickerValue] = useState('');

  const availableToAdd = useMemo(
    () => products.filter((p) => !compareProducts.some((cp) => cp.id === p.id)),
    [products, compareProducts],
  );

  const categoryMismatchWarning = useMemo(() => {
    const cats = new Set(compareProducts.map((p) => p.categorySlug));
    return cats.size > 1;
  }, [compareProducts]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
            {t.compare.title}
          </h1>
          <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0]">{t.compare.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {compareProducts.length < 4 && (
            <div className="flex items-center gap-2">
              <select
                value={pickerValue}
                onChange={(e) => {
                  const id = e.target.value;
                  if (id) {
                    toggleCompare(id);
                    setPickerValue('');
                  }
                }}
                aria-label={t.compare.addSlot}
                className="px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] text-xs max-w-[240px]"
              >
                <option value="">+ {t.compare.addSlot}</option>
                {availableToAdd.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.companyName} — {p.modelNumber}
                  </option>
                ))}
              </select>
            </div>
          )}

          {compareProducts.length > 1 && (
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14]">
              <input
                type="checkbox"
                checked={highlightDiff}
                onChange={(e) => setHighlightDiff(e.target.checked)}
                className="rounded text-[#16A34A]"
              />
              <span>{t.compare.highlightDifferences}</span>
            </label>
          )}

          {compareProducts.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] hover:border-[#DC2626] text-xs text-[#4B5E52] dark:text-[#9CA3A0] hover:text-[#DC2626]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear all</span>
            </button>
          )}
        </div>
      </div>

      {categoryMismatchWarning && (
        <div className="rounded-xl border border-[#D97706]/60 bg-[#D97706]/10 px-4 py-3 text-xs text-[#0B140E] dark:text-[#FDE68A]">
          Selected components span multiple categories. Unapplicable technical parameters are marked "—" so incompatible properties are never equated.
        </div>
      )}

      {compareProducts.length === 0 ? (
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-12 text-center space-y-4">
          <Plus className="w-8 h-8 text-[#16A34A] mx-auto" />
          <h2 className="font-display text-xl font-semibold">{t.compare.emptyTitle}</h2>
          <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0] max-w-md mx-auto">
            {t.compare.emptyDesc}
          </p>
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold"
          >
            {t.compare.browseProducts}
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D1DDD5] dark:border-[#25352A] align-top">
                <th className="w-48 p-4 text-start text-xs font-semibold text-[#4B5E52] dark:text-[#9CA3A0]">
                  Specification
                </th>
                {compareProducts.map((p) => (
                  <th key={p.id} className="p-4 text-start min-w-[220px]">
                    <div className="space-y-3">
                      <ProductImageFrame product={p} className="aspect-[4/3]" />
                      <div>
                        <button
                          type="button"
                          onClick={() => navigate(`/products/${p.slug}`)}
                          className="font-display text-sm font-semibold text-[#0B140E] dark:text-[#F5F7F5] hover:text-[#16A34A] dark:hover:text-[#22C55E] text-start line-clamp-2"
                        >
                          {p.name}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCompare(p.id)}
                        className="inline-flex items-center gap-1 text-xs text-[#DC2626] hover:underline font-normal"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{t.compare.remove}</span>
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D1DDD5]/70 dark:divide-[#25352A]/70">
              {COMPARE_ROWS.map((row) => {
                const values = compareProducts.map((p) => row.getValue(p));
                const defined = values.filter((v) => v !== '—');
                if (defined.length === 0) return null;
                const differs = new Set(values).size > 1;

                return (
                  <tr
                    key={row.key}
                    className={
                      highlightDiff && differs && compareProducts.length > 1
                        ? 'bg-[#16A34A]/8 dark:bg-[#22C55E]/8'
                        : ''
                    }
                  >
                    <td className="p-4 text-xs font-medium text-[#4B5E52] dark:text-[#9CA3A0]">
                      {row.label}
                    </td>
                    {values.map((val, idx) => (
                      <td
                        key={`${row.key}-${idx}`}
                        className="p-4 font-mono-tabular text-xs sm:text-sm text-[#0B140E] dark:text-[#F5F7F5]"
                      >
                        {val}
                      </td>
                    ))}
                  </tr>
                );
              })}

              <tr>
                <td className="p-4 text-xs font-medium text-[#4B5E52] dark:text-[#9CA3A0]">
                  Datasheet
                </td>
                {compareProducts.map((p) => {
                  const ds = safeExternalHref(p.datasheetUrl);
                  return (
                    <td key={`ds-${p.id}`} className="p-4 text-xs">
                      {ds ? (
                        <a
                          href={ds}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#16A34A] dark:text-[#22C55E] font-medium hover:underline"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Download PDF</span>
                        </a>
                      ) : (
                        <span className="text-[#4B5E52] dark:text-[#9CA3A0]">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-4 text-xs font-medium text-[#4B5E52] dark:text-[#9CA3A0]">
                  Official Source
                </td>
                {compareProducts.map((p) => {
                  const href = safeExternalHref(p.officialProductUrl);
                  return (
                    <td key={`src-${p.id}`} className="p-4 text-xs">
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#0B140E] dark:text-[#F5F7F5] hover:text-[#22C55E]"
                        >
                          <span>Manufacturer Page</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
