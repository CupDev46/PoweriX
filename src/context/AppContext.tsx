import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  VERIFIED_CATEGORIES,
  VERIFIED_COMPANIES,
  VERIFIED_OFFICIAL_SOURCES,
  VERIFIED_PRODUCTS,
} from '../data/verifiedCatalog.ts';
import {
  addUserFavorite,
  fetchPublicCatalogFromFirestore,
  fetchUserFavorites,
  fetchUserSearchHistory,
  recordUserSearchHistory,
  removeUserFavorite,
  upsertUserProfile,
} from '../lib/catalogStore.ts';
import { auth, logOut, signInWithGoogle } from '../lib/firebase.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type {
  Category,
  Company,
  FavoriteItem,
  Language,
  OfficialSource,
  Product,
  SearchHistoryItem,
  ThemeMode,
} from '../types/catalog.ts';

const ADMIN_EMAIL = 'yanis3mk14@gmail.com';
const STORAGE_COMPARE_KEY = 'powerix_compare_ids_v1';
const STORAGE_FAV_KEY = 'powerix_guest_favorites_v1';
const STORAGE_HISTORY_KEY = 'powerix_guest_history_v1';
const STORAGE_RECENT_VIEWED_KEY = 'powerix_recently_viewed_v1';
const STORAGE_THEME_KEY = 'powerix_theme_v1';
const STORAGE_LANG_KEY = 'powerix_lang_v1';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (typeof TRANSLATIONS)['en'];
  theme: ThemeMode;
  toggleTheme: () => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  companies: Company[];
  categories: Category[];
  products: Product[];
  officialSources: OfficialSource[];
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
  registerExternalProducts: (items: Product[]) => void;
  compareIds: string[];
  compareProducts: Product[];
  toggleCompare: (productId: string) => void;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  favorites: FavoriteItem[];
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (product: Product) => Promise<void>;
  searchHistory: SearchHistoryItem[];
  logSearchQuery: (query: string, resultCount: number) => Promise<void>;
  clearLocalSearchHistory: () => void;
  recentlyViewedIds: string[];
  recentlyViewedProducts: Product[];
  markProductViewed: (productId: string) => void;
  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
  routePath: string;
  navigate: (to: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [routePath, setRoutePath] = useState<string>(() => {
    return window.location.pathname + window.location.search;
  });

  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    return saved === 'ar' || saved === 'fr' ? saved : 'en';
  });

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [firestoreCompanies, setFirestoreCompanies] = useState<Company[]>([]);
  const [firestoreCategories, setFirestoreCategories] = useState<Category[]>([]);
  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [externalProducts, setExternalProducts] = useState<Product[]>([]);
  const [firestoreSources, setFirestoreSources] = useState<OfficialSource[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [compareIds, setCompareIds] = useState<string[]>(() =>
    safeJsonParse<string[]>(localStorage.getItem(STORAGE_COMPARE_KEY), []),
  );
  const [favorites, setFavorites] = useState<FavoriteItem[]>(() =>
    safeJsonParse<FavoriteItem[]>(localStorage.getItem(STORAGE_FAV_KEY), []),
  );
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(() =>
    safeJsonParse<SearchHistoryItem[]>(localStorage.getItem(STORAGE_HISTORY_KEY), []),
  );
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    safeJsonParse<string[]>(localStorage.getItem(STORAGE_RECENT_VIEWED_KEY), []),
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) return;
    window.history.pushState({}, '', to);
    setRoutePath(to);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoutePath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const tPack = TRANSLATIONS[language];
    document.documentElement.lang = language;
    document.documentElement.dir = tPack.dir;
    localStorage.setItem(STORAGE_LANG_KEY, language);
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const data = await fetchPublicCatalogFromFirestore();
      setFirestoreCompanies(data.companies);
      setFirestoreCategories(data.categories);
      setFirestoreProducts(data.products);
      setFirestoreSources(data.sources);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          if (nextUser.email) {
            await upsertUserProfile(nextUser.uid, nextUser.email, nextUser.displayName || '', language);
          }
          const [userFavs, userHist] = await Promise.all([
            fetchUserFavorites(nextUser.uid),
            fetchUserSearchHistory(nextUser.uid),
          ]);
          setFavorites(userFavs);
          setSearchHistory(userHist);
        } catch (err) {
          console.warn('Could not sync user profile/favorites:', err);
        }
      } else {
        setFavorites(safeJsonParse<FavoriteItem[]>(localStorage.getItem(STORAGE_FAV_KEY), []));
        setSearchHistory(safeJsonParse<SearchHistoryItem[]>(localStorage.getItem(STORAGE_HISTORY_KEY), []));
      }
    });
    return unsubscribe;
  }, [language]);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return user.email === ADMIN_EMAIL;
  }, [user]);

  const loginWithGoogle = useCallback(async () => {
    try {
      await signInWithGoogle();
      pushToast('success', 'Signed in successfully.');
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        pushToast('info', 'Sign-in cancelled.');
        return;
      }
      if (code === 'auth/popup-blocked') {
        pushToast('error', 'Sign-in popup was blocked by your browser. Please allow popups for this site and retry.');
        return;
      }
      console.warn('Google sign-in error:', code || error);
      pushToast('error', 'Could not complete Google sign-in.');
    }
  }, [pushToast]);

  const logout = useCallback(async () => {
    await logOut();
    pushToast('info', 'Signed out.');
  }, [pushToast]);

  const companies = useMemo(() => {
    const map = new Map<string, Company>();
    for (const c of VERIFIED_COMPANIES) map.set(c.id, c);
    for (const c of firestoreCompanies) map.set(c.id, c);
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [firestoreCompanies]);

  const categories = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of VERIFIED_CATEGORIES) map.set(c.id, c);
    for (const c of firestoreCategories) map.set(c.id, c);
    return Array.from(map.values());
  }, [firestoreCategories]);

  const registerExternalProducts = useCallback((items: Product[]) => {
    const incoming = items.filter(
      (p) => p.id.startsWith('nexar-') || p.id.startsWith('dk-') || p.id.startsWith('mouser-'),
    );
    if (incoming.length === 0) return;
    setExternalProducts((prev) => {
      const existingIds = new Set(prev.map((item) => item.id));
      const newOnes = incoming.filter((item) => !existingIds.has(item.id));
      if (newOnes.length === 0) return prev;
      return [...newOnes, ...prev].slice(0, 120);
    });
  }, []);

  const products = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of VERIFIED_PRODUCTS) map.set(p.id, p);
    for (const p of firestoreProducts) map.set(p.id, p);
    for (const p of externalProducts) {
      if (!map.has(p.id)) map.set(p.id, p);
    }
    return Array.from(map.values());
  }, [firestoreProducts, externalProducts]);

  const officialSources = useMemo(() => {
    const map = new Map<string, OfficialSource>();
    for (const s of VERIFIED_OFFICIAL_SOURCES) map.set(s.id, s);
    for (const s of firestoreSources) map.set(s.id, s);
    return Array.from(map.values());
  }, [firestoreSources]);

  const toggleCompare = useCallback(
    (productId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(productId)) {
          const next = prev.filter((id) => id !== productId);
          localStorage.setItem(STORAGE_COMPARE_KEY, JSON.stringify(next));
          pushToast('info', 'Removed from comparison.');
          return next;
        }
        if (prev.length >= 4) {
          pushToast('error', 'Maximum of 4 products can be compared at once.');
          return prev;
        }
        const next = [...prev, productId];
        localStorage.setItem(STORAGE_COMPARE_KEY, JSON.stringify(next));
        pushToast('success', 'Added to comparison table.');
        return next;
      });
    },
    [pushToast],
  );

  const removeFromCompare = useCallback((productId: string) => {
    setCompareIds((prev) => {
      const next = prev.filter((id) => id !== productId);
      localStorage.setItem(STORAGE_COMPARE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    localStorage.setItem(STORAGE_COMPARE_KEY, JSON.stringify([]));
  }, []);

  const compareProducts = useMemo(() => {
    return compareIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }, [compareIds, products]);

  const isFavorite = useCallback(
    (productId: string) => favorites.some((f) => f.productId === productId),
    [favorites],
  );

  const toggleFavorite = useCallback(
    async (product: Product) => {
      const existing = favorites.find((f) => f.productId === product.id);
      if (existing) {
        if (user) {
          await removeUserFavorite(existing.id);
        }
        setFavorites((prev) => {
          const next = prev.filter((f) => f.productId !== product.id);
          if (!user) localStorage.setItem(STORAGE_FAV_KEY, JSON.stringify(next));
          return next;
        });
        pushToast('info', 'Removed from favorites.');
      } else {
        if (user) {
          const created = await addUserFavorite(user.uid, product);
          setFavorites((prev) => [created, ...prev]);
        } else {
          const guestFav: FavoriteItem = {
            id: `guest_${product.id}`,
            userId: 'guest',
            productId: product.id,
            productSlug: product.slug,
            productName: product.name,
            modelNumber: product.modelNumber,
            companyName: product.companyName,
            createdAt: new Date().toISOString(),
          };
          setFavorites((prev) => {
            const next = [guestFav, ...prev];
            localStorage.setItem(STORAGE_FAV_KEY, JSON.stringify(next));
            return next;
          });
        }
        pushToast('success', 'Saved to favorites.');
      }
    },
    [favorites, pushToast, user],
  );

  const logSearchQuery = useCallback(
    async (qText: string, resultCount: number) => {
      const cleaned = qText.trim();
      if (!cleaned) return;
      const entry: SearchHistoryItem = {
        id: `hist_${Date.now()}`,
        userId: user?.uid,
        query: cleaned,
        resultCount,
        createdAt: new Date().toISOString(),
      };
      setSearchHistory((prev) => {
        const deduped = prev.filter((item) => item.query.toLowerCase() !== cleaned.toLowerCase());
        const next = [entry, ...deduped].slice(0, 15);
        if (!user) localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(next));
        return next;
      });
      if (user) {
        try {
          await recordUserSearchHistory(user.uid, cleaned, resultCount);
        } catch (err) {
          console.warn('Could not persist search history:', err);
        }
      }
    },
    [user],
  );

  const clearLocalSearchHistory = useCallback(() => {
    setSearchHistory([]);
    localStorage.removeItem(STORAGE_HISTORY_KEY);
  }, []);

  const markProductViewed = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      localStorage.setItem(STORAGE_RECENT_VIEWED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const recentlyViewedProducts = useMemo(() => {
    return recentlyViewedIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }, [products, recentlyViewedIds]);

  const value: AppContextValue = {
    language,
    setLanguage,
    t: TRANSLATIONS[language],
    theme,
    toggleTheme,
    user,
    authReady,
    isAdmin,
    loginWithGoogle,
    logout,
    companies,
    categories,
    products,
    officialSources,
    catalogLoading,
    refreshCatalog,
    registerExternalProducts,
    compareIds,
    compareProducts,
    toggleCompare,
    removeFromCompare,
    clearCompare,
    favorites,
    isFavorite,
    toggleFavorite,
    searchHistory,
    logSearchQuery,
    clearLocalSearchHistory,
    recentlyViewedIds,
    recentlyViewedProducts,
    markProductViewed,
    toasts,
    pushToast,
    dismissToast,
    routePath,
    navigate,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
