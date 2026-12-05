import { useState, type FormEvent } from 'react';
import { ArrowUpRight, CheckCircle2, Sparkles, Tag, Target } from 'lucide-react';
import type { Currency, Language, PublicFulfilledRequest } from '../types/store.ts';
import { COPY } from '../i18n/copy.ts';
import { formatPrice } from '../utils/seo.ts';
import { submitLocalCustomerRequest } from '../utils/localStore.ts';

interface DealConciergeSectionProps {
  lang: Language;
  currency: Currency;
  fulfilledRequests: PublicFulfilledRequest[];
}

export function DealConciergeSection({
  lang,
  currency,
  fulfilledRequests,
}: DealConciergeSectionProps) {
  const t = COPY[lang];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [budgetUsd, setBudgetUsd] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const numericBudget = Number(budgetUsd);
    if (!name.trim() || !email.trim() || !productQuery.trim() || !Number.isFinite(numericBudget) || numericBudget <= 0) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى تعبئة الاسم والبريد الإلكتروني واسم المنتج والميزانية بشكل صحيح.'
          : 'Please complete your name, valid email, product name/specs, and target budget.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = submitLocalCustomerRequest({
        name: name.trim(),
        email: email.trim(),
        productQuery: productQuery.trim(),
        budgetUsd: numericBudget,
      });
      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }
      setSubmitted(true);
      setName('');
      setEmail('');
      setProductQuery('');
      setBudgetUsd('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="deal-concierge"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-12 space-y-6"
    >
      {/* Royal Dark-Luxury Deal Concierge & Free Visitor Registration */}
      <div className="bg-gradient-to-br from-[#0F1938] via-[#0D1633] to-[#070E22] rounded-2xl border border-[#D4AF37]/35 shadow-[0_18px_45px_rgba(2,6,23,0.65)] p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Pitch */}
          <div className="lg:col-span-6 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#10B981]">
              <Target className="w-4 h-4" />
              <span>{t.heroKicker}</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl lg:text-[26px] font-bold text-[#FACC15] leading-snug text-balance">
              {t.conciergeTitle}
            </h2>
            <p className="text-sm sm:text-[15px] text-white/95 leading-relaxed">
              {t.conciergeSubtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#E5C158]">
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

          {/* Registration & Request Form */}
          <div className="lg:col-span-6">
            {submitted ? (
              <div className="bg-[#070E22]/90 border border-[#10B981]/45 rounded-xl p-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#10B981] mx-auto" />
                <h3 className="font-display text-lg font-bold text-[#FACC15]">
                  {t.conciergeSuccessTitle}
                </h3>
                <p className="text-sm text-white/90 leading-relaxed">
                  {t.conciergeSuccessBody}
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 h-9 px-4 bg-[#E5C158] hover:bg-[#FACC15] text-[#070E22] text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'طلب منتج آخر' : 'Request Another Product'}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="bg-[#070E22]/85 border border-[#D4AF37]/25 rounded-xl p-5 space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                      {t.conciergeNameLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={lang === 'ar' ? 'الاسم الكريم' : 'Alex Morgan'}
                      className="w-full h-10 px-3 text-sm bg-[#0F1938] text-white placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                      {t.conciergeEmailLabel} *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-10 px-3 text-sm bg-[#0F1938] text-white placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                      {t.conciergeProductLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      value={productQuery}
                      onChange={(e) => setProductQuery(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'مثال: مكنسة روبوت ذكية أو طاحونة قهوة احترافية'
                          : 'e.g. Roborock S8 Ultra or Compact Espresso Grinder'
                      }
                      className="w-full h-10 px-3 text-sm bg-[#0F1938] text-white placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                      {t.conciergeBudgetLabel} *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="1"
                      value={budgetUsd}
                      onChange={(e) => setBudgetUsd(e.target.value)}
                      placeholder="150"
                      className="w-full h-10 px-3 text-sm bg-[#0F1938] text-[#FACC15] placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-red-300 bg-red-950/60 border border-red-500/40 rounded-lg px-3 py-2">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white text-sm font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{submitting ? '...' : t.conciergeSubmitBtn}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Showcase of Deals Sourced by Visitor Request (Non-PII Public Data) */}
      {fulfilledRequests.length > 0 && (
        <div className="bg-[#0F1938]/90 rounded-2xl border border-[#10B981]/35 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/20 pb-3">
            <div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#FACC15] flex items-center gap-2">
                <Tag className="w-5 h-5 text-[#10B981]" />
                <span>{t.fulfilledDealsTitle}</span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">{t.fulfilledDealsSubtitle}</p>
            </div>
            <span className="text-xs font-bold text-[#10B981]">{t.bestPriceBadge}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {fulfilledRequests.map((item) => (
              <div
                key={item.id}
                className="bg-[#070E22]/85 border border-[#D4AF37]/25 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                    <span>
                      {t.requestedBy}: <strong className="text-white">{item.requesterFirstName}</strong>
                    </span>
                    <span className="text-[#10B981] font-bold">{item.foundStoreName}</span>
                  </div>
                  <h4 className="font-display text-sm sm:text-base font-bold text-[#E5C158] line-clamp-2">
                    {item.productQuery}
                  </h4>
                  <div className="flex items-baseline gap-3 pt-1">
                    <span className="font-display text-xl font-bold text-[#10B981] tabular-nums">
                      {formatPrice(item.foundPriceUsd, currency)}
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {t.targetBudget}: {formatPrice(item.budgetUsd, currency)}
                    </span>
                  </div>
                </div>

                <a
                  href={item.foundAffiliateUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="h-9 px-3.5 inline-flex items-center justify-center gap-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg transition-colors"
                >
                  <span>
                    {t.buyBestNow} · {item.foundStoreName}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
