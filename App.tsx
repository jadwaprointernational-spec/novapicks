import { useEffect, useMemo, useState } from 'react';
import { Heart, KeyRound, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  CATEGORIES,
  type CategoryId,
  type Currency,
  type Language,
  type Product,
  type PublicFulfilledRequest,
  type SiteSettings,
} from './types/store.ts';
import { COPY } from './i18n/copy.ts';
import { buildJsonLdSchema, getBestStoreOffer } from './utils/seo.ts';
import {
  LS_WISHLIST_KEY,
  loadLocalCatalog,
  loadLocalRequests,
  loadLocalSettings,
  saveLocalCatalog,
  saveLocalSettings,
  toPublicFulfilledRequests,
} from './utils/localStore.ts';
import { Navbar } from './components/Navbar.tsx';
import { HeroSpotlight } from './components/HeroSpotlight.tsx';
import { ProductCard } from './components/ProductCard.tsx';
import { DealConciergeSection } from './components/DealConciergeSection.tsx';
import { NewsletterSection } from './components/NewsletterSection.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import { AdminModal } from './components/AdminModal.tsx';

type SortMode = 'featured' | 'rating' | 'price-asc' | 'price-desc';
type LegalTopic = 'about' | 'privacy' | 'disclosure' | null;

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [products, setProducts] = useState<Product[]>(() => loadLocalCatalog());
  const [fulfilledRequests, setFulfilledRequests] = useState<PublicFulfilledRequest[]>(() =>
    toPublicFulfilledRequests(loadLocalRequests())
  );
  const [settings, setSettings] = useState<SiteSettings>(() => loadLocalSettings());
  const [loading] = useState(false);

  const [activeCategory, setActiveCategory] = useState<CategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('featured');
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LS_WISHLIST_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [legalModal, setLegalModal] = useState<LegalTopic>(null);
  const [adminOpen, setAdminOpen] = useState(false);

  const t = COPY[lang];

  const syncCatalogState = (nextProducts: Product[]) => {
    setProducts(nextProducts);
    try {
      saveLocalCatalog(nextProducts);
    } catch {
      // ignore storage quota errors
    }
  };

  const syncSettingsState = (nextSettings: SiteSettings) => {
    const saved = saveLocalSettings(nextSettings);
    setSettings(saved);
  };

  const toggleWishlist = (id: string) => {
    setWishlistIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(LS_WISHLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Keep detail modal synchronized if product edited in Admin
  useEffect(() => {
    if (!detailProduct) return;
    const fresh = products.find((p) => p.id === detailProduct.id);
    if (fresh) {
      setDetailProduct(fresh);
    } else {
      setDetailProduct(null);
    }
  }, [products, detailProduct?.id]);

  // Sync HTML lang/dir & dynamic SEO tags
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title =
      lang === 'ar'
        ? 'نوفا بيكس NovaPicks — منصة مقارنة الأسعار العالمية والترشيح الذكي'
        : 'NovaPicks — Global Price Comparison & Curated Smart Picks';

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        lang === 'ar'
          ? 'نوفر عليك وقت وجهد البحث ونقارن الأسعار عبر Amazon و eBay و AliExpress و Temu و Walmart.'
          : 'Compare global prices across Amazon, eBay, AliExpress, Temu, and Walmart to find top-rated smart products.'
      );
    }
  }, [lang]);

  // Inject / update Google Search Console verification meta tag dynamically
  useEffect(() => {
    if (!settings.gscVerificationCode) return;
    let tag = document.querySelector('meta[name="google-site-verification"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'google-site-verification');
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', settings.gscVerificationCode);
  }, [settings.gscVerificationCode]);

  // Handle deep-linked ?product=<slug>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('product');
    if (slug && products.length > 0) {
      setHighlightedSlug(slug);
      const matched = products.find((p) => p.slug === slug || p.id === slug);
      if (matched) {
        setTimeout(() => {
          const el = document.getElementById(`product-${matched.slug}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 250);
      }
    }
  }, [products.length]);

  const productOfDay = useMemo(
    () => products.find((p) => p.isProductOfTheDay) || products[0],
    [products]
  );

  const weeklyTrends = useMemo(
    () => products.filter((p) => p.isWeeklyTrend && p.id !== productOfDay?.id),
    [products, productOfDay]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (wishlistOnly && !wishlistIds.includes(p.id)) return false;
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (!q) return true;
      const storeNames = (p.storeOffers || []).map((o) => o.storeName.toLowerCase()).join(' ');
      return (
        p.nameEn.toLowerCase().includes(q) ||
        p.nameAr.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q) ||
        p.descriptionAr.toLowerCase().includes(q) ||
        p.storeName.toLowerCase().includes(q) ||
        storeNames.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'price-asc') {
        return getBestStoreOffer(a).priceUsd - getBestStoreOffer(b).priceUsd;
      }
      if (sortBy === 'price-desc') {
        return getBestStoreOffer(b).priceUsd - getBestStoreOffer(a).priceUsd;
      }
      const scoreA =
        (a.isProductOfTheDay ? 4 : 0) + (a.isWeeklyTrend ? 2 : 0) + (a.isEditorsChoice ? 1 : 0);
      const scoreB =
        (b.isProductOfTheDay ? 4 : 0) + (b.isWeeklyTrend ? 2 : 0) + (b.isEditorsChoice ? 1 : 0);
      return scoreB - scoreA;
    });
  }, [products, activeCategory, searchQuery, sortBy, wishlistOnly, wishlistIds]);

  const jsonLd = useMemo(() => {
    const origin =
      settings.siteUrl || (typeof window !== 'undefined' ? window.location.origin : '');
    return JSON.stringify(buildJsonLdSchema(products, lang, origin)).replace(/</g, '\\u003c');
  }, [products, lang, settings.siteUrl]);

  useEffect(() => {
    let script = document.getElementById('novapicks-jsonld') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'novapicks-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = jsonLd;
  }, [jsonLd]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#070E22] text-white">
      <Navbar
        lang={lang}
        currency={currency}
        wishlistCount={wishlistIds.length}
        wishlistOnly={wishlistOnly}
        onToggleWishlistOnly={() => setWishlistOnly((prev) => !prev)}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
        onChangeCurrency={setCurrency}
        onSelectCategory={(cat) => {
          setWishlistOnly(false);
          setActiveCategory(cat);
        }}
      />

      <main className="flex-1">
        {/* Section 1: Royal Value Proposition + Product of the Day & Trending */}
        <HeroSpotlight
          productOfDay={productOfDay}
          weeklyTrends={weeklyTrends}
          dealEndsAt={settings.dealEndsAt}
          lang={lang}
          currency={currency}
          wishlistIds={wishlistIds}
          onToggleWishlist={toggleWishlist}
          onOpenProductDetail={setDetailProduct}
        />

        {/* Section 2: Five Categories + Wishlist + Instant Search + Comparison Grid */}
        <section
          id="catalog-section"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
        >
          {/* Filter & Search Bar */}
          <div className="bg-[#0F1938]/90 backdrop-blur-md rounded-2xl border border-[#D4AF37]/25 shadow-[0_10px_30px_rgba(2,6,23,0.45)] p-4 sm:p-5 mb-8 space-y-4">
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#E5C158] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full h-11 ps-10 pe-9 text-sm bg-[#070E22] text-white placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FACC15] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 -translate-y-1/2 end-3 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Sort Control */}
              <div className="flex items-center gap-2 shrink-0">
                <SlidersHorizontal className="w-4 h-4 text-[#E5C158] hidden sm:block" />
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortMode)}
                  className="h-11 px-3.5 text-sm font-medium bg-[#070E22] border border-[#D4AF37]/30 rounded-xl text-[#FACC15] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                >
                  <option value="featured">{t.sortFeatured}</option>
                  <option value="rating">{t.sortRating}</option>
                  <option value="price-asc">{t.sortPriceAsc}</option>
                  <option value="price-desc">{t.sortPriceDesc}</option>
                </select>
              </div>
            </div>

            {/* 5 Category Tabs + Wishlist Filter */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => {
                  setWishlistOnly(false);
                  setActiveCategory('all');
                }}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCategory === 'all' && !wishlistOnly
                    ? 'bg-[#FACC15] text-[#070E22]'
                    : 'bg-[#070E22] border border-[#D4AF37]/25 text-slate-200 hover:border-[#D4AF37]/60'
                }`}
              >
                {t.allCategories}
              </button>

              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id && !wishlistOnly;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setWishlistOnly(false);
                      setActiveCategory(cat.id);
                    }}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FACC15] text-[#070E22]'
                        : 'bg-[#070E22] border border-[#D4AF37]/25 text-slate-200 hover:border-[#D4AF37]/60'
                    }`}
                  >
                    {lang === 'ar' ? cat.labelAr : cat.labelEn}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setWishlistOnly((prev) => !prev)}
                className={`px-3.5 py-2 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  wishlistOnly
                    ? 'bg-[#EF4444] text-white'
                    : 'bg-[#070E22] border border-[#D4AF37]/25 text-slate-200 hover:border-[#EF4444]/60'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    wishlistOnly ? 'fill-white text-white' : 'text-[#EF4444] fill-[#EF4444]'
                  }`}
                />
                <span>
                  {t.wishlistFilter} ({wishlistIds.length})
                </span>
              </button>
            </div>
          </div>

          {/* Results Count Header */}
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#E5C158]">
              {wishlistOnly
                ? `${t.wishlistFilter}`
                : activeCategory === 'all'
                  ? t.allCategories
                  : lang === 'ar'
                    ? CATEGORIES.find((c) => c.id === activeCategory)?.labelAr
                    : CATEGORIES.find((c) => c.id === activeCategory)?.labelEn}
            </h2>
            <span className="text-xs sm:text-sm text-slate-300 font-medium tabular-nums">
              {filteredProducts.length} {t.resultsCount}
            </span>
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-[#0F1938]/80 rounded-2xl border border-[#D4AF37]/20 h-96 animate-pulse"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-[#0F1938]/90 rounded-2xl border border-[#D4AF37]/25 p-12 text-center">
              <h3 className="font-display text-lg font-bold text-[#E5C158]">
                {lang === 'ar'
                  ? 'المتجر جاهز لإضافة منتجاتك الحقيقية'
                  : 'Your store catalog is ready for your products'}
              </h3>
              <p className="mt-2 text-sm text-white/90">
                {lang === 'ar'
                  ? 'تم مسح المنتجات التجريبية. افتح لوحة تحكم المالك لإضافة أول منتج مع مقارنة أسعاره العالمية.'
                  : 'All demo products have been cleared. Open the Owner Console to publish your first real pick with multi-store pricing.'}
              </p>
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="mt-5 h-10 px-5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg cursor-pointer transition-colors"
              >
                {lang === 'ar' ? 'فتح لوحة التحكم لإضافة منتج' : 'Open Owner Console'}
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-[#0F1938]/90 rounded-2xl border border-[#D4AF37]/25 p-12 text-center">
              <h3 className="font-display text-lg font-bold text-[#E5C158]">
                {t.noResultsTitle}
              </h3>
              <p className="mt-2 text-sm text-white/90">{t.noResultsDesc}</p>
              <button
                type="button"
                onClick={() => {
                  setWishlistOnly(false);
                  setActiveCategory('all');
                  setSearchQuery('');
                }}
                className="mt-5 h-10 px-5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                {t.clearFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  lang={lang}
                  currency={currency}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={toggleWishlist}
                  onOpenDetail={setDetailProduct}
                  highlighted={highlightedSlug === product.slug}
                />
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Deal Concierge & Free Visitor Registration */}
        <DealConciergeSection
          lang={lang}
          currency={currency}
          fulfilledRequests={fulfilledRequests}
        />

        {/* Section 4: VIP Smart Finds Newsletter Signup */}
        <NewsletterSection lang={lang} />

        {/* Section 5: Editorial Trust Banner */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="bg-[#0F1938]/90 rounded-2xl border border-[#D4AF37]/25 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-bold text-[#10B981]">
                <ShieldCheck className="w-4 h-4" />
                <span>{t.editorsChoice}</span>
              </div>
              <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#E5C158]">
                {t.editorialTitle}
              </h2>
              <p className="mt-2 text-sm text-white/95 leading-relaxed">{t.editorialBody}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#FACC15] shrink-0">
              <span>Amazon</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span>eBay</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span>AliExpress</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span>Temu</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span>Walmart</span>
            </div>
          </div>
        </section>
      </main>

      {/* Section 4: Footer with Legal Pages, Bilingual Disclosure & Secret Admin Icon */}
      <footer className="bg-[#050A18] text-slate-300 border-t border-[#D4AF37]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          {/* Bilingual Affiliate Disclosure */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-800/80 text-xs leading-relaxed text-slate-300">
            <div>
              <p className="font-bold text-[#E5C158] mb-1">{COPY.en.disclosureTitle}</p>
              <p>{COPY.en.disclosureBody}</p>
            </div>
            <div dir="rtl">
              <p className="font-bold text-[#E5C158] mb-1">{COPY.ar.disclosureTitle}</p>
              <p>{COPY.ar.disclosureBody}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
            <p>{t.copyright}</p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setLegalModal('about')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.aboutUs}
              </button>
              <span aria-hidden="true" className="text-slate-600">
                |
              </span>
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.privacyPolicy}
              </button>
              <span aria-hidden="true" className="text-slate-600">
                |
              </span>
              <button
                type="button"
                onClick={() => setLegalModal('disclosure')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.disclosureTitle}
              </button>
              <span aria-hidden="true" className="text-slate-600">
                |
              </span>
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FACC15] transition-colors"
              >
                Sitemap
              </a>

              {/* Secret Owner Admin Panel Trigger */}
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                aria-label={t.adminTitle}
                title={t.adminTitle}
                className="p-1.5 text-slate-600 hover:text-[#FACC15] rounded-md transition-colors cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Product Detail & 6-Store Comparison Review Modal */}
      <ProductDetailModal
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        lang={lang}
        currency={currency}
        isWishlisted={detailProduct ? wishlistIds.includes(detailProduct.id) : false}
        onToggleWishlist={toggleWishlist}
      />

      {/* Footer Legal Pages Modal (About Us / Privacy Policy / Affiliate Disclosure) */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLegalModal(null);
          }}
        >
          <div className="w-full max-w-lg bg-[#0F1938] text-white rounded-2xl border border-[#D4AF37]/35 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
              <h3 className="font-display text-lg font-bold text-[#FACC15]">
                {legalModal === 'about'
                  ? t.aboutUs
                  : legalModal === 'privacy'
                    ? t.privacyPolicy
                    : t.disclosureTitle}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label={t.close}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-white/95 leading-relaxed">
              {legalModal === 'about'
                ? t.aboutBody
                : legalModal === 'privacy'
                  ? t.privacyBody
                  : t.disclosureBody}
            </p>
            <div className="pt-2 text-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="h-9 px-4 bg-[#E5C158] hover:bg-[#FACC15] text-[#070E22] text-xs font-bold rounded-lg cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Secret Owner Admin Modal */}
      <AdminModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        lang={lang}
        products={products}
        settings={settings}
        onCatalogUpdated={syncCatalogState}
        onSettingsUpdated={syncSettingsState}
        onFulfilledUpdated={setFulfilledRequests}
      />
    </div>
  );
}
