import { Heart } from 'lucide-react';
import { CATEGORIES, type CategoryId, type Currency, type Language } from '../types/store.ts';
import { COPY } from '../i18n/copy.ts';
import { NovaPicksLogo } from './NovaPicksLogo.tsx';

interface NavbarProps {
  lang: Language;
  currency: Currency;
  wishlistCount: number;
  wishlistOnly: boolean;
  onToggleWishlistOnly: () => void;
  onToggleLang: () => void;
  onChangeCurrency: (currency: Currency) => void;
  onSelectCategory: (cat: CategoryId | 'all') => void;
}

export function Navbar({
  lang,
  currency,
  wishlistCount,
  wishlistOnly,
  onToggleWishlistOnly,
  onToggleLang,
  onChangeCurrency,
  onSelectCategory,
}: NavbarProps) {
  const t = COPY[lang];

  const handleNavClick = (cat: CategoryId) => {
    onSelectCategory(cat);
    const el = document.getElementById('catalog-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#070E22]/95 backdrop-blur-md text-white border-b border-[#D4AF37]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Geometric Luxury Logo + Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectCategory('all');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-bold tracking-tight text-[#E5C158] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] rounded"
        >
          <NovaPicksLogo className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
          <span>{t.brand}</span>
        </a>

        {/* Zone 2: Concise single-line category links */}
        <nav
          aria-label="Primary categories"
          className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-slate-200"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleNavClick(cat.id)}
              className="hover:text-[#FACC15] hover:underline underline-offset-4 decoration-[#FACC15] decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] rounded"
            >
              {lang === 'ar' ? cat.shortAr : cat.shortEn}
            </button>
          ))}
        </nav>

        {/* Zone 3: Wishlist Counter, Currency & Language Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onToggleWishlistOnly();
              const el = document.getElementById('catalog-section');
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            aria-pressed={wishlistOnly}
            aria-label={t.wishlistFilter}
            className={`h-9 px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
              wishlistOnly
                ? 'bg-[#EF4444] border-[#EF4444] text-white'
                : 'bg-[#0F1938] border-[#D4AF37]/30 text-white hover:border-[#D4AF37]/60'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${wishlistOnly ? 'fill-white text-white' : 'text-[#EF4444] fill-[#EF4444]'}`}
            />
            <span>{wishlistCount}</span>
          </button>

          <label htmlFor="currency-select" className="sr-only">
            Currency
          </label>
          <select
            id="currency-select"
            value={currency}
            onChange={(e) => onChangeCurrency(e.target.value as Currency)}
            className="h-9 px-2 text-xs font-semibold bg-[#0F1938] text-[#FACC15] border border-[#D4AF37]/30 rounded-md hover:border-[#D4AF37]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <option value="USD">$ USD</option>
            <option value="EUR">€ EUR</option>
            <option value="AED">AED</option>
          </select>

          <button
            type="button"
            onClick={onToggleLang}
            className="h-9 px-3 text-xs font-bold bg-[#EF4444] hover:bg-[#DC2626] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            {lang === 'en' ? 'عربي' : 'EN'}
          </button>
        </div>
      </div>
    </header>
  );
}
