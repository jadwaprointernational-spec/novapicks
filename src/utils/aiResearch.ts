import { GLOBAL_STORES, type CategoryId, type StoreName } from '../types/store.ts';

export interface ParsedAiProductDraft {
  nameEn?: string;
  nameAr?: string;
  category?: CategoryId;
  originalPriceUsd?: string;
  rating?: string;
  reviewCount?: string;
  descriptionEn?: string;
  descriptionAr?: string;
  whyPickedEn?: string;
  whyPickedAr?: string;
  prosEnText?: string;
  prosArText?: string;
  consEnText?: string;
  consArText?: string;
  setupGuideEn?: string;
  setupGuideAr?: string;
  expertSource?: string;
  expertSummaryEn?: string;
  expertSummaryAr?: string;
  expertUrl?: string;
  storePrices: Partial<Record<StoreName, { priceUsd: string; affiliateUrl?: string }>>;
}

export function buildAiResearchPrompt(productQuery: string): string {
  const target = productQuery.trim() || '[PUT PRODUCT NAME OR MODEL HERE]';
  return [
    `Research the following product thoroughly on the live web for our bilingual global price-comparison store (NovaPicks):`,
    `Product: "${target}"`,
    ``,
    `Instructions:`,
    `1. Check current approximate retail prices in USD across these 5 global retail stores ONLY: Amazon, eBay, AliExpress, Temu, Walmart (set null if unavailable on a store).`,
    `2. Summarize key benefits (pros), honest hidden drawbacks / omissions manufacturers don't emphasize (e.g. missing wall adapter, pricey replacement filters, subscription needs, compatibility limits), and a clear 3-step operating/setup guide.`,
    `3. Check if any trusted independent testing lab (such as NYT Wirecutter, RTINGS Lab, Consumer Reports, America's Test Kitchen, Tom's Guide, or OutdoorGearLab) reviewed it; if so, summarize their verdict concisely (or leave empty strings if none).`,
    `4. Provide natural, fluent English AND Arabic copy.`,
    `5. Return ONLY a single valid JSON object (no extra commentary) using this exact structure:`,
    ``,
    '```json',
    JSON.stringify(
      {
        nameEn: 'Official concise English product name',
        nameAr: 'اسم المنتج الاحترافي بالعربية',
        category: 'smart-home | kitchen | travel | smartphone | gardening | pets',
        originalPriceUsd: 149.99,
        rating: 4.8,
        reviewCount: 450,
        descriptionEn: '1-2 clear sentences highlighting the daily problem this solves.',
        descriptionAr: 'جملة أو جملتان بالعربية تشرح المشكلة اليومية التي يحلها المنتج.',
        whyPickedEn: 'Why it beats typical competitors in quality and value.',
        whyPickedAr: 'لماذا يتفوق هذا المنتج على المنافسين من حيث الجودة والقيمة.',
        prosEn: ['Highlight 1', 'Highlight 2', 'Highlight 3'],
        prosAr: ['ميزة 1', 'ميزة 2', 'ميزة 3'],
        consEn: ['Honest flaw or omitted detail 1', 'Honest flaw or omitted detail 2'],
        consAr: ['عيب محتمل أو تفصيل غير موضح من المصدر 1', 'تنبيه 2'],
        setupGuideEn: '1. First step...\n2. Second step...\n3. Key maintenance tip...',
        setupGuideAr: '1. الخطوة الأولى...\n2. الخطوة الثانية...\n3. نصيحة مهمة للتشغيل...',
        expertSource: 'Optional lab name e.g. NYT Wirecutter (or empty string)',
        expertSummaryEn: 'Optional lab strengths & flaws summary in English (or empty string)',
        expertSummaryAr: 'ملخص تقييم المختبر بالعربية (اختياري)',
        expertUrl: '',
        prices: {
          Amazon: 119.0,
          eBay: 115.0,
          AliExpress: 98.0,
          Temu: 104.0,
          Walmart: 122.0,
        },
      },
      null,
      2
    ),
    '```',
  ].join('\n');
}

function normalizeCategory(raw: unknown): CategoryId | undefined {
  if (typeof raw !== 'string') return undefined;
  const val = raw.trim().toLowerCase();
  if (val === 'smart-home' || val.includes('home') || val.includes('منزل')) return 'smart-home';
  if (
    val === 'kitchen' ||
    val.includes('kitchen') ||
    val.includes('cook') ||
    val.includes('coffee') ||
    val.includes('مطبخ')
  ) {
    return 'kitchen';
  }
  if (
    val === 'gardening' ||
    val.includes('garden') ||
    val.includes('plant') ||
    val.includes('حدائق') ||
    val.includes('زراع')
  ) {
    return 'gardening';
  }
  if (
    val === 'travel' ||
    val.includes('travel') ||
    val.includes('camp') ||
    val.includes('outdoor') ||
    val.includes('سفر') ||
    val.includes('تخييم')
  ) {
    return 'travel';
  }
  if (
    val === 'smartphone' ||
    val.includes('phone') ||
    val.includes('mobile') ||
    val.includes('charger') ||
    val.includes('هاتف')
  ) {
    return 'smartphone';
  }
  if (
    val === 'pets' ||
    val.includes('pet') ||
    val.includes('dog') ||
    val.includes('cat') ||
    val.includes('حيوان') ||
    val.includes('أليف') ||
    val.includes('قطط') ||
    val.includes('كلاب')
  ) {
    return 'pets';
  }
  return undefined;
}

function parsePositiveNum(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw === 'string') {
    const match = raw.replace(/,/g, '').match(/([0-9]+(?:\.[0-9]+)?)/);
    if (!match) return undefined;
    const num = Number(match[1]);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return undefined;
}

function toLineText(raw: unknown): string | undefined {
  if (Array.isArray(raw)) {
    const lines = raw
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
    return lines.length > 0 ? lines.join('\n') : undefined;
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw.trim();
  }
  return undefined;
}

function toOptionalHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function extractJsonObjectString(rawText: string): string | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Prefer fenced JSON block if present
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }
  return candidate.slice(firstBrace, lastBrace + 1);
}

function matchStoreKey(rawKey: string): StoreName | undefined {
  const lower = rawKey.trim().toLowerCase();
  return GLOBAL_STORES.find((s) => s.toLowerCase() === lower);
}

export function parseAiResearchResponse(
  rawText: string
): { ok: true; data: ParsedAiProductDraft; filledCount: number; storeCount: number } | { ok: false; error: 'empty' | 'invalid_json' } {
  if (!rawText.trim()) {
    return { ok: false, error: 'empty' };
  }

  const jsonCandidate = extractJsonObjectString(rawText);
  if (!jsonCandidate) {
    return { ok: false, error: 'invalid_json' };
  }

  let parsed: Record<string, unknown>;
  try {
    const obj = JSON.parse(jsonCandidate);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return { ok: false, error: 'invalid_json' };
    }
    parsed = obj as Record<string, unknown>;
  } catch {
    return { ok: false, error: 'invalid_json' };
  }

  const draft: ParsedAiProductDraft = {
    storePrices: {},
  };

  if (typeof parsed.nameEn === 'string' && parsed.nameEn.trim()) {
    draft.nameEn = parsed.nameEn.trim();
  }
  if (typeof parsed.nameAr === 'string' && parsed.nameAr.trim()) {
    draft.nameAr = parsed.nameAr.trim();
  }

  const cat = normalizeCategory(parsed.category);
  if (cat) draft.category = cat;

  const msrp = parsePositiveNum(parsed.originalPriceUsd ?? parsed.msrp);
  if (msrp) draft.originalPriceUsd = String(Number(msrp.toFixed(2)));

  const rating = parsePositiveNum(parsed.rating);
  if (rating && rating <= 5) draft.rating = String(Number(rating.toFixed(1)));

  const reviewCount = parsePositiveNum(parsed.reviewCount);
  if (reviewCount) draft.reviewCount = String(Math.round(reviewCount));

  if (typeof parsed.descriptionEn === 'string' && parsed.descriptionEn.trim()) {
    draft.descriptionEn = parsed.descriptionEn.trim();
  }
  if (typeof parsed.descriptionAr === 'string' && parsed.descriptionAr.trim()) {
    draft.descriptionAr = parsed.descriptionAr.trim();
  }
  if (typeof parsed.whyPickedEn === 'string' && parsed.whyPickedEn.trim()) {
    draft.whyPickedEn = parsed.whyPickedEn.trim();
  }
  if (typeof parsed.whyPickedAr === 'string' && parsed.whyPickedAr.trim()) {
    draft.whyPickedAr = parsed.whyPickedAr.trim();
  }

  draft.prosEnText = toLineText(parsed.prosEn ?? parsed.highlightsEn);
  draft.prosArText = toLineText(parsed.prosAr ?? parsed.highlightsAr);
  draft.consEnText = toLineText(parsed.consEn);
  draft.consArText = toLineText(parsed.consAr);

  if (typeof parsed.setupGuideEn === 'string' && parsed.setupGuideEn.trim()) {
    draft.setupGuideEn = parsed.setupGuideEn.trim();
  }
  if (typeof parsed.setupGuideAr === 'string' && parsed.setupGuideAr.trim()) {
    draft.setupGuideAr = parsed.setupGuideAr.trim();
  }
  if (typeof parsed.expertSource === 'string' && parsed.expertSource.trim()) {
    draft.expertSource = parsed.expertSource.trim();
  }
  if (typeof parsed.expertSummaryEn === 'string' && parsed.expertSummaryEn.trim()) {
    draft.expertSummaryEn = parsed.expertSummaryEn.trim();
  }
  if (typeof parsed.expertSummaryAr === 'string' && parsed.expertSummaryAr.trim()) {
    draft.expertSummaryAr = parsed.expertSummaryAr.trim();
  }
  const expertUrl = toOptionalHttpUrl(parsed.expertUrl);
  if (expertUrl) draft.expertUrl = expertUrl;

  // Support `prices: { Amazon: 119, ... }` OR `stores: { ... }`
  const priceMapRaw =
    parsed.prices && typeof parsed.prices === 'object' && !Array.isArray(parsed.prices)
      ? (parsed.prices as Record<string, unknown>)
      : parsed.stores && typeof parsed.stores === 'object' && !Array.isArray(parsed.stores)
        ? (parsed.stores as Record<string, unknown>)
        : null;

  if (priceMapRaw) {
    for (const [key, val] of Object.entries(priceMapRaw)) {
      const store = matchStoreKey(key);
      if (!store) continue;
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const entry = val as Record<string, unknown>;
        const price = parsePositiveNum(entry.priceUsd ?? entry.price);
        if (price) {
          draft.storePrices[store] = {
            priceUsd: String(Number(price.toFixed(2))),
            affiliateUrl: toOptionalHttpUrl(entry.affiliateUrl ?? entry.url),
          };
        }
      } else {
        const price = parsePositiveNum(val);
        if (price) {
          draft.storePrices[store] = {
            priceUsd: String(Number(price.toFixed(2))),
          };
        }
      }
    }
  }

  // Also support `storeOffers: [{ storeName, priceUsd, affiliateUrl? }]`
  if (Array.isArray(parsed.storeOffers)) {
    for (const item of parsed.storeOffers) {
      if (!item || typeof item !== 'object') continue;
      const offer = item as Record<string, unknown>;
      const store =
        typeof offer.storeName === 'string' ? matchStoreKey(offer.storeName) : undefined;
      if (!store) continue;
      const price = parsePositiveNum(offer.priceUsd ?? offer.price);
      if (price) {
        draft.storePrices[store] = {
          priceUsd: String(Number(price.toFixed(2))),
          affiliateUrl: toOptionalHttpUrl(offer.affiliateUrl ?? offer.url),
        };
      }
    }
  }

  const storeCount = Object.keys(draft.storePrices).length;
  const textKeys: Array<keyof Omit<ParsedAiProductDraft, 'storePrices'>> = [
    'nameEn',
    'nameAr',
    'category',
    'originalPriceUsd',
    'rating',
    'reviewCount',
    'descriptionEn',
    'descriptionAr',
    'whyPickedEn',
    'whyPickedAr',
    'prosEnText',
    'prosArText',
    'consEnText',
    'consArText',
    'setupGuideEn',
    'setupGuideAr',
    'expertSource',
    'expertSummaryEn',
    'expertSummaryAr',
  ];
  const filledCount = textKeys.filter((k) => Boolean(draft[k])).length;

  if (filledCount === 0 && storeCount === 0) {
    return { ok: false, error: 'invalid_json' };
  }

  return { ok: true, data: draft, filledCount, storeCount };
}
