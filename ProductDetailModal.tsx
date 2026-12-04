import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Heart,
  Image as ImageIcon,
  Minus,
  Play,
  Settings,
  ShieldCheck,
  X,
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

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  lang,
  currency,
  isWishlisted,
  onToggleWishlist,
}: ProductDetailModalProps) {
  const [showVideo, setShowVideo] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!product) return null;

  const t = COPY[lang];
  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const description = lang === 'ar' ? product.descriptionAr : product.descriptionEn;
  const whyPicked = lang === 'ar' ? product.whyPickedAr : product.whyPickedEn;
  const pros = lang === 'ar' ? product.prosAr : product.prosEn;
  const cons = lang === 'ar' ? product.consAr : product.consEn;
  const rawSetupGuide = lang === 'ar' ? product.setupGuideAr : product.setupGuideEn;
  const setupSteps = (rawSetupGuide || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const catMeta = CATEGORIES.find((c) => c.id === product.category);
  const catLabel = catMeta ? (lang === 'ar' ? catMeta.labelAr : catMeta.labelEn) : '';
  const expertSummary =
    lang === 'ar'
      ? product.expertSummaryAr || product.expertSummaryEn
      : product.expertSummaryEn || product.expertSummaryAr;
  const hasExpertConsensus = Boolean(product.expertSource?.trim() && expertSummary?.trim());

  const sortedOffers = getSortedStoreOffers(product);
  const bestOffer = sortedOffers[0];
  const highestOffer = sortedOffers[sortedOffers.length - 1];
  const spreadSavings =
    highestOffer && bestOffer && highestOffer.priceUsd > bestOffer.priceUsd
      ? highestOffer.priceUsd - bestOffer.priceUsd
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/80 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#0F1938] text-white rounded-2xl border border-[#D4AF37]/35 shadow-[0_24px_70px_rgba(2,6,23,0.85)] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#070E22] border-b border-[#D4AF37]/25 flex items-center justify-between gap-4 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="text-[#E5C158] font-semibold">{catLabel}</span>
            <span className="text-slate-500">·</span>
            <span className="text-[#10B981] font-bold tabular-nums">
              {product.rating.toFixed(1)} ★
            </span>
            <span className="text-slate-400">
              ({product.reviewCount.toLocaleString()} {t.reviews})
            </span>
            {product.isEditorsChoice && (
              <>
                <span className="text-slate-500">·</span>
                <span className="text-[#10B981] font-semibold">{t.editorsChoice}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-pressed={isWishlisted}
              className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                isWishlisted
                  ? 'bg-[#EF4444] border-[#EF4444] text-white'
                  : 'bg-[#0F1938] border-[#D4AF37]/30 text-white hover:border-[#D4AF37]/60'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-white' : 'text-[#EF4444]'}`} />
              <span>{t.wishlistFilter}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="p-2 text-slate-300 hover:text-[#FACC15] rounded-lg hover:bg-[#0F1938] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-7">
          {/* Top Split: Media Gallery + Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-3">
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#070E22] border border-[#D4AF37]/20">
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
                  <img
                    src={product.imageUrl}
                    alt={title}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ProductIllustration
                    illustrationKey={product.illustrationKey}
                    category={product.category}
                    title={title}
                  />
                )}
              </div>

              {product.videoUrl && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowVideo(false)}
                    className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      !showVideo
                        ? 'bg-[#E5C158] text-[#070E22] border-[#E5C158]'
                        : 'bg-[#070E22] text-slate-200 border-[#D4AF37]/30'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{t.viewPhoto}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowVideo(true)}
                    className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      showVideo
                        ? 'bg-[#EF4444] text-white border-[#EF4444]'
                        : 'bg-[#070E22] text-slate-200 border-[#D4AF37]/30'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{t.watchVideo}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FACC15] leading-tight text-balance">
                  {title}
                </h2>
                <p className="mt-3 text-sm sm:text-[15px] text-white leading-relaxed">
                  {description}
                </p>
              </div>

              {/* Why We Picked It */}
              <div className="bg-[#070E22]/80 border border-[#D4AF37]/25 rounded-xl p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-[#10B981] mb-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t.whyWePicked}</span>
                </div>
                <p className="text-sm text-white/95 leading-relaxed">{whyPicked}</p>
              </div>

              {/* Conditional Global Expert Consensus Sub-card */}
              {hasExpertConsensus && (
                <div className="bg-[#070E22]/90 border border-[#D4AF37]/40 rounded-xl p-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#E5C158]">
                      <span aria-hidden="true">🏅</span>
                      <span>{t.expertConsensusTitle}</span>
                    </div>
                    <span className="text-xs font-bold text-[#FACC15] bg-[#D4AF37]/15 border border-[#D4AF37]/35 px-2.5 py-0.5 rounded">
                      {product.expertSource}
                    </span>
                  </div>
                  <p className="text-sm text-slate-100 leading-relaxed">{expertSummary}</p>
                  {product.expertUrl && (
                    <a
                      href={product.expertUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] hover:text-[#34D399] transition-colors"
                    >
                      <span>{t.expertSourceLink}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              {/* Best Price Summary + Share */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#D4AF37]/20">
                <div>
                  <p className="text-xs text-[#10B981] font-semibold">
                    {t.bestPriceBadge} · {bestOffer.storeName}
                  </p>
                  <div className="flex items-baseline gap-2.5 mt-0.5">
                    <span className="font-display text-3xl font-bold text-[#FACC15] tabular-nums">
                      {formatPrice(bestOffer.priceUsd, currency)}
                    </span>
                    {spreadSavings > 0 && (
                      <span className="text-xs font-semibold text-[#10B981] tabular-nums">
                        {t.savePercent} {formatPrice(spreadSavings, currency)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <a
                    href={bestOffer.affiliateUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="h-11 px-5 inline-flex items-center justify-center gap-2 bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-bold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>{t.buyBestNow}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                  <ShareMenu product={product} lang={lang} />
                </div>
              </div>
            </div>
          </div>

          {/* Global Store Price Comparison Table */}
          <div className="bg-[#070E22]/75 border border-[#D4AF37]/30 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D4AF37]/20 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#E5C158]">
                  {t.globalStoreComparison}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">{t.lowestVerified}</p>
              </div>
              <span className="text-xs font-bold text-[#10B981]">{t.bestPriceBadge}</span>
            </div>

            <div className="divide-y divide-slate-800/80">
              {sortedOffers.map((offer, idx) => {
                const isBest = idx === 0;
                return (
                  <div
                    key={offer.storeName}
                    className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 ${
                      isBest ? 'bg-[#10B981]/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-[160px]">
                      <span className="font-display text-sm sm:text-base font-bold text-white">
                        {offer.storeName}
                      </span>
                      {isBest && (
                        <span className="text-xs font-bold text-[#10B981]">
                          {t.bestPriceBadge}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 ms-auto">
                      <span
                        className={`font-display text-lg font-bold tabular-nums ${
                          isBest ? 'text-[#FACC15]' : 'text-slate-200'
                        }`}
                      >
                        {formatPrice(offer.priceUsd, currency)}
                      </span>
                      <a
                        href={offer.affiliateUrl}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        className={`h-9 px-4 inline-flex items-center gap-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                          isBest
                            ? 'bg-[#EF4444] hover:bg-[#DC2626] text-white'
                            : 'bg-[#E5C158] hover:bg-[#FACC15] text-[#070E22]'
                        }`}
                      >
                        <span>{t.buyAtStore}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-5 py-2.5 bg-[#050A18]/75 border-t border-[#D4AF37]/20">
              <p className="text-[11px] text-slate-300 leading-snug">{t.priceDisclaimer}</p>
            </div>
          </div>

          {/* Price-Tier Alternatives (Budget & Pro) */}
          {(product.cheaperAlternativeUrl || product.premiumVersionUrl) && (
            <div className="bg-[#070E22]/75 border border-[#D4AF37]/25 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-[#E5C158]">
                {t.priceAlternativesLabel}
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {product.cheaperAlternativeUrl && (
                  <a
                    href={product.cheaperAlternativeUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="h-9 px-4 inline-flex items-center gap-1.5 bg-[#0F1938] hover:bg-[#10B981]/15 border border-[#10B981]/50 text-[#10B981] text-xs font-bold rounded-lg transition-colors"
                  >
                    <span>{t.cheaperAltBtn}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
                {product.premiumVersionUrl && (
                  <a
                    href={product.premiumVersionUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="h-9 px-4 inline-flex items-center gap-1.5 bg-[#0F1938] hover:bg-[#E5C158]/15 border border-[#D4AF37]/50 text-[#FACC15] text-xs font-bold rounded-lg transition-colors"
                  >
                    <span>{t.premiumAltBtn}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Full Transparency 3-Section Breakdown: Pros, Hidden Cons & Omissions, Setup & Operation Guide */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 1. Pros & Highlights */}
            <div className="bg-[#070E22]/75 border border-[#10B981]/35 rounded-2xl p-5">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#10B981] mb-3 flex items-center gap-2">
                <span aria-hidden="true">🟢</span>
                <span>{t.prosLabel}</span>
              </h3>
              <ul className="space-y-2.5">
                {(pros.length > 0 ? pros : product.highlightsEn).map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-white leading-snug">
                    <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 2. Honest Cons & Manufacturer Omissions */}
            <div className="bg-[#070E22]/75 border border-[#EF4444]/35 rounded-2xl p-5">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#EF4444] mb-3 flex items-center gap-2">
                <span aria-hidden="true">🔴</span>
                <span>{t.consLabel}</span>
              </h3>
              <ul className="space-y-2.5">
                {(cons.length > 0
                  ? cons
                  : [
                      lang === 'ar'
                        ? 'قد تختلف مدة التوصيل ونوع القابس الكهربائي حسب المتجر المختار'
                        : 'Delivery timeline and regional power plug type may vary by selected retailer',
                    ]
                ).map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-200 leading-snug">
                    <Minus className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 3. How It Works & Setup Guide */}
            <div className="bg-[#070E22]/75 border border-[#D4AF37]/35 rounded-2xl p-5">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#FACC15] mb-3 flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#E5C158] shrink-0" />
                <span>{t.setupGuideLabel}</span>
              </h3>
              <div className="space-y-2.5 text-sm text-white/95 leading-relaxed">
                {(setupSteps.length > 0
                  ? setupSteps
                  : [
                      lang === 'ar'
                        ? '1. افحص جميع الملحقات وأزل أي أغطية حماية بلاستيكية قبل التشغيل الأول.\n2. استخدم مصدر طاقة مطابق للجهد الموضح واتبع خطوات الاقتران في الدليل المرفق.'
                        : '1. Inspect included accessories and remove any protective transport films before first use.\n2. Connect to a matching power adapter and complete initial calibration per manual.',
                    ]
                ).map((step, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {step}
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Prominent Primary Purchase CTA */}
          <div className="bg-[#070E22]/90 border border-[#D4AF37]/30 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#10B981] font-semibold">
                {t.bestPriceBadge} · {bestOffer.storeName}
              </p>
              <div className="flex items-baseline gap-2.5 mt-0.5">
                <span className="font-display text-2xl sm:text-3xl font-bold text-[#FACC15] tabular-nums">
                  {formatPrice(bestOffer.priceUsd, currency)}
                </span>
                {spreadSavings > 0 && (
                  <span className="text-xs font-semibold text-[#10B981] tabular-nums">
                    {t.savePercent} {formatPrice(spreadSavings, currency)}
                  </span>
                )}
              </div>
            </div>
            <a
              href={bestOffer.affiliateUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="h-11 px-6 inline-flex items-center justify-center gap-2 bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-bold rounded-lg transition-colors whitespace-nowrap"
            >
              <span>
                {t.buyBestNow} — {bestOffer.storeName}
              </span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
