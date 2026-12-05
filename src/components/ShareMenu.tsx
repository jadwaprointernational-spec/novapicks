import { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, Copy, MessageCircle, Share2 } from 'lucide-react';
import type { Language, Product } from '../types/store.ts';
import { COPY } from '../i18n/copy.ts';

interface ShareMenuProps {
  product: Product;
  lang: Language;
  compact?: boolean;
}

export function ShareMenu({ product, lang, compact = false }: ShareMenuProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const t = COPY[lang];

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?product=${encodeURIComponent(product.slug)}`
      : `/?product=${encodeURIComponent(product.slug)}`;

  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const mediaUrl =
    product.imageUrl && typeof window !== 'undefined'
      ? product.imageUrl.startsWith('http')
        ? product.imageUrl
        : `${window.location.origin}${product.imageUrl}`
      : '';

  const pinterestHref = `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(
    shareUrl
  )}&media=${encodeURIComponent(mediaUrl)}&description=${encodeURIComponent(title)}`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${title} — ${shareUrl}`)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`inline-flex items-center justify-center gap-1.5 border border-[#D4AF37]/30 bg-[#070E22]/70 hover:bg-[#070E22] hover:border-[#D4AF37]/60 text-[#E5C158] font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
          compact ? 'h-10 px-3 text-xs' : 'h-11 px-4 text-sm'
        }`}
      >
        {copied ? (
          <>
            <Check className="w-4 h-4 text-[#10B981]" />
            <span className="text-[#10B981]">{t.copied}</span>
          </>
        ) : (
          <>
            <Share2 className="w-4 h-4 text-[#E5C158]" />
            <span>{t.pinShare}</span>
          </>
        )}
      </button>

      {open && (
        <div
          className={`absolute bottom-full mb-2 z-30 w-52 bg-[#0F1938] border border-[#D4AF37]/35 rounded-xl shadow-[0_14px_32px_rgba(2,6,23,0.65)] p-1.5 ${
            lang === 'ar' ? 'left-0' : 'right-0'
          }`}
        >
          <a
            href={pinterestHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-white hover:bg-[#070E22] rounded-lg transition-colors"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#EF4444]" />
            <span>{t.sharePinterest}</span>
          </a>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-white hover:bg-[#070E22] rounded-lg transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#10B981]" />
            <span>{t.shareWhatsapp}</span>
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-white hover:bg-[#070E22] rounded-lg transition-colors cursor-pointer text-start"
          >
            <Copy className="w-3.5 h-3.5 text-[#E5C158]" />
            <span>{copied ? t.copied : t.copyLink}</span>
          </button>
        </div>
      )}
    </div>
  );
}
