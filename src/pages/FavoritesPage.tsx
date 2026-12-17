import React, { useMemo } from 'react';
import { Clock, Search, Trash2 } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useApp } from '../context/AppContext.tsx';

export function FavoritesPage() {
  const {
    t,
    user,
    loginWithGoogle,
    favorites,
    products,
    searchHistory,
    clearLocalSearchHistory,
    recentlyViewedProducts,
    navigate,
  } = useApp();

  const favoriteProducts = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p]));
    return favorites
      .map((f) => map.get(f.productId))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [favorites, products]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
            {t.favorites.title}
          </h1>
          <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0]">{t.favorites.subtitle}</p>
        </div>

        {!user && (
          <div className="flex items-center gap-3 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] px-4 py-2.5 text-xs">
            <span className="text-[#4B5E52] dark:text-[#9CA3A0]">{t.favorites.signInHint}</span>
            <button
              type="button"
              onClick={() => loginWithGoogle()}
              className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white font-semibold whitespace-nowrap shrink-0"
            >
              {t.nav.signIn}
            </button>
          </div>
        )}
      </div>

      {/* Saved Products */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold">Saved Products ({favoriteProducts.length})</h2>
        {favoriteProducts.length === 0 ? (
          <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-10 text-center space-y-3">
            <h3 className="font-display text-lg font-semibold">{t.favorites.emptyTitle}</h3>
            <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0] max-w-md mx-auto">
              {t.favorites.emptyDesc}
            </p>
            <button
              type="button"
              onClick={() => navigate('/search')}
              className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold"
            >
              {t.compare.browseProducts}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {favoriteProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Search History */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">Recent Searches</h2>
          {!user && searchHistory.length > 0 && (
            <button
              type="button"
              onClick={clearLocalSearchHistory}
              className="inline-flex items-center gap-1 text-xs text-[#4B5E52] dark:text-[#9CA3A0] hover:text-[#DC2626]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear local history</span>
            </button>
          )}
        </div>
        {searchHistory.length === 0 ? (
          <p className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">No recent search queries recorded.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {searchHistory.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/search?q=${encodeURIComponent(item.query)}`)}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] hover:border-[#16A34A] px-4 py-3 text-start text-sm"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Clock className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <span className="truncate font-medium">{item.query}</span>
                </span>
                <Search className="w-3.5 h-3.5 text-[#4B5E52] shrink-0" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed */}
      {recentlyViewedProducts.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold">Recently Viewed Components</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentlyViewedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
