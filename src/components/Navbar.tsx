import React, { useState } from 'react';
import { Globe, Menu, Moon, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import type { Language } from '../types/catalog.ts';
import { PowerixSmallLogo } from './BrandVisuals.tsx';

export function Navbar() {
  const {
    t,
    language,
    setLanguage,
    theme,
    toggleTheme,
    routePath,
    navigate,
    compareIds,
    favorites,
    user,
    isAdmin,
    loginWithGoogle,
    logout,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pathname = routePath.split('?')[0] || '/';

  const navItems = [
    { path: '/', label: t.nav.home },
    { path: '/search', label: t.nav.explore },
    { path: '/companies', label: t.nav.companies },
    { path: '/categories', label: t.nav.categories },
    { path: '/compare', label: `${t.nav.compare}${compareIds.length > 0 ? ` (${compareIds.length})` : ''}` },
    { path: '/favorites', label: `${t.nav.favorites}${favorites.length > 0 ? ` (${favorites.length})` : ''}` },
    { path: '/about', label: t.nav.about },
    ...(isAdmin ? [{ path: '/admin', label: t.nav.admin }] : []),
  ];

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#D1DDD5] dark:border-[#25352A] bg-white/95 dark:bg-[#050807]/95 backdrop-blur-md">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-[#22C55E] rounded-md"
          aria-label="POWERIX Home"
        >
          <PowerixSmallLogo />
        </a>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const active =
              item.path === '/'
                ? pathname === '/'
                : pathname === item.path || pathname.startsWith(`${item.path}/`);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'border-[#16A34A] text-[#0B140E] dark:text-[#F5F7F5]'
                    : 'border-transparent text-[#4B5E52] dark:text-[#9CA3A0] hover:text-[#0B140E] dark:hover:text-[#F5F7F5]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5 border border-[#D1DDD5] dark:border-[#25352A] rounded-lg px-2.5 py-1.5 bg-[#F4F7F5] dark:bg-[#111A14]">
            <Globe className="w-3.5 h-3.5 text-[#16A34A]" />
            <select
              aria-label="Language selector"
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-transparent text-xs font-medium text-[#0B140E] dark:text-[#F5F7F5] focus:outline-none cursor-pointer"
            >
              <option value="en" className="bg-white dark:bg-[#111A14]">EN</option>
              <option value="ar" className="bg-white dark:bg-[#111A14]">AR</option>
              <option value="fr" className="bg-white dark:bg-[#111A14]">FR</option>
            </select>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="p-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#111A14] text-[#0B140E] dark:text-[#F5F7F5] hover:border-[#16A34A] transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#22C55E]" /> : <Moon className="w-4 h-4 text-[#064E3B]" />}
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => logout()}
              className="px-3.5 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] hover:border-[#16A34A] text-xs font-medium text-[#0B140E] dark:text-[#F5F7F5] whitespace-nowrap shrink-0 transition-colors"
            >
              {t.nav.signOut}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => loginWithGoogle()}
              className="px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {t.nav.signIn}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="lg:hidden p-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] text-[#0B140E] dark:text-[#F5F7F5]"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#0B100D] px-4 py-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                className="px-3 py-2.5 rounded-lg text-sm font-medium border border-[#D1DDD5] dark:border-[#25352A] text-[#0B140E] dark:text-[#F5F7F5] hover:border-[#16A34A]"
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#D1DDD5] dark:border-[#25352A]">
            <div className="flex items-center gap-2">
              <select
                aria-label="Mobile language selector"
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="px-3 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#111A14] text-sm"
              >
                <option value="en">English</option>
                <option value="ar">العربية</option>
                <option value="fr">Français</option>
              </select>
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2.5 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#111A14]"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-[#22C55E]" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
            {user ? (
              <button
                type="button"
                onClick={() => logout()}
                className="px-4 py-2 rounded-lg border border-[#D1DDD5] dark:border-[#25352A] text-sm font-medium"
              >
                {t.nav.signOut}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => loginWithGoogle()}
                className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-sm font-semibold"
              >
                {t.nav.signIn}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
