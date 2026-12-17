import React from 'react';
import { PowerixLargeLogo } from '../components/BrandVisuals.tsx';
import { useApp } from '../context/AppContext.tsx';

export function AboutPage() {
  const { companies, categories, products, navigate } = useApp();

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="space-y-6">
        <PowerixLargeLogo />
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B140E] dark:text-[#F5F7F5]">
          About POWERIX
        </h1>
        <p className="text-base text-[#4B5E52] dark:text-[#9CA3A0] max-w-3xl leading-relaxed">
          POWERIX is a centralized engineering search engine and discovery platform built for electrical engineers, automation integrators, maintenance technicians, and procurement teams.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-6 space-y-1">
          <div className="font-mono-tabular text-3xl font-bold text-[#16A34A] dark:text-[#22C55E]">
            {companies.length}
          </div>
          <div className="text-sm font-medium">Indexed Manufacturers</div>
          <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
            Direct links to official manufacturer websites and portals.
          </div>
        </div>
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-6 space-y-1">
          <div className="font-mono-tabular text-3xl font-bold text-[#16A34A] dark:text-[#22C55E]">
            {products.length}
          </div>
          <div className="text-sm font-medium">Indexed Components</div>
          <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
            Verified model numbers, part numbers, and technical specs.
          </div>
        </div>
        <div className="rounded-xl border border-[#D1DDD5] dark:border-[#25352A] bg-white dark:bg-[#111A14] p-6 space-y-1">
          <div className="font-mono-tabular text-3xl font-bold text-[#16A34A] dark:text-[#22C55E]">
            {categories.length}
          </div>
          <div className="text-sm font-medium">Engineering Categories</div>
          <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
            From PLC controllers and switchgear to semiconductors.
          </div>
        </div>
      </div>

      <div className="space-y-6 border-t border-[#D1DDD5] dark:border-[#25352A] pt-8">
        <h2 className="font-display text-2xl font-bold">Data Integrity & Official Sourcing</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#4B5E52] dark:text-[#9CA3A0] leading-relaxed">
          <div className="space-y-2">
            <h3 className="font-semibold text-[#0B140E] dark:text-[#F5F7F5]">01. Verified Manufacturer Provenance</h3>
            <p>
              POWERIX records preserve explicit source provenance, official product URLs, and verification dates. Datasheet download buttons are shown exclusively when an official technical document URL is verified.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold text-[#0B140E] dark:text-[#F5F7F5]">02. Transparent Synchronization</h3>
            <p>
              Our synchronization pipeline checks configured manufacturer endpoints honestly, validates HTTP reachability without bypassing access restrictions, and reports any API credential requirements directly in the Admin Console.
            </p>
          </div>
        </div>

        <div className="pt-4">
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold"
          >
            Open Component Search Engine
          </button>
        </div>
      </div>
    </div>
  );
}
