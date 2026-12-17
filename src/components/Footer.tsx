import React from 'react';
import { useApp } from '../context/AppContext.tsx';
import { PowerixSmallLogo } from './BrandVisuals.tsx';

export function Footer() {
  const { t, navigate } = useApp();

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="border-t border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#050807] mt-16">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-4">
            <PowerixSmallLogo />
            <p className="text-sm text-[#4B5E52] dark:text-[#9CA3A0] max-w-md leading-relaxed">
              {t.footer.tagline}
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="font-semibold text-[#0B140E] dark:text-[#F5F7F5]">{t.nav.explore}</h3>
            <ul className="space-y-2 text-[#4B5E52] dark:text-[#9CA3A0]">
              <li>
                <a href="/search" onClick={(e) => handleNav(e, '/search')} className="hover:text-[#22C55E] transition-colors">
                  {t.search.title}
                </a>
              </li>
              <li>
                <a href="/companies" onClick={(e) => handleNav(e, '/companies')} className="hover:text-[#22C55E] transition-colors">
                  {t.nav.companies}
                </a>
              </li>
              <li>
                <a href="/categories" onClick={(e) => handleNav(e, '/categories')} className="hover:text-[#22C55E] transition-colors">
                  {t.nav.categories}
                </a>
              </li>
              <li>
                <a href="/compare" onClick={(e) => handleNav(e, '/compare')} className="hover:text-[#22C55E] transition-colors">
                  {t.nav.compare}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="font-semibold text-[#0B140E] dark:text-[#F5F7F5]">{t.nav.about}</h3>
            <ul className="space-y-2 text-[#4B5E52] dark:text-[#9CA3A0]">
              <li>
                <a href="/favorites" onClick={(e) => handleNav(e, '/favorites')} className="hover:text-[#22C55E] transition-colors">
                  {t.nav.favorites}
                </a>
              </li>
              <li>
                <a href="/about" onClick={(e) => handleNav(e, '/about')} className="hover:text-[#22C55E] transition-colors">
                  {t.nav.about}
                </a>
              </li>
              <li>
                <a href="/admin" onClick={(e) => handleNav(e, '/admin')} className="hover:text-[#22C55E] transition-colors">
                  {t.nav.admin}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#D1DDD5] dark:border-[#25352A] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
          <span>© {new Date().getFullYear()} POWERIX. {t.footer.rights}</span>
          <span>Verified Manufacturer Links · Official Datasheets · Industrial Component Search</span>
        </div>
      </div>
    </footer>
  );
}
