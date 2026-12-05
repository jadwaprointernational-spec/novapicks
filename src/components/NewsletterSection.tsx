import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, Sparkles } from 'lucide-react';
import type { Language } from '../types/store.ts';
import { COPY } from '../i18n/copy.ts';
import { subscribeLocalNewsletter } from '../utils/localStore.ts';

interface NewsletterSectionProps {
  lang: Language;
}

export function NewsletterSection({ lang }: NewsletterSectionProps) {
  const t = COPY[lang];
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg(
        lang === 'ar' ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = subscribeLocalNewsletter(trimmed, lang);
      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }
      setStatusMessage(
        result.alreadySubscribed ? t.newsletterAlreadySubscribed : t.newsletterSuccess
      );
      setEmail('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="vip-newsletter"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-12"
    >
      <div className="bg-gradient-to-br from-[#0F1938] via-[#132149] to-[#070E22] rounded-2xl border border-[#D4AF37]/35 shadow-[0_18px_45px_rgba(2,6,23,0.6)] p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Copy */}
          <div className="lg:col-span-7 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#10B981]">
              <Mail className="w-4 h-4" />
              <span>{t.newsletterTab}</span>
            </div>
            <h2 className="font-display text-lg sm:text-2xl font-bold text-[#FACC15] leading-snug text-balance">
              {t.newsletterTitle}
            </h2>
            <p className="text-sm text-white/90 leading-relaxed">{t.newsletterSubtitle}</p>
          </div>

          {/* Signup Form */}
          <div className="lg:col-span-5">
            {statusMessage ? (
              <div className="bg-[#070E22]/90 border border-[#10B981]/45 rounded-xl p-5 flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#10B981] shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p className="text-sm font-bold text-[#FACC15]">{statusMessage}</p>
                  <button
                    type="button"
                    onClick={() => setStatusMessage('')}
                    className="text-xs font-semibold text-[#10B981] hover:underline cursor-pointer"
                  >
                    {lang === 'ar' ? 'تسجيل بريد آخر' : 'Register another email'}
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="bg-[#070E22]/85 border border-[#D4AF37]/25 rounded-xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.newsletterEmailPlaceholder}
                    aria-label={t.newsletterEmailPlaceholder}
                    className="flex-1 h-11 px-3.5 text-sm bg-[#0F1938] text-white placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-11 px-5 inline-flex items-center justify-center gap-2 bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white text-sm font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{submitting ? '...' : t.newsletterSubscribeBtn}</span>
                  </button>
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-red-300 bg-red-950/60 border border-red-500/40 rounded-lg px-3 py-2">
                    {errorMsg}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
