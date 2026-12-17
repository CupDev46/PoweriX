import React, { useEffect, useState } from 'react';
import { Cpu } from 'lucide-react';
import { getFallbackProductImage } from '../data/verifiedCatalog.ts';
import type { Company, Product } from '../types/catalog.ts';

export function PowerixSmallLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <img
        src="/assets/aistudio/small-logo_1fcb7999.png"
        alt="POWERIX"
        className="h-9 w-auto object-contain drop-shadow-[0_0_10px_rgba(34,197,94,0.22)]"
        referrerPolicy="no-referrer"
      />
    </span>
  );
}

export function PowerixLargeLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      <img
        src="/assets/aistudio/Big-logo_9519aa60.png"
        alt="POWERIX Official Brand Logo"
        className="h-28 md:h-32 w-auto object-contain drop-shadow-[0_0_18px_rgba(34,197,94,0.25)]"
        referrerPolicy="no-referrer"
      />
    </span>
  );
}

export function ManufacturerBadge({
  company,
  compact = false,
}: {
  company: Pick<Company, 'name' | 'brandColor' | 'officialLogoUrl'>;
  compact?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (company.officialLogoUrl && !imgFailed) {
    return (
      <div
        className={`inline-flex items-center justify-center bg-white rounded-md border border-[#D1DDD5] dark:border-[#25352A] ${
          compact ? 'px-2 py-1 h-7' : 'px-3 py-1.5 h-10'
        }`}
      >
        <img
          src={company.officialLogoUrl}
          alt={`${company.name} logo`}
          className="max-h-full max-w-[110px] object-contain"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-md border border-[#D1DDD5] dark:border-[#25352A] bg-[#F4F7F5] dark:bg-[#050807] ${
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
      }`}
    >
      <span
        className="w-2 h-4 rounded-xs shrink-0"
        style={{ backgroundColor: company.brandColor || '#16A34A' }}
        aria-hidden="true"
      />
      <span className="font-display font-semibold tracking-tight text-[#0B140E] dark:text-[#F5F7F5] whitespace-nowrap">
        {company.name}
      </span>
    </div>
  );
}

export function ProductImageFrame({
  product,
  className = 'aspect-[4/3]',
}: {
  product: Pick<Product, 'name' | 'modelNumber' | 'companyName' | 'categoryName' | 'imageUrl'> & {
    categorySlug?: string;
  };
  className?: string;
}) {
  const fallbackSrc = getFallbackProductImage(product.categorySlug, product.categoryName);
  const [remoteFailed, setRemoteFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  useEffect(() => {
    setRemoteFailed(false);
    setFallbackFailed(false);
  }, [product.imageUrl, fallbackSrc]);

  const activeSrc = !remoteFailed && product.imageUrl ? product.imageUrl : fallbackSrc;

  if (activeSrc && !fallbackFailed) {
    return (
      <div className={`relative overflow-hidden rounded-lg bg-[#050807] border border-[#D1DDD5] dark:border-[#25352A] ${className}`}>
        <img
          src={activeSrc}
          alt={`${product.companyName} ${product.modelNumber} — ${product.name}`}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => {
            if (!remoteFailed && product.imageUrl && activeSrc !== fallbackSrc) {
              setRemoteFailed(true);
            } else {
              setFallbackFailed(true);
            }
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-lg bg-[#EAF0EC] dark:bg-[#080E0B] border border-[#D1DDD5] dark:border-[#25352A] flex flex-col justify-between p-4 industrial-grid-bg ${className}`}
    >
      <div className="flex items-center justify-between text-xs text-[#4B5E52] dark:text-[#9CA3A0]">
        <span className="font-medium truncate">{product.companyName}</span>
        <Cpu className="w-4 h-4 text-[#16A34A] shrink-0" />
      </div>
      <div className="my-auto py-3 text-center">
        <div className="font-mono-tabular text-sm font-semibold text-[#0B140E] dark:text-[#F5F7F5] break-all">
          {product.modelNumber}
        </div>
        <div className="text-xs text-[#4B5E52] dark:text-[#9CA3A0] mt-1">
          {product.categoryName}
        </div>
      </div>
      <div className="h-0.5 w-full bg-gradient-to-r from-[#064E3B] via-[#16A34A] to-[#22C55E] opacity-70" />
    </div>
  );
}
