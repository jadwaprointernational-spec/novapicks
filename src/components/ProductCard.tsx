import { useState } from 'react';
import { ArrowUpRight, Heart, Image as ImageIcon, Play, SlidersHorizontal } from 'lucide-react';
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

interface ProductCardProps {
  product: Product;
  lang: Language;
  currency: Currency;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onOpenDetail: (product: Product) => void;
  highlighted?: boolean;
}

export function ProductCard({
  product,
  lang,
  currency,
  isWishlisted,
  onToggleWishlist,
  onOpenDetail,
  highlighted = false,
}: ProductCardProps) {
  const t = COPY[lang];
  const [showVideo, setShowVideo] = useState(false);
  const [imgError, setImgError] = useState(false);

  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const description = lang === 'ar' ? product.descriptionAr : product.descriptionEn;
  const catMeta = CATEGORIES.find((c) => c.id === product.category);
  const catLabel = catMeta ? (lang === 'ar' ? catMeta.shortAr : catMeta.shortEn) : '';

  const sortedOffers = getSortedStoreOffers(product);
  const bestOffer = sortedOffers[0];
  const expertSummary =
    lang === 'ar'
      ? product.expertSummaryAr || product.expertSummaryEn
      : product.expertSummaryEn || product.expertSummaryAr;
  const hasExpertConsensus = Boolean(product.expertSource?.trim() && expertSummary?.trim());

  const discountPct =
    product.originalPriceUsd && product.originalPriceUsd > bestOffer.priceUsd
      ? Math.round(
          ((product.originalPriceUsd - bestOffer.priceUsd) / product.originalPriceUsd) * 100
        )
      : 0;

  return (
    <article
      id={`product-${product.slug}`}
      className={`group bg-[#0F1938]/90 backdrop-blur-md rounded-2xl border transition-all duration-200 flex flex-col overflow-hidden ${
        highlighted
          ? 'border-[#FACC15] shadow-[0_14px_34px_rgba(250,204,21,0.18)]'
          : 'border-[#D4AF37]/25 shadow-[0_8px_28px_rgba(2,6,23,0.45)] hover:border-[#D4AF37]/60 hover:-translate-y-0.5'
      }`}
    >
      {/* Product Media Frame (4:3 uniform aspect ratio) */}
      <div className="relative aspect-[4/3] bg-[#070E22] overflow-hidden">
        {showVideo && product.videoUrl ? (
          <video
            src={product.videoUrl}
            poster={product.imageUrl || undefined}
            controls
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-full object-cover"
          />
        ) : product.imageUrl && !imgError ? (
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="w-full h-full block cursor-pointer"
            aria-label={title}
          >
            <img
              src={product.imageUrl}
              alt={title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="w-full h-full block cursor-pointer"
            aria-label={title}
          >
            <ProductIllustration
              illustrationKey={product.illustrationKey}
              category={product.category}
              title={title}
            />
          </button>
        )}

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-pressed={isWishlisted}
          aria-label={t.wishlistFilter}
          className="absolute top-3 end-3 w-9 h-9 rounded-full bg-[#070E22]/85 hover:bg-[#070E22] border border-[#D4AF37]/35 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${
              isWishlisted ? 'fill-[#EF4444] text-[#EF4444]' : 'text-white'
            }`}
          />
        </button>

        {product.videoUrl && (
          <button
            type="button"
            onClick={() => setShowVideo((prev) => !prev)}
            className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#070E22]/90 hover:bg-[#070E22] border border-[#D4AF37]/30 text-[#FACC15] text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer"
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

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          {/* Clean Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-300">
            <span className="text-[#10B981] font-bold tabular-nums">
              {product.rating.toFixed(1)} ★
            </span>
            <span aria-hidden="true">·</span>
            <span>{catLabel}</span>
            {product.isEditorsChoice && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#10B981] font-semibold">{t.editorsChoice}</span>
              </>
            )}
            {product.isWeeklyTrend && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#EF4444] font-semibold">{t.trendingTag}</span>
              </>
            )}
          </div>

          {/* Clickable Product Title */}
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="mt-2 text-start cursor-pointer group/title w-full"
          >
            <h3 className="font-display text-base sm:text-[17px] font-bold text-[#E5C158] group-hover/title:text-[#FACC15] transition-colors leading-snug line-clamp-2">
              {title}
            </h3>
          </button>

          {/* Problem-Solving Marketing Copy */}
          <p className="mt-2 text-sm text-white/95 leading-relaxed line-clamp-2">
            {description}
          </p>

          {/* Live Global Store Price Comparison Table */}
          <div className="mt-3.5 bg-[#070E22]/70 border border-[#D4AF37]/20 rounded-xl p-2.5">
            <div className="divide-y divide-slate-800/80">
              {sortedOffers.slice(0, 3).map((offer, idx) => {
                const isBest = idx === 0;
                return (
                  <a
                    key={offer.storeName}
                    href={offer.affiliateUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="py-1.5 px-1.5 flex items-center justify-between gap-2 text-xs hover:bg-[#0F1938] rounded transition-colors"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-white truncate">
                        {offer.storeName}
                      </span>
                      {isBest && (
                        <span className="text-[10px] font-bold text-[#10B981] whitespace-nowrap">
                          {t.bestPriceBadge}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`font-bold tabular-nums ${
                          isBest ? 'text-[#FACC15]' : 'text-slate-300'
                        }`}
                      >
                        {formatPrice(offer.priceUsd, currency)}
                      </span>
                      <ArrowUpRight className="w-3 h-3 text-[#E5C158]" />
                    </div>
                  </a>
                );
              })}
            </div>

            {sortedOffers.length > 3 && (
              <button
                type="button"
                onClick={() => onOpenDetail(product)}
                className="w-full mt-1.5 pt-1.5 border-t border-slate-800/80 text-[11px] font-semibold text-[#E5C158] hover:text-[#FACC15] flex items-center justify-center gap-1 cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>
                  {t.fullReview} ({sortedOffers.length})
                </span>
              </button>
            )}

            <p className="mt-2 pt-1.5 border-t border-slate-800/70 text-[10px] text-slate-300/90 leading-snug">
              {t.priceDisclaimer}
            </p>
          </div>

          {/* Conditional Global Expert Consensus Sub-card */}
          {hasExpertConsensus && (
            <div className="mt-3 bg-[#070E22]/85 border border-[#D4AF37]/35 rounded-xl p-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-[#E5C158] inline-flex items-center gap-1">
                  <span aria-hidden="true">🏅</span>
                  <span>{t.expertConsensusShort}</span>
                </span>
                <span className="text-[11px] font-bold text-[#FACC15] bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-2 py-0.5 rounded">
                  {product.expertSource}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-200 leading-relaxed line-clamp-2">
                {expertSummary}
              </p>
              {product.expertUrl && (
                <a
                  href={product.expertUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#10B981] hover:text-[#34D399] transition-colors"
                >
                  <span>{t.expertSourceLink}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Best Price + Action Buttons */}
        <div className="pt-3.5 border-t border-[#D4AF37]/20">
          <div className="flex items-baseline gap-2.5 mb-3">
            <span className="font-display text-xl font-bold text-[#FACC15] tabular-nums">
              {formatPrice(bestOffer.priceUsd, currency)}
            </span>
            {product.originalPriceUsd && (
              <span className="text-xs text-slate-400 line-through tabular-nums">
                {formatPrice(product.originalPriceUsd, currency)}
              </span>
            )}
            {discountPct > 0 && (
              <span className="text-xs font-bold text-[#EF4444] tabular-nums">
                -{discountPct}%
              </span>
            )}
            <span className="text-[11px] font-semibold text-[#10B981] ms-auto">
              {bestOffer.storeName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={bestOffer.affiliateUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="flex-1 h-10 px-3 inline-flex items-center justify-center gap-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
            >
              <span className="truncate">{t.buyBestNow}</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </a>
            <ShareMenu product={product} lang={lang} compact />
          </div>

          {(product.cheaperAlternativeUrl || product.premiumVersionUrl) && (
            <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {product.cheaperAlternativeUrl && (
                <a
                  href={product.cheaperAlternativeUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="h-8 px-2.5 inline-flex items-center justify-center gap-1 bg-[#070E22] hover:bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981] text-[11px] font-semibold rounded-lg transition-colors truncate"
                >
                  <span className="truncate">{t.cheaperAltBtn}</span>
                  <ArrowUpRight className="w-3 h-3 shrink-0" />
                </a>
              )}
              {product.premiumVersionUrl && (
                <a
                  href={product.premiumVersionUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="h-8 px-2.5 inline-flex items-center justify-center gap-1 bg-[#070E22] hover:bg-[#E5C158]/15 border border-[#D4AF37]/40 text-[#E5C158] text-[11px] font-semibold rounded-lg transition-colors truncate"
                >
                  <span className="truncate">{t.premiumAltBtn}</span>
                  <ArrowUpRight className="w-3 h-3 shrink-0" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
