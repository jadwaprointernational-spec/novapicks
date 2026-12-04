import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Eye,
  Flame,
  Heart,
  Image as ImageIcon,
  Play,
  Search,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  CATEGORIES,
  type Currency,
  type Language,
  type Product,
} from '../types/store.ts';
import { COPY } from '../i18n/copy.ts';
import { formatPrice, getSortedStoreOffers } from '../utils/seo.ts';
import { ShareMenu } from './ShareMenu.tsx';
import { ProductIllustration } from './ProductIllustration.tsx';

interface HeroSpotlightProps {
  productOfDay: Product | undefined;
  weeklyTrends: Product[];
  dealEndsAt: string;
  lang: Language;
  currency: Currency;
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onOpenProductDetail: (product: Product) => void;
}

function getRemainingParts(targetIso: string) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSeconds = Math.floor(diff / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return {
    h: String(h).padStart(2, '0'),
    m: String(m).padStart(2, '0'),
    s: String(s).padStart(2, '0'),
  };
}

export function HeroSpotlight({
  productOfDay,
  weeklyTrends,
  dealEndsAt,
  lang,
  currency,
  wishlistIds,
  onToggleWishlist,
  onOpenProductDetail,
}: HeroSpotlightProps) {
  const t = COPY[lang];
  const [countdown, setCountdown] = useState(() => getRemainingParts(dealEndsAt));
  const [showVideo, setShowVideo] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setCountdown(getRemainingParts(dealEndsAt));
    const timer = setInterval(() => {
      setCountdown(getRemainingParts(dealEndsAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [dealEndsAt]);

  useEffect(() => {
    setShowVideo(false);
    setImgError(false);
  }, [productOfDay?.id]);

  const sortedOffers = productOfDay ? getSortedStoreOffers(productOfDay) : [];
  const bestOffer = sortedOffers[0];
  const isWishlisted = productOfDay ? wishlistIds.includes(productOfDay.id) : false;

  const discountPct =
    productOfDay &&
    bestOffer &&
    productOfDay.originalPriceUsd &&
    productOfDay.originalPriceUsd > bestOffer.priceUsd
      ? Math.round(
          ((productOfDay.originalPriceUsd - bestOffer.priceUsd) / productOfDay.originalPriceUsd) *
            100
        )
      : 0;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-6 space-y-6">
      {/* Hero Display Headline + 3-Card Value Architecture */}
      <div className="pt-2 pb-2 space-y-6 sm:space-y-8">
        <div className="max-w-5xl space-y-2.5">
          <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#10B981]">
            {t.heroKicker}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-bold text-[#FACC15] leading-[1.28] text-balance">
            {t.heroValueProp}
          </h1>
        </div>

        {/* 3 Luxury Feature Cards (3 columns on laptop/desktop, stacked on mobile) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Card 1: Full Comparison & Time Savings */}
          <div className="bg-[#0F1938]/95 border border-[#D4AF37]/30 rounded-2xl p-5 sm:p-6 shadow-[0_10px_30px_rgba(2,6,23,0.45)] flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#070E22] border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
                <Search className="w-5 h-5 text-[#FACC15]" />
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#E5C158] leading-snug">
                {t.heroCards.compareTitle}
              </h2>
            </div>
            <p className="text-[15px] sm:text-base text-white/95 leading-relaxed">
              {t.heroCards.compareBody}
            </p>
          </div>

          {/* Card 2: Exposing Flaws & Subtle Details */}
          <div className="bg-[#0F1938]/95 border border-[#D4AF37]/30 rounded-2xl p-5 sm:p-6 shadow-[0_10px_30px_rgba(2,6,23,0.45)] flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#070E22] border border-[#EF4444]/40 flex items-center justify-center shrink-0">
                <Eye className="w-5 h-5 text-[#EF4444]" />
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#E5C158] leading-snug">
                {t.heroCards.exposeTitle}
              </h2>
            </div>
            <p className="text-[15px] sm:text-base text-white/95 leading-relaxed">
              {t.heroCards.exposePrefix}
              <strong className="font-bold text-[#FACC15]">
                {t.heroCards.exposeHighlight}
              </strong>
              {t.heroCards.exposeSuffix}
            </p>
          </div>

          {/* Card 3: Simplified Smart Solutions */}
          <div className="bg-[#0F1938]/95 border border-[#D4AF37]/30 rounded-2xl p-5 sm:p-6 shadow-[0_10px_30px_rgba(2,6,23,0.45)] flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#070E22] border border-[#10B981]/40 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#10B981]" />
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#E5C158] leading-snug">
                {t.heroCards.smartTitle}
              </h2>
            </div>
            <p className="text-[15px] sm:text-base text-white/95 leading-relaxed">
              {t.heroCards.smartBody}
            </p>
          </div>
        </div>
      </div>

      {/* Main Product of the Day Split Showcase */}
      {productOfDay && bestOffer && (
        <div className="bg-[#0F1938]/90 backdrop-blur-md rounded-2xl shadow-[0_16px_45px_rgba(2,6,23,0.55)] overflow-hidden border border-[#D4AF37]/25">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Media Frame */}
            <div className="lg:col-span-6 relative bg-[#070E22] min-h-[260px] sm:min-h-[380px] lg:min-h-[460px] overflow-hidden group">
              {showVideo && productOfDay.videoUrl ? (
                <video
                  src={productOfDay.videoUrl}
                  poster={productOfDay.imageUrl || undefined}
                  controls
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : productOfDay.imageUrl && !imgError ? (
                <button
                  type="button"
                  onClick={() => onOpenProductDetail(productOfDay)}
                  className="w-full h-full block cursor-pointer"
                  aria-label={lang === 'ar' ? productOfDay.nameAr : productOfDay.nameEn}
                >
                  <img
                    src={productOfDay.imageUrl}
                    alt={lang === 'ar' ? productOfDay.nameAr : productOfDay.nameEn}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenProductDetail(productOfDay)}
                  className="w-full h-full block cursor-pointer"
                >
                  <ProductIllustration
                    illustrationKey={productOfDay.illustrationKey}
                    category={productOfDay.category}
                    title={lang === 'ar' ? productOfDay.nameAr : productOfDay.nameEn}
                  />
                </button>
              )}

              {/* Wishlist Heart */}
              <button
                type="button"
                onClick={() => onToggleWishlist(productOfDay.id)}
                aria-pressed={isWishlisted}
                aria-label={t.wishlistFilter}
                className="absolute top-4 end-4 w-10 h-10 rounded-full bg-[#070E22]/85 hover:bg-[#070E22] border border-[#D4AF37]/35 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Heart
                  className={`w-4.5 h-4.5 ${
                    isWishlisted ? 'fill-[#EF4444] text-[#EF4444]' : 'text-white'
                  }`}
                />
              </button>

              {productOfDay.videoUrl && (
                <button
                  type="button"
                  onClick={() => setShowVideo((v) => !v)}
                  className="absolute bottom-4 end-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#070E22]/90 hover:bg-[#070E22] border border-[#D4AF37]/30 text-[#FACC15] text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer"
                >
                  {showVideo ? (
                    <>
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{t.viewPhoto}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{t.watchVideo}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Editorial Content & Global Store Comparison */}
            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div>
                {/* Kicker & Countdown */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D4AF37]/20">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#EF4444]">
                    <Flame className="w-4 h-4 shrink-0" />
                    <span>{t.productOfDayTitle}</span>
                    <span className="text-slate-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-300 font-medium">
                      {(() => {
                        const cat = CATEGORIES.find((c) => c.id === productOfDay.category);
                        return cat ? (lang === 'ar' ? cat.labelAr : cat.labelEn) : '';
                      })()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-300 font-mono tabular-nums">
                    <span>{t.dealEndsIn}</span>
                    <span className="font-bold text-[#FACC15]">
                      {countdown.h}
                      {t.hours}:{countdown.m}
                      {t.mins}:{countdown.s}
                      {t.secs}
                    </span>
                  </div>
                </div>

                {/* Unboxed Metadata */}
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium">
                  <span className="text-[#10B981] font-bold tabular-nums">
                    {productOfDay.rating.toFixed(1)} ★
                  </span>
                  <span className="text-slate-300">
                    ({productOfDay.reviewCount.toLocaleString()} {t.reviews})
                  </span>
                  {productOfDay.isEditorsChoice && (
                    <>
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#10B981] font-semibold">{t.editorsChoice}</span>
                    </>
                  )}
                </div>

                {/* Title */}
                <button
                  type="button"
                  onClick={() => onOpenProductDetail(productOfDay)}
                  className="mt-2.5 text-start cursor-pointer group/title"
                >
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#E5C158] group-hover/title:text-[#FACC15] transition-colors leading-tight text-balance">
                    {lang === 'ar' ? productOfDay.nameAr : productOfDay.nameEn}
                  </h2>
                </button>

                {/* White Description */}
                <p className="mt-2.5 text-sm sm:text-[15px] text-white leading-relaxed">
                  {lang === 'ar' ? productOfDay.descriptionAr : productOfDay.descriptionEn}
                </p>

                {/* Live Multi-Store Price Comparison Preview */}
                <div className="mt-4 bg-[#070E22]/75 border border-[#D4AF37]/20 rounded-xl p-3.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#E5C158] mb-2.5">
                    <span>{t.comparePrices}</span>
                    <span className="text-[#10B981]">{t.bestPriceBadge}</span>
                  </div>
                  <div className="divide-y divide-slate-800/80">
                    {sortedOffers.slice(0, 4).map((offer, idx) => {
                      const isBest = idx === 0;
                      return (
                        <a
                          key={offer.storeName}
                          href={offer.affiliateUrl}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          className="py-2 flex items-center justify-between gap-3 text-xs hover:bg-[#0F1938]/70 px-1.5 rounded transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white">{offer.storeName}</span>
                            {isBest && (
                              <span className="text-[11px] font-bold text-[#10B981]">
                                {t.bestPriceBadge}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`font-bold tabular-nums ${
                                isBest ? 'text-[#FACC15]' : 'text-slate-300'
                              }`}
                            >
                              {formatPrice(offer.priceUsd, currency)}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#E5C158]" />
                          </div>
                        </a>
                      );
                    })}
                  </div>
                  <p className="mt-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-300/90 leading-snug">
                    {t.priceDisclaimer}
                  </p>
                </div>

                {/* Highlights */}
                <ul className="mt-4 space-y-1.5">
                  {(lang === 'ar' ? productOfDay.highlightsAr : productOfDay.highlightsEn)
                    .slice(0, 3)
                    .map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs sm:text-sm text-white leading-snug"
                      >
                        <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                </ul>

                {/* Conditional Global Expert Consensus Sub-card */}
                {(() => {
                  const summary =
                    lang === 'ar'
                      ? productOfDay.expertSummaryAr || productOfDay.expertSummaryEn
                      : productOfDay.expertSummaryEn || productOfDay.expertSummaryAr;
                  if (!productOfDay.expertSource?.trim() || !summary?.trim()) return null;
                  return (
                    <div className="mt-4 bg-[#070E22]/85 border border-[#D4AF37]/35 rounded-xl p-3.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                        <span className="text-xs font-bold text-[#E5C158] inline-flex items-center gap-1.5">
                          <span aria-hidden="true">🏅</span>
                          <span>{t.expertConsensusTitle}</span>
                        </span>
                        <span className="text-xs font-bold text-[#FACC15] bg-[#D4AF37]/15 border border-[#D4AF37]/35 px-2 py-0.5 rounded">
                          {productOfDay.expertSource}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {summary}
                      </p>
                      {productOfDay.expertUrl && (
                        <a
                          href={productOfDay.expertUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] hover:text-[#34D399] transition-colors"
                        >
                          <span>{t.expertSourceLink}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Price & Actions */}
              <div className="pt-4 border-t border-[#D4AF37]/20">
                <div className="flex items-baseline gap-3 mb-3.5">
                  <span className="font-display text-2xl sm:text-3xl font-bold text-[#FACC15] tabular-nums">
                    {formatPrice(bestOffer.priceUsd, currency)}
                  </span>
                  {productOfDay.originalPriceUsd && (
                    <span className="text-sm text-slate-400 line-through tabular-nums">
                      {formatPrice(productOfDay.originalPriceUsd, currency)}
                    </span>
                  )}
                  {discountPct > 0 && (
                    <span className="text-xs font-bold text-[#EF4444] tabular-nums">
                      -{discountPct}%
                    </span>
                  )}
                  <span className="text-xs font-semibold text-[#10B981]">
                    ({bestOffer.storeName})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={bestOffer.affiliateUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="flex-1 min-w-[180px] h-11 px-4 inline-flex items-center justify-center gap-2 bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-bold rounded-lg shadow-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
                  >
                    <span>
                      {t.buyBestNow} · {bestOffer.storeName}
                    </span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onOpenProductDetail(productOfDay)}
                    className="h-11 px-4 inline-flex items-center justify-center gap-1.5 border border-[#D4AF37]/35 bg-[#070E22]/70 hover:bg-[#070E22] text-[#FACC15] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>{t.fullReview}</span>
                  </button>

                  <ShareMenu product={productOfDay} lang={lang} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hot Trending This Week Curated Strip */}
      {weeklyTrends.length > 0 && (
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#E5C158] mb-3">
            <Zap className="w-4 h-4 text-[#EF4444]" />
            <span>{t.trendingTitle}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {weeklyTrends.slice(0, 4).map((item) => {
              const itemTitle = lang === 'ar' ? item.nameAr : item.nameEn;
              const itemBest = getSortedStoreOffers(item)[0];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenProductDetail(item)}
                  className="group flex items-center gap-3.5 p-3 bg-[#0F1938]/90 rounded-xl border border-[#D4AF37]/25 hover:border-[#D4AF37]/60 hover:-translate-y-0.5 transition-all text-start cursor-pointer"
                >
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#070E22] shrink-0">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={itemTitle}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <ProductIllustration
                        illustrationKey={item.illustrationKey}
                        category={item.category}
                        title={itemTitle}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                      <span className="text-[#10B981] font-bold tabular-nums">
                        {item.rating.toFixed(1)} ★
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#10B981]">{itemBest.storeName}</span>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-[#E5C158] truncate">
                      {itemTitle}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#FACC15] tabular-nums">
                      {formatPrice(itemBest.priceUsd, currency)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
