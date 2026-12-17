import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Clock, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { getSearchSuggestions } from '../lib/searchEngine.ts';

const POPULAR_SEARCHES = [
  'Siemens S7-1200',
  'Schneider LC1D09',
  'Circuit Breaker 3P 16A',
  '24V DC Power Supply',
  'Industrial Proximity Sensor',
  'STM32 Microcontroller',
];

interface SearchBarProps {
  initialValue?: string;
  onSubmitQuery?: (query: string) => void;
  size?: 'hero' | 'compact';
  showPopularAndRecent?: boolean;
}

export function SearchBar({
  initialValue = '',
  onSubmitQuery,
  size = 'hero',
  showPopularAndRecent = false,
}: SearchBarProps) {
  const { t, products, searchHistory, logSearchQuery, navigate } = useApp();
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const suggestions = useMemo(() => {
    if (!value.trim()) return [];
    return getSearchSuggestions(products, value, 7);
  }, [products, value]);

  const submit = (rawQuery: string) => {
    const cleaned = rawQuery.trim();
    setOpen(false);
    if (onSubmitQuery) {
      onSubmitQuery(cleaned);
    } else {
      const target = cleaned ? `/search?q=${encodeURIComponent(cleaned)}` : '/search';
      if (cleaned) {
        logSearchQuery(cleaned, suggestions.length);
      }
      navigate(target);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      submit(value);
    }
  };

  const isHero = size === 'hero';

  return (
    <div ref={wrapperRef} className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(value);
        }}
        className={`flex items-center gap-2 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] focus-within:border-[#22C55E] focus-within:ring-2 focus-within:ring-[#22C55E]/20 transition-all ${
          isHero ? 'p-2 sm:p-2.5 shadow-lg shadow-black/10 dark:shadow-black/40' : 'p-1.5'
        }`}
      >
        <Search className={`shrink-0 text-[#16A34A] ms-2.5 ${isHero ? 'w-5 h-5' : 'w-4 h-4'}`} />
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={t.hero.searchPlaceholder}
          aria-label={t.hero.searchPlaceholder}
          className={`w-full bg-transparent text-[#0B140E] dark:text-[#F5F7F5] placeholder:text-[#4B5E52] dark:placeholder:text-[#9CA3A0] focus:outline-none ${
            isHero ? 'text-sm sm:text-base py-2' : 'text-sm py-1.5'
          }`}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              setValue('');
              if (onSubmitQuery) onSubmitQuery('');
            }}
            aria-label={t.hero.clearBtn}
            className="p-2 rounded-lg text-[#4B5E52] dark:text-[#9CA3A0] hover:text-[#0B140E] dark:hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="submit"
          className={`shrink-0 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold transition-colors whitespace-nowrap ${
            isHero ? 'px-5 py-2.5 text-sm' : 'px-4 py-2 text-xs'
          }`}
        >
          {t.hero.searchBtn}
        </button>
      </form>

      {open && (suggestions.length > 0 || (value.trim() === '' && searchHistory.length > 0)) && (
        <div className="absolute left-0 right-0 mt-2 z-50 rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] shadow-xl overflow-hidden">
          {value.trim() !== '' && suggestions.length > 0 && (
            <div className="divide-y divide-[#D1DDD5]/60 dark:divide-[#25352A]/60">
              {suggestions.map((item, idx) => (
                <button
                  key={`${item.type}-${item.label}-${idx}`}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    if (item.type === 'product' && item.slug) {
                      navigate(`/products/${item.slug}`);
                    } else if (item.type === 'manufacturer' && item.slug) {
                      navigate(`/companies/${item.slug}`);
                    } else if (item.type === 'category' && item.slug) {
                      navigate(`/categories/${item.slug}`);
                    } else {
                      submit(item.query);
                    }
                  }}
                  className="w-full px-4 py-3 text-start flex items-center justify-between gap-3 hover:bg-[#EAF0EC] dark:hover:bg-[#16231B] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#0B140E] dark:text-[#F5F7F5] truncate">
                      {item.label}
                    </div>
                    <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
                      {item.sublabel}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#16A34A] shrink-0" />
                </button>
              ))}
            </div>
          )}

          {value.trim() === '' && searchHistory.length > 0 && (
            <div className="p-3 space-y-2">
              <div className="px-2 text-xs font-medium text-[#4B5E52] dark:text-[#9CA3A0]">
                {t.hero.recentSearches}
              </div>
              <div className="flex flex-col">
                {searchHistory.slice(0, 5).map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setValue(h.query);
                      submit(h.query);
                    }}
                    className="px-2 py-2 rounded-lg text-start text-sm flex items-center gap-2.5 text-[#0B140E] dark:text-[#F5F7F5] hover:bg-[#EAF0EC] dark:hover:bg-[#16231B] transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                    <span className="truncate">{h.query}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {showPopularAndRecent && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
          <span className="font-medium text-[#0B140E] dark:text-[#F5F7F5]">{t.hero.popularSearches}:</span>
          {POPULAR_SEARCHES.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setValue(term);
                submit(term);
              }}
              className="hover:text-[#22C55E] underline underline-offset-4 decoration-[#25352A] hover:decoration-[#22C55E] transition-colors whitespace-nowrap"
            >
              {term}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
