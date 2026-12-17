import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Layers } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useApp } from '../context/AppContext.tsx';

export function CategoriesPage() {
  const { t, categories, products, navigate } = useApp();

  const countByCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.categorySlug, (map.get(p.categorySlug) || 0) + 1);
    }
    return map;
  }, [products]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
          {t.nav.categories}
        </h1>
        <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0] max-w-2xl">
          Browse electrical and electronic equipment organized by engineering discipline and component family.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((cat) => {
          const count = countByCat.get(cat.slug) || 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/categories/${cat.slug}`)}
              className="group text-start rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] hover:border-[#16A34A] p-6 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Layers className="w-5 h-5 text-[#16A34A]" />
                  {count > 0 && (
                    <span className="font-mono-tabular text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
                      {count} {t.home.indexedProducts}
                    </span>
                  )}
                </div>
                <h2 className="font-display text-lg font-semibold text-[#0B140E] dark:text-[#F5F7F5] group-hover:text-[#16A34A] dark:group-hover:text-[#22C55E] transition-colors">
                  {cat.name}
                </h2>
                <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0] leading-relaxed">
                  {cat.description}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] dark:text-[#22C55E]">
                <span>{t.home.viewProducts}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CategoryDetailPage({ slug }: { slug: string }) {
  const { categories, products, navigate } = useApp();
  const [selectedCompany, setSelectedCompany] = useState('');

  const category = useMemo(() => categories.find((c) => c.slug === slug), [categories, slug]);

  const catProducts = useMemo(
    () => products.filter((p) => p.categorySlug === slug),
    [products, slug],
  );

  const brandOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of catProducts) map.set(p.companySlug, p.companyName);
    return Array.from(map.entries()).map(([s, name]) => ({ slug: s, name }));
  }, [catProducts]);

  const displayed = useMemo(
    () =>
      selectedCompany
        ? catProducts.filter((p) => p.companySlug === selectedCompany)
        : catProducts,
    [catProducts, selectedCompany],
  );

  if (!category) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Category not found</h1>
        <button
          type="button"
          onClick={() => navigate('/categories')}
          className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-sm font-medium"
        >
          All Categories
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <button
        type="button"
        onClick={() => navigate('/categories')}
        className="inline-flex items-center gap-1.5 text-xs text-[#4B5E52] dark:text-[#9CA3A0] hover:text-[#22C55E]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>All Categories</span>
      </button>

      <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-6 sm:p-8 space-y-3">
        <h1 className="font-display text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
          {category.name}
        </h1>
        <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0] max-w-2xl">
          {category.description}
        </p>
        <div className="font-mono-tabular text-xs text-[#16A34A] dark:text-[#22C55E]">
          {catProducts.length} indexed components
        </div>
      </div>

      {brandOptions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCompany('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
              selectedCompany === ''
                ? 'bg-[#16A34A] border-[#16A34A] text-white'
                : 'border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A]'
            }`}
          >
            All Manufacturers ({catProducts.length})
          </button>
          {brandOptions.map((b) => (
            <button
              key={b.slug}
              type="button"
              onClick={() => setSelectedCompany(b.slug)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                selectedCompany === b.slug
                  ? 'bg-[#16A34A] border-[#16A34A] text-white'
                  : 'border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A]'
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      )}

      {displayed.length === 0 ? (
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-10 text-center space-y-3">
          <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0]">
            No products indexed in this category yet.
          </p>
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-medium"
          >
            Open Search Engine
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayed.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
