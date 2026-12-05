import type { CategoryId } from '../types/store.ts';

interface Props {
  illustrationKey?: 'doorbell' | 'scale' | 'planter' | 'charger';
  category: CategoryId;
  title: string;
}

export function ProductIllustration({ illustrationKey, category, title }: Props) {
  const mode =
    illustrationKey ||
    (category === 'kitchen'
      ? 'scale'
      : category === 'gardening'
        ? 'planter'
        : category === 'smartphone'
          ? 'charger'
          : 'doorbell');

  return (
    <div
      className="w-full h-full bg-gradient-to-br from-[#070E22] via-[#0F1938] to-[#16234B] flex flex-col items-center justify-center p-6 select-none"
      role="img"
      aria-label={title}
    >
      {mode === 'scale' && (
        <svg viewBox="0 0 240 160" className="w-48 h-32 drop-shadow-md" fill="none">
          <rect x="34" y="34" width="172" height="96" rx="14" fill="#070E22" stroke="#D4AF37" strokeOpacity="0.4" />
          <rect x="44" y="42" width="152" height="62" rx="8" fill="#0F1938" />
          <rect x="64" y="110" width="112" height="12" rx="4" fill="#1E293B" />
          <text
            x="120"
            y="119"
            textAnchor="middle"
            fill="#FACC15"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
          >
            018.4 g · 00:26
          </text>
          <circle cx="120" cy="73" r="22" stroke="#D4AF37" strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="120" cy="73" r="6" fill="#EF4444" />
        </svg>
      )}

      {mode === 'planter' && (
        <svg viewBox="0 0 240 160" className="w-48 h-32 drop-shadow-md" fill="none">
          <rect x="52" y="102" width="136" height="28" rx="8" fill="#070E22" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1.5" />
          <path d="M84 102V64M120 102V52M156 102V68" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
          <circle cx="84" cy="56" r="10" fill="#10B981" fillOpacity="0.85" />
          <circle cx="120" cy="44" r="13" fill="#10B981" />
          <circle cx="156" cy="60" r="9" fill="#34D399" />
          <rect x="76" y="112" width="88" height="8" rx="4" fill="#16234B" />
          <circle cx="94" cy="116" r="2.5" fill="#10B981" />
          <circle cx="120" cy="116" r="2.5" fill="#FACC15" />
          <circle cx="146" cy="116" r="2.5" fill="#EF4444" />
        </svg>
      )}

      {mode === 'charger' && (
        <svg viewBox="0 0 240 160" className="w-48 h-32 drop-shadow-md" fill="none">
          <rect x="65" y="114" width="110" height="14" rx="7" fill="#1E293B" stroke="#D4AF37" strokeOpacity="0.4" />
          <path d="M120 114L138 48" stroke="#94A3B8" strokeWidth="10" strokeLinecap="round" />
          <rect x="92" y="28" width="52" height="72" rx="10" fill="#070E22" stroke="#D4AF37" strokeOpacity="0.5" />
          <circle cx="118" cy="64" r="14" stroke="#FACC15" strokeWidth="2.5" />
          <circle cx="118" cy="64" r="4" fill="#EF4444" />
        </svg>
      )}

      {mode === 'doorbell' && (
        <svg viewBox="0 0 240 160" className="w-48 h-32 drop-shadow-md" fill="none">
          <rect x="82" y="22" width="76" height="116" rx="16" fill="#070E22" stroke="#D4AF37" strokeOpacity="0.5" />
          <circle cx="120" cy="58" r="18" fill="#0F1938" stroke="#D4AF37" strokeOpacity="0.4" strokeWidth="2" />
          <circle cx="120" cy="58" r="7" fill="#10B981" />
          <circle cx="120" cy="108" r="11" stroke="#FACC15" strokeWidth="2.5" />
        </svg>
      )}
    </div>
  );
}
