import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { CategoriesPage, CategoryDetailPage } from './pages/CategoriesPage.tsx';
import { CompaniesDirectoryPage, CompanyDetailPage } from './pages/CompaniesPage.tsx';
import { ComparePage } from './pages/ComparePage.tsx';
import { FavoritesPage } from './pages/FavoritesPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ProductDetailsPage } from './pages/ProductDetailsPage.tsx';
import { SearchPage } from './pages/SearchPage.tsx';

function RouterView() {
  const { routePath } = useApp();
  const pathname = (routePath.split('?')[0] || '/').replace(/\/+$/, '') || '/';

  if (pathname === '/') return <HomePage />;
  if (pathname === '/search') return <SearchPage />;
  if (pathname.startsWith('/products/')) {
    const slug = decodeURIComponent(pathname.slice('/products/'.length));
    return <ProductDetailsPage slug={slug} />;
  }
  if (pathname === '/companies') return <CompaniesDirectoryPage />;
  if (pathname.startsWith('/companies/')) {
    const slug = decodeURIComponent(pathname.slice('/companies/'.length));
    return <CompanyDetailPage slug={slug} />;
  }
  if (pathname === '/categories') return <CategoriesPage />;
  if (pathname.startsWith('/categories/')) {
    const slug = decodeURIComponent(pathname.slice('/categories/'.length));
    return <CategoryDetailPage slug={slug} />;
  }
  if (pathname === '/compare') return <ComparePage />;
  if (pathname === '/favorites') return <FavoritesPage />;
  if (pathname === '/about') return <AboutPage />;
  if (pathname === '/admin') return <AdminPage />;

  return <HomePage />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <div className="min-h-screen flex flex-col bg-[#F4F7F5] dark:bg-[#0B100D] text-[#0B140E] dark:text-[#F5F7F5] transition-colors">
          <Navbar />
          <main className="flex-1">
            <RouterView />
          </main>
          <Footer />
          <ToastContainer />
        </div>
      </AppProvider>
    </ErrorBoundary>
  );
}
