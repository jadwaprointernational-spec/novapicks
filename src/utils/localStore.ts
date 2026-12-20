import {
  DEFAULT_SETTINGS,
  PUBLISHED_CATALOG_VERSION as SEED_CATALOG_VERSION,
  SEED_PRODUCTS,
} from '../data/seedCatalog.ts';
import {
  CATEGORIES,
  CURRENCY_RATES,
  GLOBAL_STORES,
  MIN_AUTO_IMPORT_PRODUCTS,
  PUBLIC_CATALOG_JSON_URL,
  PUBLISHED_CATALOG_VERSION,
  PUBLISHED_SEED_PRODUCTS,
  type CategoryId,
  type CustomerRequest,
  type Language,
  type LocalAnalyticsData,
  type Product,
  type PublicFulfilledRequest,
  type SiteSettings,
  type StoreName,
  type StoreOffer,
  type NewsletterSubscriber,
} from '../types/store.ts';
import { normalizeProductCode } from './seo.ts';

export const LS_INIT_KEY = 'hasInitializedCatalog';
export const LS_PRODUCTS_KEY = 'novapicks_catalog_products';
export const LS_WISHLIST_KEY = 'novapicks_wishlist';
export const LS_SETTINGS_KEY = 'novapicks_site_settings';
export const LS_REQUESTS_KEY = 'novapicks_customer_requests';
export const LS_NEWSLETTER_KEY = 'novapicks_newsletter_subscribers';
export const LS_ANALYTICS_KEY = 'novapicks_analytics_v1';
export const LS_ADMIN_PASS_KEY = 'novapicks_admin_password_hash';
export const LS_ADMIN_SESSION_KEY = 'novapicks_admin_session';

export const IDB_NAME = 'novapicks_db';
export const IDB_VERSION = 1;
export const IDB_STORE_NAME = 'catalog_store';
export const IDB_CATALOG_KEY = 'novapicks_catalog_products';

const VALID_CATEGORIES = new Set<CategoryId>([
  'smart-home',
  'kitchen',
  'gardening',
  'travel',
  'smartphone',
  'pets',
]);

const VALID_STORES = new Set<StoreName>(GLOBAL_STORES);

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return base || `item-${Date.now().toString(36)}`;
}

export function sanitizeSafeUrl(raw: unknown, allowRelativeAndDataImage = false): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  if (allowRelativeAndDataImage) {
    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
      return trimmed;
    }
    if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(trimmed)) {
      return trimmed;
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function parseStoreOffers(rawOffers: unknown): StoreOffer[] {
  if (!Array.isArray(rawOffers)) return [];
  const offers: StoreOffer[] = [];
  const seen = new Set<StoreName>();

  for (const item of rawOffers) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as { storeName?: unknown; priceUsd?: unknown; affiliateUrl?: unknown };
    const storeName = candidate.storeName as StoreName;
    if (!VALID_STORES.has(storeName) || seen.has(storeName)) continue;

    const rawPrice = candidate.priceUsd;
    const isEmpty = rawPrice === '' || rawPrice === null || rawPrice === undefined;
    const price = isEmpty ? 0 : Number(rawPrice);
    const url = sanitizeSafeUrl(candidate.affiliateUrl, false);
    if (!Number.isFinite(price) || price < 0 || !url) continue;

    seen.add(storeName);
    offers.push({
      storeName,
      priceUsd: Number(price.toFixed(2)),
      affiliateUrl: url,
    });
  }

  return offers;
}

function sortOffersPreferringPriced(offers: StoreOffer[]): StoreOffer[] {
  return [...offers].sort((a, b) => {
    const aPos = Number.isFinite(a.priceUsd) && a.priceUsd > 0;
    const bPos = Number.isFinite(b.priceUsd) && b.priceUsd > 0;
    if (aPos && bPos) return a.priceUsd - b.priceUsd;
    if (aPos) return -1;
    if (bPos) return 1;
    return 0;
  });
}

function parseStringList(raw: unknown, max = 6): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((s) => (typeof s === 'string' ? s.trim() : ''))
      .filter(Boolean)
      .slice(0, max);
  }
  if (typeof raw === 'string') {
    return raw
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, max);
  }
  return [];
}

function inferInitialProductCode(p: {
  code?: unknown;
  nameEn?: unknown;
  slug?: unknown;
}): string | undefined {
  if (typeof p.code === 'string') {
    const cleaned = normalizeProductCode(p.code);
    return cleaned || undefined;
  }
  const haystack = `${typeof p.nameEn === 'string' ? p.nameEn : ''} ${
    typeof p.slug === 'string' ? p.slug : ''
  }`.toLowerCase();
  if (haystack.includes('laresar') && haystack.includes('vacuum')) {
    return 'VACUUM01';
  }
  if (
    haystack.includes('neck') &&
    haystack.includes('massager') &&
    (haystack.includes('shoulder') || haystack.includes('shiatsu'))
  ) {
    return 'NECK01';
  }
  if (haystack.includes('icomon') && haystack.includes('scale')) {
    return 'SCALE01';
  }
  return undefined;
}

function normalizeTodaysPickOrder(raw: unknown): 1 | 2 | 3 | undefined {
  const n = Number(raw);
  return n === 1 || n === 2 || n === 3 ? n : undefined;
}

function normalizeProduct(p: Partial<Product>): Product {
  const rawAny = p as Partial<Product> & {
    offers?: unknown;
    reviewsCount?: unknown;
  };
  const seedMatch = p.id ? SEED_PRODUCTS.find((s) => s.id === p.id) : undefined;

  const candidateOffers = Array.isArray(p.storeOffers)
    ? p.storeOffers
    : Array.isArray(rawAny.offers)
      ? rawAny.offers
      : null;

  const parsedOffers: StoreOffer[] = candidateOffers
    ? candidateOffers
        .map((item) => {
          if (!item || typeof item !== 'object') return null;
          const o = item as { storeName?: unknown; priceUsd?: unknown; affiliateUrl?: unknown };
          const rawStore = String(o.storeName || '').trim();
          const matchedStore =
            GLOBAL_STORES.find((s) => s.toLowerCase() === rawStore.toLowerCase()) ||
            (VALID_STORES.has(rawStore as StoreName) ? (rawStore as StoreName) : null);
          if (!matchedStore) return null;
          const rawPrice = o.priceUsd;
          const isEmpty = rawPrice === '' || rawPrice === null || rawPrice === undefined;
          const price = isEmpty ? 0 : Number(rawPrice);
          const url = sanitizeSafeUrl(o.affiliateUrl, false) || 'https://www.amazon.com';
          return {
            storeName: matchedStore,
            priceUsd: Number.isFinite(price) && price >= 0 ? Number(price.toFixed(2)) : 0,
            affiliateUrl: url,
          };
        })
        .filter((o): o is StoreOffer => Boolean(o))
    : [];

  const fallbackStore: StoreName =
    p.storeName && VALID_STORES.has(p.storeName) ? p.storeName : 'Amazon';
  const rawFallbackPrice = Number(p.priceUsd);
  const fallbackPrice =
    Number.isFinite(rawFallbackPrice) && rawFallbackPrice >= 0
      ? Number(rawFallbackPrice.toFixed(2))
      : 0;
  const fallbackUrl = sanitizeSafeUrl(p.affiliateUrl, false) || 'https://www.amazon.com';

  const offers: StoreOffer[] =
    parsedOffers.length > 0
      ? parsedOffers
      : seedMatch?.storeOffers && seedMatch.storeOffers.length > 0
        ? seedMatch.storeOffers
        : [{ storeName: fallbackStore, priceUsd: fallbackPrice, affiliateUrl: fallbackUrl }];

  const sorted = sortOffersPreferringPriced(offers);
  const best = sorted[0];

  const nameEn =
    typeof p.nameEn === 'string' && p.nameEn.trim()
      ? p.nameEn.trim()
      : typeof p.nameAr === 'string' && p.nameAr.trim()
        ? p.nameAr.trim()
        : 'NovaPicks Curated Product';
  const nameAr =
    typeof p.nameAr === 'string' && p.nameAr.trim() ? p.nameAr.trim() : nameEn;

  const rawCategory =
    typeof p.category === 'string' ? (p.category.trim().toLowerCase() as CategoryId) : 'smart-home';
  const category: CategoryId = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'smart-home';

  const parsedRating = Number(p.rating);
  const rating =
    Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 5
      ? Number(parsedRating.toFixed(1))
      : 4.8;

  const rawReview = p.reviewCount ?? rawAny.reviewsCount;
  const parsedReviewCount =
    rawReview !== undefined && rawReview !== null && rawReview !== '' ? Number(rawReview) : 0;
  const reviewCount =
    Number.isFinite(parsedReviewCount) && parsedReviewCount > 0
      ? Math.round(parsedReviewCount)
      : 0;

  const prosEn = parseStringList(p.prosEn, 6);
  const prosAr = parseStringList(p.prosAr, 6);
  const consEn = parseStringList(p.consEn, 6);
  const consAr = parseStringList(p.consAr, 6);
  const highlightsEn = parseStringList(p.highlightsEn, 3);
  const highlightsAr = parseStringList(p.highlightsAr, 3);

  return {
    id:
      typeof p.id === 'string' && p.id.trim()
        ? p.id.trim()
        : `np-${
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? crypto.randomUUID().slice(0, 8)
              : Math.random().toString(36).slice(2, 10)
          }`,
    slug:
      typeof p.slug === 'string' && p.slug.trim()
        ? p.slug.trim()
        : slugify(nameEn),
    nameEn,
    nameAr,
    category,
    descriptionEn: typeof p.descriptionEn === 'string' ? p.descriptionEn : '',
    descriptionAr: typeof p.descriptionAr === 'string' ? p.descriptionAr : '',
    whyPickedEn: p.whyPickedEn || seedMatch?.whyPickedEn || p.descriptionEn || '',
    whyPickedAr: p.whyPickedAr || seedMatch?.whyPickedAr || p.descriptionAr || '',
    prosEn: prosEn.length > 0 ? prosEn : seedMatch?.prosEn || highlightsEn,
    prosAr: prosAr.length > 0 ? prosAr : seedMatch?.prosAr || highlightsAr,
    consEn: consEn.length > 0 ? consEn : seedMatch?.consEn || [],
    consAr: consAr.length > 0 ? consAr : seedMatch?.consAr || [],
    setupGuideEn:
      typeof p.setupGuideEn === 'string' ? p.setupGuideEn : seedMatch?.setupGuideEn || '',
    setupGuideAr:
      typeof p.setupGuideAr === 'string' ? p.setupGuideAr : seedMatch?.setupGuideAr || '',
    highlightsEn: highlightsEn.length > 0 ? highlightsEn : prosEn.slice(0, 3),
    highlightsAr: highlightsAr.length > 0 ? highlightsAr : prosAr.slice(0, 3),
    priceUsd: best ? best.priceUsd : fallbackPrice,
    originalPriceUsd:
      Number.isFinite(Number(p.originalPriceUsd)) && Number(p.originalPriceUsd) > 0
        ? Number(p.originalPriceUsd)
        : undefined,
    hideFixedPrice: p.hideFixedPrice !== undefined ? Boolean(p.hideFixedPrice) : undefined,
    rating,
    reviewCount,
    storeName: best ? best.storeName : fallbackStore,
    affiliateUrl: best ? best.affiliateUrl : fallbackUrl,
    storeOffers: offers,
    cheaperAlternativeUrl:
      p.cheaperAlternativeUrl !== undefined
        ? sanitizeSafeUrl(p.cheaperAlternativeUrl, false) || undefined
        : seedMatch?.cheaperAlternativeUrl,
    premiumVersionUrl:
      p.premiumVersionUrl !== undefined
        ? sanitizeSafeUrl(p.premiumVersionUrl, false) || undefined
        : seedMatch?.premiumVersionUrl,
    expertSource:
      typeof p.expertSource === 'string'
        ? p.expertSource.trim() || undefined
        : seedMatch?.expertSource,
    expertSummaryEn:
      typeof p.expertSummaryEn === 'string'
        ? p.expertSummaryEn.trim() || undefined
        : seedMatch?.expertSummaryEn,
    expertSummaryAr:
      typeof p.expertSummaryAr === 'string'
        ? p.expertSummaryAr.trim() || undefined
        : seedMatch?.expertSummaryAr,
    expertUrl:
      p.expertUrl !== undefined
        ? sanitizeSafeUrl(p.expertUrl, false) || undefined
        : seedMatch?.expertUrl,
    imageUrl: typeof p.imageUrl === 'string' ? p.imageUrl : '',
    videoUrl: typeof p.videoUrl === 'string' ? p.videoUrl : undefined,
    illustrationKey: p.illustrationKey,
    isProductOfTheDay: Boolean(p.isProductOfTheDay),
    isWeeklyTrend: Boolean(p.isWeeklyTrend),
    isEditorsChoice: Boolean(p.isEditorsChoice),
    isTodaysPick: Boolean(p.isTodaysPick) || Boolean(normalizeTodaysPickOrder(p.todaysPickOrder)),
    todaysPickOrder: normalizeTodaysPickOrder(p.todaysPickOrder),
    code: inferInitialProductCode(p),
    searchKeywords: typeof p.searchKeywords === 'string' ? p.searchKeywords.trim() : '',
    lastPriceChecked:
      typeof p.lastPriceChecked === 'string' && p.lastPriceChecked.trim()
        ? p.lastPriceChecked.trim()
        : 'Dec 16, 2026',
    createdAt: typeof p.createdAt === 'string' && p.createdAt ? p.createdAt : new Date().toISOString(),
    updatedAt: typeof p.updatedAt === 'string' && p.updatedAt ? p.updatedAt : new Date().toISOString(),
  };
}

let idbPromise: Promise<IDBDatabase> | null = null;

function openCatalogDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable in this browser.'));
  }
  if (idbPromise) return idbPromise;

  idbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        idbPromise = null;
        reject(new Error('IndexedDB open timed out.'));
      }
    }, 1500);

    try {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
          db.createObjectStore(IDB_STORE_NAME);
        }
      };
      request.onsuccess = () => {
        if (settled) {
          request.result.close();
          return;
        }
        settled = true;
        clearTimeout(timer);
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          idbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        idbPromise = null;
        reject(request.error || new Error('Failed to open IndexedDB.'));
      };
      request.onblocked = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        idbPromise = null;
        reject(new Error('IndexedDB open blocked.'));
      };
    } catch (err) {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        idbPromise = null;
        reject(err instanceof Error ? err : new Error('Failed to initialize IndexedDB.'));
      }
    }
  });

  return idbPromise;
}

async function readIdbCatalogRaw(): Promise<Partial<Product>[] | undefined> {
  const db = await openCatalogDb();
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('IndexedDB read timed out.'));
      }
    }, 20000);
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.get(IDB_CATALOG_KEY);
      req.onsuccess = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(Array.isArray(req.result) ? (req.result as Partial<Product>[]) : undefined);
      };
      req.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(req.error || new Error('Failed to read catalog from IndexedDB.'));
      };
    } catch (e) {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(e instanceof Error ? e : new Error('IndexedDB read failed.'));
      }
    }
  });
}

async function writeIdbCatalogRaw(products: Product[]): Promise<void> {
  const db = await openCatalogDb();
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('IndexedDB write timed out.'));
      }
    }, 20000);
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_STORE_NAME);
      store.put(products, IDB_CATALOG_KEY);
      tx.oncomplete = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      tx.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(tx.error || new Error('Failed to write catalog to IndexedDB.'));
      };
      tx.onabort = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(tx.error || new Error('IndexedDB transaction aborted.'));
      };
    } catch (e) {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(e instanceof Error ? e : new Error('IndexedDB write failed.'));
      }
    }
  });
}

export const PUBLIC_BACKUP_URL = '/novapicks-backup-2026-12-10.json';
export const PREVIEW_ASSET_BACKUP_URL = '/assets/aistudio/json_e695e32a.txt';
export const LS_CLEARED_KEY = 'novapicks_catalog_cleared';
export const LS_REMOTE_SYNC_KEY = 'novapicks_remote_sync_version';
export const LS_PUBLISHED_VERSION_KEY = 'novapicks_published_catalog_version';
const LS_DELETED_IDS_KEY = 'novapicks_deleted_seed_ids';

interface RemoteCatalogPayload {
  products: Product[];
  exportedAt: string | null;
  maxUpdatedMs: number;
}

function parseCatalogJsonText(rawText: string): unknown {
  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  if (!trimmed || trimmed.startsWith('<')) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    let out = '';
    let inStr = false;
    let esc = false;
    let prefix = '';
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (inStr) {
        if (esc) {
          out += ch;
          esc = false;
          continue;
        }
        if (ch === '\\') {
          out += ch;
          esc = true;
          continue;
        }
        if (ch === '"') {
          out += ch;
          inStr = false;
          prefix = '';
          continue;
        }
        const code = ch.charCodeAt(0);
        if (code === 10 || code === 13) {
          if (!prefix.startsWith('data:')) {
            out += ' ';
          }
          continue;
        }
        if (code < 32) {
          out += ' ';
          continue;
        }
        if (prefix.length < 8) prefix += ch;
        out += ch;
      } else {
        if (ch === '"') {
          inStr = true;
          prefix = '';
        }
        out += ch;
      }
    }
    return JSON.parse(out);
  }
}

function getMaxUpdatedMs(items: Product[], exportedAt?: string | null): number {
  let maxMs = exportedAt ? Date.parse(exportedAt) || 0 : 0;
  for (const item of items) {
    const t = Date.parse(item.updatedAt || item.createdAt || '');
    if (Number.isFinite(t) && t > maxMs) {
      maxMs = t;
    }
  }
  return maxMs;
}

async function fetchPublicBackupPayload(
  url: string = PUBLIC_BACKUP_URL
): Promise<RemoteCatalogPayload | null> {
  const candidates =
    url === PUBLIC_BACKUP_URL ? [PUBLIC_BACKUP_URL, PREVIEW_ASSET_BACKUP_URL] : [url];

  for (const candidateUrl of candidates) {
    try {
      const response = await fetch(candidateUrl);
      if (!response.ok) continue;

      const rawText = await response.text();
      const data = parseCatalogJsonText(rawText) as
        | { products?: unknown; exportedAt?: unknown }
        | unknown[]
        | null;
      if (!data) continue;

      const extracted = Array.isArray(data)
        ? data
        : data && typeof data === 'object' && Array.isArray(data.products)
          ? data.products
          : null;

      if (!extracted || extracted.length === 0) continue;

      const products: Product[] = [];
      for (const item of extracted) {
        if (!item || typeof item !== 'object') continue;
        try {
          products.push(normalizeProduct(item as Partial<Product>));
        } catch {
          // skip single malformed entry instead of aborting entire catalog
        }
      }
      if (products.length === 0) continue;

      const exportedAt =
        !Array.isArray(data) &&
        data &&
        typeof data === 'object' &&
        typeof data.exportedAt === 'string'
          ? data.exportedAt
          : null;

      return {
        products,
        exportedAt,
        maxUpdatedMs: getMaxUpdatedMs(products, exportedAt),
      };
    } catch {
      continue;
    }
  }

  return null;
}

export async function fetchPublicBackupCatalog(
  url: string = PUBLIC_BACKUP_URL
): Promise<Product[] | null> {
  const payload = await fetchPublicBackupPayload(url);
  return payload ? payload.products : null;
}

async function readCurrentStoredCatalog(): Promise<{
  products: Product[] | null;
  idbAvailable: boolean;
  clearedByOwner: boolean;
}> {
  let idbRaw: Partial<Product>[] | undefined;
  let idbAvailable = true;

  try {
    idbRaw = await readIdbCatalogRaw();
  } catch {
    idbAvailable = false;
  }

  let lsRawString: string | null = null;
  let lsInitialized = false;
  let clearedByOwner = false;
  try {
    lsInitialized = localStorage.getItem(LS_INIT_KEY) === 'true';
    lsRawString = localStorage.getItem(LS_PRODUCTS_KEY);
    clearedByOwner = localStorage.getItem(LS_CLEARED_KEY) === 'true';
  } catch {
    // ignore
  }

  // Auto-Migration: transfer any existing localStorage products to IndexedDB, then free localStorage
  if (lsRawString !== null) {
    let lsProducts: Product[] = [];
    try {
      const parsed = JSON.parse(lsRawString) as Partial<Product>[];
      if (Array.isArray(parsed)) {
        lsProducts = parsed.map(normalizeProduct);
      }
    } catch {
      lsProducts = [];
    }

    if (idbAvailable) {
      if (idbRaw === undefined) {
        await writeIdbCatalogRaw(lsProducts);
        try {
          localStorage.setItem(LS_INIT_KEY, 'true');
          localStorage.removeItem(LS_PRODUCTS_KEY);
        } catch {
          // ignore
        }
        return { products: lsProducts, idbAvailable, clearedByOwner };
      }

      const idbProducts = idbRaw.map(normalizeProduct);
      if (lsProducts.length > 0 && idbProducts.length === 0) {
        await writeIdbCatalogRaw(lsProducts);
        try {
          localStorage.setItem(LS_INIT_KEY, 'true');
          localStorage.removeItem(LS_PRODUCTS_KEY);
        } catch {
          // ignore
        }
        return { products: lsProducts, idbAvailable, clearedByOwner };
      }

      const seenIds = new Set(idbProducts.map((p) => p.id));
      const missingFromIdb = lsProducts.filter((p) => !seenIds.has(p.id));
      const merged = missingFromIdb.length > 0 ? [...idbProducts, ...missingFromIdb] : idbProducts;
      if (missingFromIdb.length > 0) {
        await writeIdbCatalogRaw(merged);
      }
      try {
        localStorage.setItem(LS_INIT_KEY, 'true');
        localStorage.removeItem(LS_PRODUCTS_KEY);
      } catch {
        // ignore
      }
      return { products: merged, idbAvailable, clearedByOwner };
    }

    return { products: lsProducts, idbAvailable, clearedByOwner };
  }

  if (idbAvailable && idbRaw !== undefined) {
    if (idbRaw.length > 0) {
      return { products: idbRaw.map(normalizeProduct), idbAvailable, clearedByOwner };
    }
    if (clearedByOwner) {
      return { products: [], idbAvailable, clearedByOwner };
    }
  }

  return { products: null, idbAvailable, clearedByOwner };
}

function readDeletedProductIds(): Set<string> {
  try {
    const raw = localStorage.getItem(LS_DELETED_IDS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function recordDeletedProductId(id: string): void {
  try {
    const set = readDeletedProductIds();
    set.add(id);
    localStorage.setItem(LS_DELETED_IDS_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
}

function clearDeletedProductIds(): void {
  try {
    localStorage.removeItem(LS_DELETED_IDS_KEY);
  } catch {
    // ignore
  }
}

function mergeCatalogWithMissingSeeds(
  existing: Product[],
  seedPool: Product[]
): { merged: Product[]; addedCount: number } {
  const existingIds = new Set(existing.map((p) => p.id));
  const deletedIds = readDeletedProductIds();
  const seenSeedIds = new Set<string>();
  const missing: Product[] = [];

  for (const seed of seedPool) {
    if (!existingIds.has(seed.id) && !deletedIds.has(seed.id) && !seenSeedIds.has(seed.id)) {
      seenSeedIds.add(seed.id);
      missing.push(seed);
    }
  }

  if (missing.length === 0) {
    return { merged: existing, addedCount: 0 };
  }

  return {
    merged: [...existing, ...missing],
    addedCount: missing.length,
  };
}

export function getActivePublishedCatalogVersion(): string {
  if (typeof SEED_CATALOG_VERSION === 'string' && SEED_CATALOG_VERSION.trim()) {
    return SEED_CATALOG_VERSION.trim();
  }
  return typeof PUBLISHED_CATALOG_VERSION === 'string' ? PUBLISHED_CATALOG_VERSION.trim() : '';
}

export function getPublishedSeedCatalog(): Product[] {
  if (
    typeof SEED_CATALOG_VERSION === 'string' &&
    SEED_CATALOG_VERSION.trim() &&
    Array.isArray(SEED_PRODUCTS) &&
    SEED_PRODUCTS.length > 0
  ) {
    return SEED_PRODUCTS.map((item) => normalizeProduct(item));
  }
  if (Array.isArray(PUBLISHED_SEED_PRODUCTS) && PUBLISHED_SEED_PRODUCTS.length > 0) {
    return PUBLISHED_SEED_PRODUCTS.map((item) => normalizeProduct(item));
  }
  return [];
}

export function readStoredPublishedVersion(): string {
  try {
    return localStorage.getItem(LS_PUBLISHED_VERSION_KEY) || '';
  } catch {
    return '';
  }
}

export function writeStoredPublishedVersion(version: string): void {
  try {
    if (version) {
      localStorage.setItem(LS_PUBLISHED_VERSION_KEY, version);
    }
  } catch {
    // ignore storage errors
  }
}

export function syncCatalogWithPublishedSeed(
  existing: Product[],
  publishedSeed: Product[]
): { merged: Product[]; changed: boolean } {
  if (publishedSeed.length === 0) {
    return { merged: existing, changed: false };
  }
  const seedIds = new Set(publishedSeed.map((p) => p.id));
  const localExtras = existing.filter((p) => !seedIds.has(p.id));
  return {
    merged: [...publishedSeed, ...localExtras],
    changed: true,
  };
}

function escapeTsJson(value: unknown): string {
  return JSON.stringify(value, null, 2)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function sanitizeProductsForPublish(products: Product[]): Product[] {
  const usedSlots = new Set<1 | 2 | 3>();
  return products.map((item) => {
    const normalized = normalizeProduct(item);
    const cleanedCode = normalized.code ? normalizeProductCode(normalized.code) : '';
    let slot = normalizeTodaysPickOrder(normalized.todaysPickOrder);
    if (slot) {
      if (usedSlots.has(slot)) {
        slot = undefined;
      } else {
        usedSlots.add(slot);
      }
    }
    return {
      ...normalized,
      code: cleanedCode || undefined,
      isTodaysPick: Boolean(slot) || Boolean(normalized.isTodaysPick),
      todaysPickOrder: slot,
    };
  });
}

function formatTodaysPicksSummary(sanitizedProducts: Product[]): string {
  return ([1, 2, 3] as const)
    .map((slot) => {
      const match = sanitizedProducts.find((p) => p.todaysPickOrder === slot);
      return match
        ? `#${slot}: ${match.code ? `[${match.code}] ` : ''}${match.nameEn}`
        : `#${slot}: (unassigned)`;
    })
    .join(' | ');
}

export function generatePublishedSeedCatalogTsContent(
  products: Product[],
  settings: SiteSettings = DEFAULT_SETTINGS,
  exportedAt: string = new Date().toISOString()
): string {
  const sanitizedProducts = sanitizeProductsForPublish(products);
  const pickSummary = formatTodaysPicksSummary(sanitizedProducts);
  const safeSettings: SiteSettings = {
    gscVerificationCode: settings?.gscVerificationCode || '',
    siteUrl: settings?.siteUrl || '',
    dealEndsAt: settings?.dealEndsAt || DEFAULT_SETTINGS.dealEndsAt,
  };

  return `// Auto-generated by NovaPicks Owner Store Console on ${exportedAt}
// Upload this file directly to src/utils/seedCatalog.ts (or src/data/seedCatalog.ts) on GitHub
// to publish all ${sanitizedProducts.length} products, exact search codes, and manual Today's Picks (${pickSummary}).

import type { Product, SiteSettings } from '../types/store.ts';

export const PUBLISHED_CATALOG_VERSION = ${JSON.stringify(exportedAt)};

export const DEFAULT_SETTINGS: SiteSettings = ${escapeTsJson(safeSettings)};

export const INITIAL_PRODUCTS: Product[] = ${escapeTsJson(sanitizedProducts)};

export const SEED_PRODUCTS: Product[] = INITIAL_PRODUCTS;
export const PUBLISHED_SEED_PRODUCTS: Product[] = INITIAL_PRODUCTS;
`;
}

export function generatePublishedStoreTsContent(
  products: Product[],
  exportedAt: string = new Date().toISOString()
): string {
  const usedSlots = new Set<1 | 2 | 3>();
  const sanitizedProducts: Product[] = products.map((item) => {
    const normalized = normalizeProduct(item);
    const cleanedCode = normalized.code ? normalizeProductCode(normalized.code) : '';
    let slot = normalizeTodaysPickOrder(normalized.todaysPickOrder);
    if (slot) {
      if (usedSlots.has(slot)) {
        slot = undefined;
      } else {
        usedSlots.add(slot);
      }
    }
    return {
      ...normalized,
      code: cleanedCode || undefined,
      isTodaysPick: Boolean(slot) || Boolean(normalized.isTodaysPick),
      todaysPickOrder: slot,
    };
  });

  const pickSummary = ([1, 2, 3] as const)
    .map((slot) => {
      const match = sanitizedProducts.find((p) => p.todaysPickOrder === slot);
      return match
        ? `#${slot}: ${match.code ? `[${match.code}] ` : ''}${match.nameEn}`
        : `#${slot}: (unassigned)`;
    })
    .join(' | ');

  return `// Auto-generated by NovaPicks Owner Store Console on ${exportedAt}
// Upload this file as src/types/store.ts in your repository to publish all ${sanitizedProducts.length} products,
// exact search codes, and manual Today's Picks (${pickSummary}) to every visitor.

export type Language = 'en' | 'ar';

export type Currency = 'USD' | 'EUR' | 'AED';

export type CategoryId =
  | 'smart-home'
  | 'kitchen'
  | 'travel'
  | 'smartphone'
  | 'gardening'
  | 'pets';

export type StoreName = 'Amazon' | 'eBay' | 'AliExpress' | 'Temu' | 'Walmart';

export const GLOBAL_STORES: StoreName[] = ${escapeTsJson(GLOBAL_STORES)};

export interface StoreOffer {
  storeName: StoreName;
  priceUsd: number;
  affiliateUrl: string;
}

export interface Product {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  category: CategoryId;
  descriptionEn: string;
  descriptionAr: string;
  whyPickedEn: string;
  whyPickedAr: string;
  prosEn: string[];
  prosAr: string[];
  consEn: string[];
  consAr: string[];
  setupGuideEn?: string;
  setupGuideAr?: string;
  highlightsEn: string[];
  highlightsAr: string[];
  priceUsd: number;
  originalPriceUsd?: number;
  hideFixedPrice?: boolean;
  rating: number;
  reviewCount: number;
  storeName: StoreName;
  affiliateUrl: string;
  storeOffers: StoreOffer[];
  cheaperAlternativeUrl?: string;
  premiumVersionUrl?: string;
  expertSource?: string;
  expertSummaryEn?: string;
  expertSummaryAr?: string;
  expertUrl?: string;
  imageUrl: string;
  videoUrl?: string;
  illustrationKey?: 'doorbell' | 'scale' | 'planter' | 'charger';
  isProductOfTheDay: boolean;
  isWeeklyTrend: boolean;
  isEditorsChoice: boolean;
  isTodaysPick?: boolean;
  todaysPickOrder?: 1 | 2 | 3;
  code?: string;
  searchKeywords?: string;
  lastPriceChecked?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerRequest {
  id: string;
  name: string;
  email: string;
  productQuery: string;
  budgetUsd: number;
  status: 'pending' | 'fulfilled';
  foundPriceUsd?: number;
  foundStoreName?: StoreName;
  foundAffiliateUrl?: string;
  createdAt: string;
  fulfilledAt?: string;
}

export interface PublicFulfilledRequest {
  id: string;
  requesterFirstName: string;
  productQuery: string;
  budgetUsd: number;
  foundPriceUsd: number;
  foundStoreName: StoreName;
  foundAffiliateUrl: string;
  fulfilledAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  lang: Language;
  createdAt: string;
}

export interface SiteSettings {
  gscVerificationCode: string;
  siteUrl: string;
  dealEndsAt: string;
}

export interface ProductAnalyticsEntry {
  productId: string;
  nameEn: string;
  nameAr: string;
  detailOpens: number;
  outboundClicks: number;
  storeClicks: Partial<Record<StoreName, number>>;
  lastEventAt: string;
}

export interface LocalAnalyticsData {
  totalOutboundClicks: number;
  totalDetailOpens: number;
  utmSources: Record<string, number>;
  storeBreakdown: Partial<Record<StoreName, number>>;
  products: Record<string, ProductAnalyticsEntry>;
  updatedAt: string;
}

export interface StoreCatalogResponse {
  products: Product[];
  settings: SiteSettings;
}

export interface CategoryMeta {
  id: CategoryId;
  labelEn: string;
  labelAr: string;
  shortEn: string;
  shortAr: string;
}

export const CATEGORIES: CategoryMeta[] = ${escapeTsJson(CATEGORIES)};

export const CURRENCY_RATES: Record<Currency, { symbol: string; rate: number; code: string }> = ${escapeTsJson(CURRENCY_RATES)};

export const PUBLIC_CATALOG_JSON_URL = ${JSON.stringify(PUBLIC_CATALOG_JSON_URL)};
export const MIN_AUTO_IMPORT_PRODUCTS = ${MIN_AUTO_IMPORT_PRODUCTS};

export const PUBLISHED_CATALOG_VERSION = ${JSON.stringify(exportedAt)};
export const PUBLISHED_SEED_PRODUCTS: Product[] = ${escapeTsJson(sanitizedProducts)};
export const SEED_PRODUCTS: Product[] = PUBLISHED_SEED_PRODUCTS;
`;
}

export async function loadLocalCatalog(): Promise<Product[]> {
  const { products: stored, idbAvailable, clearedByOwner } = await readCurrentStoredCatalog();
  const publishedSeed = getPublishedSeedCatalog();
  const activeVersion = getActivePublishedCatalogVersion();
  const hasPublishedSeed = publishedSeed.length > 0;

  if (hasPublishedSeed) {
    const storedVersion = readStoredPublishedVersion();
    const isNewPublishedVersion = Boolean(activeVersion) && storedVersion !== activeVersion;

    // Fresh device or empty IndexedDB: load directly from published seedCatalog.ts / store.ts catalog
    if (stored === null || stored.length === 0) {
      if (clearedByOwner && stored !== null && !isNewPublishedVersion) {
        return [];
      }
      if (idbAvailable) {
        try {
          await saveLocalCatalog(publishedSeed);
        } catch (e) {
          console.warn(e);
        }
      }
      if (activeVersion) {
        writeStoredPublishedVersion(activeVersion);
      }
      return publishedSeed;
    }

    // Returning device after a newer seedCatalog.ts was published: sync published products while preserving local-only additions
    if (isNewPublishedVersion) {
      const { merged } = syncCatalogWithPublishedSeed(stored, publishedSeed);
      if (idbAvailable) {
        try {
          await saveLocalCatalog(merged);
        } catch (e) {
          console.warn(e);
        }
      }
      writeStoredPublishedVersion(activeVersion);
      return merged;
    }

    return stored;
  }

  if (clearedByOwner && stored !== null && stored.length === 0) {
    return [];
  }

  const remote = await fetchPublicBackupPayload(PUBLIC_BACKUP_URL);
  const seedPool: Product[] =
    remote && remote.products.length > 0 ? remote.products : SEED_PRODUCTS;

  // If IndexedDB already has products saved, NEVER overwrite or reset them:
  // load all saved items and merge ONLY missing seed products by ID.
  if (stored !== null && stored.length > 0) {
    const { merged, addedCount } = mergeCatalogWithMissingSeeds(stored, seedPool);
    if (addedCount > 0 && idbAvailable) {
      try {
        await saveLocalCatalog(merged);
      } catch (e) {
        console.warn(e);
      }
    }
    return merged;
  }

  const initialCatalog =
    remote && remote.products.length > 0 ? remote.products : SEED_PRODUCTS;

  if (idbAvailable) {
    try {
      await saveLocalCatalog(initialCatalog);
    } catch (e) {
      console.warn(e);
    }
  }
  return initialCatalog;
}

export async function saveLocalCatalog(products: Product[]): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      void navigator.storage.persist().catch(() => {});
    }
    await writeIdbCatalogRaw(products);
    try {
      localStorage.setItem(LS_INIT_KEY, 'true');
      localStorage.removeItem(LS_PRODUCTS_KEY);
      if (products.length > 0) {
        localStorage.removeItem(LS_CLEARED_KEY);
      }
    } catch {
      // ignore tiny flag write issues
    }
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : 'IndexedDB storage error while saving catalog.'
    );
  }
}

export interface ProductSaveInput {
  nameEn: string;
  nameAr: string;
  category: CategoryId;
  originalPriceUsd?: number;
  hideFixedPrice?: boolean;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  videoUrl: string;
  descriptionEn: string;
  descriptionAr: string;
  whyPickedEn: string;
  whyPickedAr: string;
  prosEn: string[];
  prosAr: string[];
  consEn: string[];
  consAr: string[];
  setupGuideEn: string;
  setupGuideAr: string;
  highlightsEn: string[];
  highlightsAr: string[];
  storeOffers: StoreOffer[];
  cheaperAlternativeUrl: string;
  premiumVersionUrl: string;
  expertSource: string;
  expertSummaryEn: string;
  expertSummaryAr: string;
  expertUrl: string;
  isProductOfTheDay: boolean;
  isWeeklyTrend: boolean;
  isEditorsChoice: boolean;
  isTodaysPick?: boolean;
  todaysPickOrder?: 1 | 2 | 3 | null;
  code?: string;
  searchKeywords?: string;
  lastPriceChecked?: string;
}

function setTodaysPickPosition(
  list: Product[],
  targetId: string,
  order: 1 | 2 | 3 | null
): Product[] {
  return list.map((p) => {
    if (p.id === targetId) {
      return order
        ? { ...p, todaysPickOrder: order, isTodaysPick: true }
        : { ...p, todaysPickOrder: undefined, isTodaysPick: false };
    }
    if (order && p.todaysPickOrder === order) {
      return { ...p, todaysPickOrder: undefined, isTodaysPick: false };
    }
    return p;
  });
}

function enforceMaxTodaysPicks(list: Product[], newlyPinnedId?: string): Product[] {
  const pinnedIds = list
    .filter((p) => p.isTodaysPick || Boolean(p.todaysPickOrder))
    .map((p) => p.id);
  if (pinnedIds.length <= 3) return list;
  const keepSet = new Set<string>();
  if (newlyPinnedId && pinnedIds.includes(newlyPinnedId)) {
    keepSet.add(newlyPinnedId);
  }
  for (const p of list) {
    if (keepSet.size >= 3) break;
    if (p.todaysPickOrder) keepSet.add(p.id);
  }
  for (const pid of pinnedIds) {
    if (keepSet.size >= 3) break;
    keepSet.add(pid);
  }
  return list.map((p) =>
    (p.isTodaysPick || p.todaysPickOrder) && !keepSet.has(p.id)
      ? { ...p, isTodaysPick: false, todaysPickOrder: undefined }
      : p
  );
}

export async function updateLocalTodaysPickPosition(
  id: string,
  order: 1 | 2 | 3 | null
): Promise<Product[]> {
  const { products: stored } = await readCurrentStoredCatalog();
  const current = stored !== null ? stored : await loadLocalCatalog();
  const next = enforceMaxTodaysPicks(setTodaysPickPosition(current, id, order), order ? id : undefined);
  await saveLocalCatalog(next);
  return next;
}

export async function createLocalProduct(input: ProductSaveInput): Promise<Product[]> {
  const { products: stored } = await readCurrentStoredCatalog();
  const current = stored !== null ? stored : await loadLocalCatalog();
  const storeOffers = parseStoreOffers(input.storeOffers);
  if (!input.nameEn.trim() || !VALID_CATEGORIES.has(input.category) || storeOffers.length === 0) {
    throw new Error('Please provide a valid product name, category, and at least one store offer.');
  }

  const bestOffer = sortOffersPreferringPriced(storeOffers)[0];
  const hideFixedPrice = Boolean(input.hideFixedPrice);
  const now = new Date().toISOString();
  const isProductOfTheDay = Boolean(input.isProductOfTheDay);
  const explicitOrder = normalizeTodaysPickOrder(input.todaysPickOrder);
  const isTodaysPick = Boolean(input.isTodaysPick) || Boolean(explicitOrder);
  const normalizedCode =
    input.code !== undefined ? normalizeProductCode(input.code) : inferInitialProductCode({ nameEn: input.nameEn });

  const baseProducts = isProductOfTheDay
    ? current.map((p) => ({ ...p, isProductOfTheDay: false }))
    : current;

  const prosEn = parseStringList(input.prosEn, 6);
  const prosAr = parseStringList(input.prosAr, 6);
  const consEn = parseStringList(input.consEn, 6);
  const consAr = parseStringList(input.consAr, 6);
  const highlightsEn = parseStringList(input.highlightsEn, 3);
  const highlightsAr = parseStringList(input.highlightsAr, 3);
  const descriptionEn = input.descriptionEn.trim();
  const descriptionAr = input.descriptionAr.trim();
  const originalPriceUsd = input.originalPriceUsd ? Number(input.originalPriceUsd) : undefined;
  const rating = Math.min(5, Math.max(1, Number(input.rating) || 4.8));
  const rawCount = Number(input.reviewCount);
  const reviewCount = Number.isFinite(rawCount) && rawCount > 0 ? Math.round(rawCount) : 0;

  const newProduct: Product = {
    id: `np-${crypto.randomUUID().slice(0, 8)}`,
    slug: slugify(input.nameEn),
    nameEn: input.nameEn.trim(),
    nameAr: input.nameAr.trim() || input.nameEn.trim(),
    category: input.category,
    descriptionEn,
    descriptionAr: descriptionAr || descriptionEn,
    whyPickedEn:
      input.whyPickedEn.trim() ||
      descriptionEn ||
      'Selected for top build quality and everyday practical value.',
    whyPickedAr:
      input.whyPickedAr.trim() ||
      descriptionAr ||
      'تم اختياره لأعلى جودة تصنيع وقيمة عملية يومية.',
    prosEn: prosEn.length > 0 ? prosEn : highlightsEn.length > 0 ? highlightsEn : ['Verified global value'],
    prosAr: prosAr.length > 0 ? prosAr : highlightsAr.length > 0 ? highlightsAr : ['قيمة وجودة موثوقة عالمياً'],
    consEn,
    consAr,
    setupGuideEn: input.setupGuideEn.trim(),
    setupGuideAr: input.setupGuideAr.trim(),
    highlightsEn: highlightsEn.length > 0 ? highlightsEn : prosEn.slice(0, 3),
    highlightsAr: highlightsAr.length > 0 ? highlightsAr : prosAr.slice(0, 3),
    priceUsd: bestOffer.priceUsd,
    originalPriceUsd:
      !hideFixedPrice &&
      bestOffer.priceUsd > 0 &&
      originalPriceUsd &&
      Number.isFinite(originalPriceUsd) &&
      originalPriceUsd > bestOffer.priceUsd
        ? Number(originalPriceUsd.toFixed(2))
        : undefined,
    hideFixedPrice,
    rating: Number(rating.toFixed(1)),
    reviewCount,
    storeName: bestOffer.storeName,
    affiliateUrl: bestOffer.affiliateUrl,
    storeOffers,
    cheaperAlternativeUrl: sanitizeSafeUrl(input.cheaperAlternativeUrl, false) || undefined,
    premiumVersionUrl: sanitizeSafeUrl(input.premiumVersionUrl, false) || undefined,
    expertSource: input.expertSource.trim().slice(0, 80) || undefined,
    expertSummaryEn: input.expertSummaryEn.trim().slice(0, 600) || undefined,
    expertSummaryAr:
      (input.expertSummaryAr.trim() || input.expertSummaryEn.trim()).slice(0, 600) || undefined,
    expertUrl: sanitizeSafeUrl(input.expertUrl, false) || undefined,
    imageUrl: sanitizeSafeUrl(input.imageUrl, true),
    videoUrl: sanitizeSafeUrl(input.videoUrl, true) || undefined,
    isProductOfTheDay,
    isWeeklyTrend: Boolean(input.isWeeklyTrend),
    isEditorsChoice: Boolean(input.isEditorsChoice),
    isTodaysPick,
    todaysPickOrder: explicitOrder,
    code: normalizedCode || undefined,
    searchKeywords: typeof input.searchKeywords === 'string' ? input.searchKeywords.trim() : '',
    lastPriceChecked:
      typeof input.lastPriceChecked === 'string' && input.lastPriceChecked.trim()
        ? input.lastPriceChecked.trim()
        : 'Dec 16, 2026',
    createdAt: now,
    updatedAt: now,
  };

  let nextRaw = [newProduct, ...baseProducts];
  if (explicitOrder) {
    nextRaw = setTodaysPickPosition(nextRaw, newProduct.id, explicitOrder);
  }
  const next = isTodaysPick ? enforceMaxTodaysPicks(nextRaw, newProduct.id) : nextRaw;
  await saveLocalCatalog(next);
  return next;
}

export async function updateLocalProduct(id: string, input: Partial<ProductSaveInput>): Promise<Product[]> {
  const { products: stored } = await readCurrentStoredCatalog();
  const current = stored !== null ? stored : await loadLocalCatalog();
  const idx = current.findIndex((p) => p.id === id);
  if (idx === -1) return current;

  const existing = current[idx];
  const storeOffers =
    input.storeOffers !== undefined ? parseStoreOffers(input.storeOffers) : existing.storeOffers;
  if (storeOffers.length === 0) {
    throw new Error('At least one valid store offer is required.');
  }

  const bestOffer = sortOffersPreferringPriced(storeOffers)[0];
  const hideFixedPrice =
    input.hideFixedPrice !== undefined ? Boolean(input.hideFixedPrice) : Boolean(existing.hideFixedPrice);
  const isProductOfTheDay =
    input.isProductOfTheDay !== undefined ? Boolean(input.isProductOfTheDay) : existing.isProductOfTheDay;
  const nextOrder =
    input.todaysPickOrder !== undefined
      ? normalizeTodaysPickOrder(input.todaysPickOrder)
      : existing.todaysPickOrder;
  const isTodaysPick =
    input.todaysPickOrder !== undefined
      ? Boolean(nextOrder) || Boolean(input.isTodaysPick)
      : input.isTodaysPick !== undefined
        ? Boolean(input.isTodaysPick)
        : Boolean(existing.isTodaysPick);

  const baseProducts = isProductOfTheDay
    ? current.map((p) => (p.id === id ? p : { ...p, isProductOfTheDay: false }))
    : [...current];

  const nameEn = typeof input.nameEn === 'string' && input.nameEn.trim() ? input.nameEn.trim() : existing.nameEn;
  const nameAr = typeof input.nameAr === 'string' && input.nameAr.trim() ? input.nameAr.trim() : existing.nameAr;
  const originalPriceUsd =
    input.originalPriceUsd !== undefined
      ? input.originalPriceUsd
        ? Number(input.originalPriceUsd)
        : undefined
      : existing.originalPriceUsd;

  const parsedReviewCount =
    input.reviewCount !== undefined ? Number(input.reviewCount) : existing.reviewCount;
  const reviewCount =
    Number.isFinite(parsedReviewCount) && parsedReviewCount > 0
      ? Math.round(parsedReviewCount)
      : 0;

  const updated: Product = {
    ...existing,
    nameEn,
    nameAr: nameAr || nameEn,
    slug: slugify(nameEn),
    category:
      input.category && VALID_CATEGORIES.has(input.category) ? input.category : existing.category,
    descriptionEn:
      typeof input.descriptionEn === 'string' ? input.descriptionEn.trim() : existing.descriptionEn,
    descriptionAr:
      typeof input.descriptionAr === 'string' ? input.descriptionAr.trim() : existing.descriptionAr,
    whyPickedEn:
      typeof input.whyPickedEn === 'string' ? input.whyPickedEn.trim() : existing.whyPickedEn,
    whyPickedAr:
      typeof input.whyPickedAr === 'string' ? input.whyPickedAr.trim() : existing.whyPickedAr,
    prosEn: input.prosEn !== undefined ? parseStringList(input.prosEn, 6) : existing.prosEn,
    prosAr: input.prosAr !== undefined ? parseStringList(input.prosAr, 6) : existing.prosAr,
    consEn: input.consEn !== undefined ? parseStringList(input.consEn, 6) : existing.consEn,
    consAr: input.consAr !== undefined ? parseStringList(input.consAr, 6) : existing.consAr,
    setupGuideEn:
      typeof input.setupGuideEn === 'string' ? input.setupGuideEn.trim() : existing.setupGuideEn || '',
    setupGuideAr:
      typeof input.setupGuideAr === 'string' ? input.setupGuideAr.trim() : existing.setupGuideAr || '',
    highlightsEn:
      input.highlightsEn !== undefined ? parseStringList(input.highlightsEn, 3) : existing.highlightsEn,
    highlightsAr:
      input.highlightsAr !== undefined ? parseStringList(input.highlightsAr, 3) : existing.highlightsAr,
    priceUsd: bestOffer.priceUsd,
    originalPriceUsd:
      !hideFixedPrice &&
      bestOffer.priceUsd > 0 &&
      originalPriceUsd &&
      Number.isFinite(originalPriceUsd) &&
      originalPriceUsd > bestOffer.priceUsd
        ? Number(originalPriceUsd.toFixed(2))
        : undefined,
    hideFixedPrice,
    rating:
      input.rating !== undefined
        ? Number(Math.min(5, Math.max(1, Number(input.rating))).toFixed(1))
        : existing.rating,
    reviewCount,
    storeName: bestOffer.storeName,
    affiliateUrl: bestOffer.affiliateUrl,
    storeOffers,
    cheaperAlternativeUrl:
      input.cheaperAlternativeUrl !== undefined
        ? sanitizeSafeUrl(input.cheaperAlternativeUrl, false) || undefined
        : existing.cheaperAlternativeUrl,
    premiumVersionUrl:
      input.premiumVersionUrl !== undefined
        ? sanitizeSafeUrl(input.premiumVersionUrl, false) || undefined
        : existing.premiumVersionUrl,
    expertSource:
      typeof input.expertSource === 'string'
        ? input.expertSource.trim().slice(0, 80) || undefined
        : existing.expertSource,
    expertSummaryEn:
      typeof input.expertSummaryEn === 'string'
        ? input.expertSummaryEn.trim().slice(0, 600) || undefined
        : existing.expertSummaryEn,
    expertSummaryAr:
      typeof input.expertSummaryAr === 'string'
        ? input.expertSummaryAr.trim().slice(0, 600) || undefined
        : existing.expertSummaryAr,
    expertUrl:
      input.expertUrl !== undefined
        ? sanitizeSafeUrl(input.expertUrl, false) || undefined
        : existing.expertUrl,
    imageUrl:
      input.imageUrl !== undefined ? sanitizeSafeUrl(input.imageUrl, true) : existing.imageUrl,
    videoUrl:
      input.videoUrl !== undefined
        ? sanitizeSafeUrl(input.videoUrl, true) || undefined
        : existing.videoUrl,
    isProductOfTheDay,
    isWeeklyTrend:
      input.isWeeklyTrend !== undefined ? Boolean(input.isWeeklyTrend) : existing.isWeeklyTrend,
    isEditorsChoice:
      input.isEditorsChoice !== undefined ? Boolean(input.isEditorsChoice) : existing.isEditorsChoice,
    isTodaysPick,
    todaysPickOrder: isTodaysPick ? nextOrder : undefined,
    code: input.code !== undefined ? normalizeProductCode(input.code) || undefined : existing.code,
    searchKeywords:
      input.searchKeywords !== undefined
        ? input.searchKeywords.trim()
        : existing.searchKeywords || '',
    lastPriceChecked:
      input.lastPriceChecked !== undefined
        ? input.lastPriceChecked.trim() || 'Dec 16, 2026'
        : existing.lastPriceChecked || 'Dec 16, 2026',
    updatedAt: new Date().toISOString(),
  };

  baseProducts[idx] = updated;
  let orderedProducts = baseProducts;
  if (isTodaysPick && nextOrder) {
    orderedProducts = setTodaysPickPosition(baseProducts, id, nextOrder);
  }
  const finalProducts = isTodaysPick ? enforceMaxTodaysPicks(orderedProducts, id) : orderedProducts;
  await saveLocalCatalog(finalProducts);
  return finalProducts;
}

export async function deleteLocalProduct(id: string): Promise<Product[]> {
  const { products: stored } = await readCurrentStoredCatalog();
  const current = stored !== null ? stored : await loadLocalCatalog();
  const next = current.filter((p) => p.id !== id);
  recordDeletedProductId(id);
  await saveLocalCatalog(next);
  return next;
}

export async function clearAllLocalProducts(): Promise<Product[]> {
  clearDeletedProductIds();
  await saveLocalCatalog([]);
  try {
    localStorage.setItem(LS_CLEARED_KEY, 'true');
  } catch {
    // ignore
  }
  return [];
}

export async function importLocalCatalogBackup(rawItems: Partial<Product>[]): Promise<Product[]> {
  const normalized = rawItems.map(normalizeProduct);
  clearDeletedProductIds();
  await saveLocalCatalog(normalized);
  return normalized;
}

/* ---------------- Settings ---------------- */

export function loadLocalSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SiteSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      dealEndsAt: parsed.dealEndsAt || DEFAULT_SETTINGS.dealEndsAt,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveLocalSettings(patch: Partial<SiteSettings>): SiteSettings {
  const next: SiteSettings = {
    ...loadLocalSettings(),
    gscVerificationCode:
      typeof patch.gscVerificationCode === 'string'
        ? patch.gscVerificationCode.trim()
        : loadLocalSettings().gscVerificationCode,
    siteUrl:
      typeof patch.siteUrl === 'string'
        ? sanitizeSafeUrl(patch.siteUrl, false) || patch.siteUrl.trim()
        : loadLocalSettings().siteUrl,
  };
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

/* ---------------- Customer Requests ---------------- */

export function loadLocalRequests(): CustomerRequest[] {
  try {
    const raw = localStorage.getItem(LS_REQUESTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as CustomerRequest[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalRequests(requests: CustomerRequest[]): void {
  try {
    localStorage.setItem(LS_REQUESTS_KEY, JSON.stringify(requests));
  } catch {
    // ignore
  }
}

export function toPublicFulfilledRequests(requests: CustomerRequest[]): PublicFulfilledRequest[] {
  return requests
    .filter((r) => r.status === 'fulfilled' && r.foundPriceUsd && r.foundStoreName && r.foundAffiliateUrl)
    .map((r) => ({
      id: r.id,
      requesterFirstName: r.name.trim().split(/\s+/)[0] || 'Shopper',
      productQuery: r.productQuery,
      budgetUsd: r.budgetUsd,
      foundPriceUsd: r.foundPriceUsd!,
      foundStoreName: r.foundStoreName!,
      foundAffiliateUrl: r.foundAffiliateUrl!,
      fulfilledAt: r.fulfilledAt || r.createdAt,
    }));
}

export function submitLocalCustomerRequest(input: {
  name: string;
  email: string;
  productQuery: string;
  budgetUsd: number;
}): { ok: true; request: CustomerRequest } | { ok: false; error: string } {
  const name = input.name.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase().slice(0, 120);
  const productQuery = input.productQuery.trim().slice(0, 160);
  const budgetUsd = Number(input.budgetUsd);

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !productQuery || !Number.isFinite(budgetUsd) || budgetUsd <= 0) {
    return {
      ok: false,
      error: 'Please enter a valid name, email, product query, and budget.',
    };
  }

  const reqItem: CustomerRequest = {
    id: `req-${crypto.randomUUID().slice(0, 8)}`,
    name,
    email,
    productQuery,
    budgetUsd: Number(budgetUsd.toFixed(2)),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const next = [reqItem, ...loadLocalRequests()];
  saveLocalRequests(next);
  return { ok: true, request: reqItem };
}

export function fulfillLocalCustomerRequest(
  id: string,
  foundPriceUsd: number,
  foundStoreName: StoreName,
  foundAffiliateUrl: string
): { requests: CustomerRequest[]; fulfilledRequests: PublicFulfilledRequest[] } {
  const safeUrl = sanitizeSafeUrl(foundAffiliateUrl, false);
  if (!Number.isFinite(foundPriceUsd) || foundPriceUsd <= 0 || !VALID_STORES.has(foundStoreName) || !safeUrl) {
    throw new Error('Please provide a valid found price, global store, and https:// affiliate URL.');
  }

  const current = loadLocalRequests();
  const next = current.map((r) =>
    r.id === id
      ? {
          ...r,
          status: 'fulfilled' as const,
          foundPriceUsd: Number(foundPriceUsd.toFixed(2)),
          foundStoreName,
          foundAffiliateUrl: safeUrl,
          fulfilledAt: new Date().toISOString(),
        }
      : r
  );
  saveLocalRequests(next);
  return {
    requests: next,
    fulfilledRequests: toPublicFulfilledRequests(next),
  };
}

export function deleteLocalCustomerRequest(id: string): {
  requests: CustomerRequest[];
  fulfilledRequests: PublicFulfilledRequest[];
} {
  const next = loadLocalRequests().filter((r) => r.id !== id);
  saveLocalRequests(next);
  return {
    requests: next,
    fulfilledRequests: toPublicFulfilledRequests(next),
  };
}

/* ---------------- Newsletter Subscribers ---------------- */

export function loadLocalSubscribers(): NewsletterSubscriber[] {
  try {
    const raw = localStorage.getItem(LS_NEWSLETTER_KEY);
    const parsed = raw ? (JSON.parse(raw) as NewsletterSubscriber[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalSubscribers(subs: NewsletterSubscriber[]): void {
  try {
    localStorage.setItem(LS_NEWSLETTER_KEY, JSON.stringify(subs));
  } catch {
    // ignore
  }
}

export function subscribeLocalNewsletter(
  emailRaw: string,
  lang: Language
): { ok: true; alreadySubscribed: boolean; subscriber: NewsletterSubscriber } | { ok: false; error: string } {
  const email = emailRaw.trim().toLowerCase().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const current = loadLocalSubscribers();
  const existing = current.find((s) => s.email === email);
  if (existing) {
    return { ok: true, alreadySubscribed: true, subscriber: existing };
  }

  const subscriber: NewsletterSubscriber = {
    id: `sub-${crypto.randomUUID().slice(0, 8)}`,
    email,
    lang: lang === 'ar' ? 'ar' : 'en',
    createdAt: new Date().toISOString(),
  };

  saveLocalSubscribers([subscriber, ...current]);
  return { ok: true, alreadySubscribed: false, subscriber };
}

export function deleteLocalSubscriber(id: string): NewsletterSubscriber[] {
  const next = loadLocalSubscribers().filter((s) => s.id !== id);
  saveLocalSubscribers(next);
  return next;
}

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const WEB3FORMS_ACCESS_KEY = 'f4643a45-9cea-4524-85bd-b4f125911fec';

export async function submitToWeb3Forms(
  fields: Record<string, string | number>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const response = await fetch(WEB3FORMS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        access_key: WEB3FORMS_ACCESS_KEY,
        ...fields,
      }),
    });

    const data = (await response.json().catch(() => null)) as
      | { success?: boolean; message?: string }
      | null;

    if (!response.ok || !data?.success) {
      return {
        ok: false,
        error: data?.message || 'Submission failed. Please try again.',
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Network error. Please check your connection and try again.',
    };
  }
}

/* ---------------- Privacy-Friendly Local Analytics (Clicks & UTM Sources) ---------------- */

function createEmptyAnalytics(): LocalAnalyticsData {
  return {
    totalOutboundClicks: 0,
    totalDetailOpens: 0,
    utmSources: {},
    storeBreakdown: {},
    products: {},
    updatedAt: new Date().toISOString(),
  };
}

export function loadLocalAnalytics(): LocalAnalyticsData {
  try {
    const raw = localStorage.getItem(LS_ANALYTICS_KEY);
    if (!raw) return createEmptyAnalytics();
    const parsed = JSON.parse(raw) as Partial<LocalAnalyticsData>;
    return {
      totalOutboundClicks: Number(parsed.totalOutboundClicks) || 0,
      totalDetailOpens: Number(parsed.totalDetailOpens) || 0,
      utmSources:
        parsed.utmSources && typeof parsed.utmSources === 'object' ? parsed.utmSources : {},
      storeBreakdown:
        parsed.storeBreakdown && typeof parsed.storeBreakdown === 'object'
          ? parsed.storeBreakdown
          : {},
      products:
        parsed.products && typeof parsed.products === 'object' ? parsed.products : {},
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return createEmptyAnalytics();
  }
}

function saveLocalAnalytics(data: LocalAnalyticsData): void {
  try {
    localStorage.setItem(LS_ANALYTICS_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function captureIncomingUtmSource(): void {
  if (typeof window === 'undefined') return;
  try {
    const params = new URLSearchParams(window.location.search);
    const rawSource = params.get('utm_source')?.trim().toLowerCase();
    if (!rawSource) return;

    const cleanSource = rawSource.replace(/[^a-z0-9_-]/g, '').slice(0, 40);
    if (!cleanSource) return;

    const sessionKey = `novapicks_utm_recorded:${cleanSource}`;
    if (window.sessionStorage.getItem(sessionKey) === '1') return;
    window.sessionStorage.setItem(sessionKey, '1');

    const data = loadLocalAnalytics();
    data.utmSources[cleanSource] = (data.utmSources[cleanSource] || 0) + 1;
    data.updatedAt = new Date().toISOString();
    saveLocalAnalytics(data);
  } catch {
    // ignore storage errors
  }
}

export function recordLocalProductOpen(product: Product): void {
  const data = loadLocalAnalytics();
  const now = new Date().toISOString();
  const existing = data.products[product.id] || {
    productId: product.id,
    nameEn: product.nameEn,
    nameAr: product.nameAr,
    detailOpens: 0,
    outboundClicks: 0,
    storeClicks: {},
    lastEventAt: now,
  };

  existing.nameEn = product.nameEn;
  existing.nameAr = product.nameAr;
  existing.detailOpens += 1;
  existing.lastEventAt = now;

  data.totalDetailOpens += 1;
  data.products[product.id] = existing;
  data.updatedAt = now;
  saveLocalAnalytics(data);
}

export function recordLocalOutboundClick(product: Product, storeName: StoreName): void {
  const data = loadLocalAnalytics();
  const now = new Date().toISOString();
  const existing = data.products[product.id] || {
    productId: product.id,
    nameEn: product.nameEn,
    nameAr: product.nameAr,
    detailOpens: 0,
    outboundClicks: 0,
    storeClicks: {},
    lastEventAt: now,
  };

  existing.nameEn = product.nameEn;
  existing.nameAr = product.nameAr;
  existing.outboundClicks += 1;
  existing.storeClicks[storeName] = (existing.storeClicks[storeName] || 0) + 1;
  existing.lastEventAt = now;

  data.totalOutboundClicks += 1;
  data.storeBreakdown[storeName] = (data.storeBreakdown[storeName] || 0) + 1;
  data.products[product.id] = existing;
  data.updatedAt = now;
  saveLocalAnalytics(data);
}

export function resetLocalAnalytics(): LocalAnalyticsData {
  const fresh = createEmptyAnalytics();
  saveLocalAnalytics(fresh);
  return fresh;
}

/* ---------------- Persistent Local Owner Auth ---------------- */

function fallbackHashString(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

async function hashWithSalt(password: string, salt: string): Promise<string> {
  const payload = `novapicks:${salt}:${password}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const data = new TextEncoder().encode(payload);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback if crypto.subtle is blocked
  }
  return `fb-${fallbackHashString(payload)}`;
}

export function isLocalAdminConfigured(): boolean {
  try {
    return Boolean(localStorage.getItem(LS_ADMIN_PASS_KEY));
  } catch {
    return false;
  }
}

export function isLocalAdminUnlocked(): boolean {
  try {
    return localStorage.getItem(LS_ADMIN_SESSION_KEY) === 'unlocked';
  } catch {
    return false;
  }
}

export function lockLocalAdminSession(): void {
  try {
    localStorage.removeItem(LS_ADMIN_SESSION_KEY);
  } catch {
    // ignore
  }
}

export async function setupLocalAdminPassword(password: string): Promise<void> {
  const salt =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 12)
      : Date.now().toString(36);
  const hash = await hashWithSalt(password, salt);
  localStorage.setItem(LS_ADMIN_PASS_KEY, JSON.stringify({ salt, hash }));
  localStorage.setItem(LS_ADMIN_SESSION_KEY, 'unlocked');
}

export async function verifyLocalAdminPassword(password: string): Promise<boolean> {
  try {
    const raw = localStorage.getItem(LS_ADMIN_PASS_KEY);
    if (!raw) {
      // No saved password yet -> allow setting it immediately and unlocking
      await setupLocalAdminPassword(password);
      return true;
    }
    const stored = JSON.parse(raw) as { salt?: string; hash?: string };
    if (!stored.salt || !stored.hash) {
      await setupLocalAdminPassword(password);
      return true;
    }
    const candidate = await hashWithSalt(password, stored.salt);
    if (candidate === stored.hash) {
      localStorage.setItem(LS_ADMIN_SESSION_KEY, 'unlocked');
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/* ---------------- Local Image Compression Helper ---------------- */

export async function compressImageToDataUrl(file: File): Promise<string> {
  const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
  if (!allowed.has(file.type)) {
    throw new Error('Unsupported image type. Please use JPG, PNG, WebP, or GIF.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/gif') {
    return rawDataUrl;
  }

  // Compress uploaded photos via HTML5 Canvas (max width 800px, quality 0.75 WebP/JPEG)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Invalid image data'));
      image.src = rawDataUrl;
    });

    const MAX_WIDTH = 800;
    const scale = img.width > MAX_WIDTH ? MAX_WIDTH / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawDataUrl;
    ctx.drawImage(img, 0, 0, width, height);

    const compressed = canvas.toDataURL('image/webp', 0.75);
    if (compressed.startsWith('data:image/webp')) {
      return compressed;
    }
    return canvas.toDataURL('image/jpeg', 0.75);
  } catch {
    return rawDataUrl;
  }
}
