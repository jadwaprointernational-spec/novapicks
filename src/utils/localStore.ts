import { DEFAULT_SETTINGS, SEED_PRODUCTS } from '../data/seedCatalog';
import {
  GLOBAL_STORES,
  type CategoryId,
  type CustomerRequest,
  type Language,
  type Product,
  type PublicFulfilledRequest,
  type SiteSettings,
  type StoreName,
  type StoreOffer,
  type NewsletterSubscriber,
} from '../types/store.ts';
import { ensureProductSeo } from './seo.ts';

const DB_NAME = 'novapicks_db_v1';
const DB_VERSION = 1;
const STORE_KV = 'kv_store';

const PRODUCTS_KEY = 'novapicks_products_v2';
const REQUESTS_KEY = 'novapicks_requests_v1';
const PUBLIC_REQUESTS_KEY = 'novapicks_public_requests_v1';
const SETTINGS_KEY = 'novapicks_settings_v2';
const SUBSCRIBERS_KEY = 'novapicks_subscribers_v1';
const WISHLIST_KEY = 'novapicks_wishlist_v1';
const RECENT_KEY = 'novapicks_recent_v1';
const LANGUAGE_KEY = 'novapicks_lang_v1';
const ADMIN_SESSION_KEY = 'novapicks_admin_session_v1';

const DEFAULT_ADMIN_PASSWORD =
  (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined)?.trim() || 'NovaPicks@2026';

let isInitialized = false;
let initPromise: Promise<void> | null = null;
const memoryCache = new Map<string, string>();
let dbInstance: IDBDatabase | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbInstance) return Promise.resolve(dbInstance);
  return new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      request.onsuccess = () => {
        dbInstance = request.result;
        resolve(dbInstance);
      };
      request.onerror = () => reject(request.error);
    } catch (err) {
      reject(err);
    }
  });
}

async function idbGet(key: string): Promise<string | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const store = tx.objectStore(STORE_KV);
      const req = store.get(key);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbSet(key: string, value: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      const store = tx.objectStore(STORE_KV);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Fallback handled by memoryCache & localStorage
  }
}

async function idbGetAllEntries(): Promise<Array<[string, string]>> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const store = tx.objectStore(STORE_KV);
      const keysReq = store.getAllKeys();
      keysReq.onsuccess = async () => {
        const keys = (keysReq.result || []).map(String);
        const entries: Array<[string, string]> = [];
        for (const k of keys) {
          const val = await idbGet(k);
          if (val !== null) entries.push([k, val]);
        }
        resolve(entries);
      };
      keysReq.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

function writeStorageItem(key: string, value: string): void {
  memoryCache.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore QuotaExceededError on localStorage since IndexedDB stores the full payload
  }
  void idbSet(key, value);
}

function readStorageItem(key: string): string | null {
  if (memoryCache.has(key)) {
    return memoryCache.get(key) ?? null;
  }
  try {
    const lsVal = localStorage.getItem(key);
    if (lsVal !== null) {
      memoryCache.set(key, lsVal);
      return lsVal;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export async function initStorage(): Promise<void> {
  if (isInitialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const keysToHydrate = [
      PRODUCTS_KEY,
      REQUESTS_KEY,
      PUBLIC_REQUESTS_KEY,
      SETTINGS_KEY,
      SUBSCRIBERS_KEY,
      WISHLIST_KEY,
      RECENT_KEY,
      LANGUAGE_KEY,
      ADMIN_SESSION_KEY,
    ];

    // 1. Load existing keys from IndexedDB into memoryCache
    const idbEntries = await idbGetAllEntries();
    for (const [k, v] of idbEntries) {
      memoryCache.set(k, v);
    }

    // 2. Migrate any legacy localStorage keys not yet in IndexedDB
    for (const key of keysToHydrate) {
      if (!memoryCache.has(key)) {
        try {
          const legacyVal = localStorage.getItem(key);
          if (legacyVal !== null) {
            memoryCache.set(key, legacyVal);
            await idbSet(key, legacyVal);
          }
        } catch {
          // Ignore localStorage access errors
        }
      }
    }

    // 3. Auto-load the published catalog backup for new visitors if products are empty
    const existingProductsRaw = memoryCache.get(PRODUCTS_KEY);
    let hasValidProducts = false;
    if (existingProductsRaw) {
      try {
        const parsed = JSON.parse(existingProductsRaw);
        if (Array.isArray(parsed) && parsed.length > 20) {
          hasValidProducts = true;
        }
      } catch {
        hasValidProducts = false;
      }
    }

    if (!hasValidProducts) {
      try {
        const response = await fetch('/novapicks-backup-2026-12-06.json', { cache: 'no-cache' });
        if (response.ok) {
          const backupText = await response.text();
          importBackupJson(backupText);
        }
      } catch {
        // Fallback to SEED_PRODUCTS if offline or file unavailable
      }
    }

    isInitialized = true;
  })();

  return initPromise;
}

export async function compressImageFile(
  file: File,
  maxWidth = 900,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Failed to read image file'));
        return;
      }
      if (file.type === 'image/svg+xml') {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/webp', quality);
          if (compressed && compressed.startsWith('data:image/')) {
            resolve(compressed);
          } else {
            resolve(canvas.toDataURL('image/jpeg', quality));
          }
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export async function getStorageStats(): Promise<{
  productCount: number;
  estimatedSizeKb: number;
  storageEngine: 'IndexedDB';
}> {
  const products = getProducts();
  const raw = readStorageItem(PRODUCTS_KEY) || '';
  const bytes = new Blob([raw]).size;
  return {
    productCount: products.length,
    estimatedSizeKb: Math.round(bytes / 1024),
    storageEngine: 'IndexedDB',
  };
}

const VALID_CATEGORIES: CategoryId[] = [
  'smart-home',
  'kitchen',
  'travel',
  'smartphone',
  'gardening',
  'pets',
];

function createEmptyOffers(): Record<StoreName, StoreOffer> {
  return {
    Amazon: { priceUsd: 0, url: '', inStock: false, shippingNoteEn: '', shippingNoteAr: '' },
    eBay: { priceUsd: 0, url: '', inStock: false, shippingNoteEn: '', shippingNoteAr: '' },
    AliExpress: { priceUsd: 0, url: '', inStock: false, shippingNoteEn: '', shippingNoteAr: '' },
    Temu: { priceUsd: 0, url: '', inStock: false, shippingNoteEn: '', shippingNoteAr: '' },
    Walmart: { priceUsd: 0, url: '', inStock: false, shippingNoteEn: '', shippingNoteAr: '' },
  };
}

function normalizeProduct(raw: Partial<Product>, index = 0): Product {
  const baseOffers = createEmptyOffers();
  if (raw.offers && typeof raw.offers === 'object') {
    for (const store of GLOBAL_STORES) {
      const incoming = raw.offers[store];
      if (incoming) {
        baseOffers[store] = {
          priceUsd: Number(incoming.priceUsd) || 0,
          url: typeof incoming.url === 'string' ? incoming.url : '',
          inStock: Boolean(incoming.inStock && (Number(incoming.priceUsd) || 0) > 0),
          shippingNoteEn: incoming.shippingNoteEn || '',
          shippingNoteAr: incoming.shippingNoteAr || '',
          badgeEn: incoming.badgeEn,
          badgeAr: incoming.badgeAr,
        };
      }
    }
  }

  const category: CategoryId = VALID_CATEGORIES.includes(raw.category as CategoryId)
    ? (raw.category as CategoryId)
    : 'smart-home';

  const normalized: Product = {
    id: raw.id || `prod-${Date.now()}-${index}`,
    slug: raw.slug || '',
    seoTitleEn: raw.seoTitleEn || '',
    seoTitleAr: raw.seoTitleAr || '',
    metaDescriptionEn: raw.metaDescriptionEn || '',
    metaDescriptionAr: raw.metaDescriptionAr || '',
    seoKeywordsEn: Array.isArray(raw.seoKeywordsEn) ? raw.seoKeywordsEn : [],
    seoKeywordsAr: Array.isArray(raw.seoKeywordsAr) ? raw.seoKeywordsAr : [],
    nameEn: raw.nameEn || 'Untitled Product',
    nameAr: raw.nameAr || raw.nameEn || 'منتج بدون اسم',
        category,
    imageUrl: raw.imageUrl || '',
    galleryUrls: Array.isArray(raw.galleryUrls) ? raw.galleryUrls : [],
    videoUrl: typeof raw.videoUrl === 'string' ? raw.videoUrl : '',
    rating: Number(raw.rating) || 4.7,
    reviewCount: Number(raw.reviewCount) || 120,
    originalPriceUsd: Number(raw.originalPriceUsd) || 0,
    isFeatured: Boolean(raw.isFeatured),
    isProductOfDay: Boolean(raw.isProductOfDay),
    isEditorChoice: Boolean(raw.isEditorChoice),
    badgeTextEn: raw.badgeTextEn || '',
    badgeTextAr: raw.badgeTextAr || '',
    descriptionEn: raw.descriptionEn || '',
    descriptionAr: raw.descriptionAr || '',
    whyPickedEn: raw.whyPickedEn || '',
    whyPickedAr: raw.whyPickedAr || '',
    prosEn: Array.isArray(raw.prosEn) ? raw.prosEn : [],
    prosAr: Array.isArray(raw.prosAr) ? raw.prosAr : [],
    consEn: Array.isArray(raw.consEn) ? raw.consEn : [],
    consAr: Array.isArray(raw.consAr) ? raw.consAr : [],
    setupGuideEn: raw.setupGuideEn || '',
    setupGuideAr: raw.setupGuideAr || '',
    expertReview: raw.expertReview
      ? {
          source: raw.expertReview.source || 'NovaPicks Lab',
          summaryEn: raw.expertReview.summaryEn || '',
          summaryAr: raw.expertReview.summaryAr || '',
          url: raw.expertReview.url || '',
        }
      : undefined,
    offers: baseOffers,
    createdAt: raw.createdAt || new Date().toISOString(),
  };

  return ensureProductSeo(normalized);
}

export function getProducts(): Product[] {
  try {
    const raw = readStorageItem(PRODUCTS_KEY);
    if (!raw) {
      const seeded = SEED_PRODUCTS.map((p, idx) => normalizeProduct(p, idx));
      saveProducts(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = SEED_PRODUCTS.map((p, idx) => normalizeProduct(p, idx));
      saveProducts(seeded);
      return seeded;
    }
    return parsed.map((p, idx) => normalizeProduct(p, idx));
  } catch {
    return SEED_PRODUCTS.map((p, idx) => normalizeProduct(p, idx));
  }
}

export function saveProducts(products: Product[]): void {
  const normalized = products.map((p, idx) => normalizeProduct(p, idx));
  writeStorageItem(PRODUCTS_KEY, JSON.stringify(normalized));
  window.dispatchEvent(new Event('novapicks-storage-updated'));
}

export function addOrUpdateProduct(product: Product): Product[] {
  const current = getProducts();
  const normalized = normalizeProduct(product);

  const updatedList = normalized.isProductOfDay
    ? current.map((p) => ({ ...p, isProductOfDay: false }))
    : [...current];

  const existingIndex = updatedList.findIndex((p) => p.id === normalized.id);
  if (existingIndex >= 0) {
    updatedList[existingIndex] = normalized;
  } else {
    updatedList.unshift(normalized);
  }

  saveProducts(updatedList);
  return updatedList;
}

export function deleteProduct(productId: string): Product[] {
  const filtered = getProducts().filter((p) => p.id !== productId);
  saveProducts(filtered);
  return filtered;
}

export function resetCatalogToDefault(): Product[] {
  const seeded = SEED_PRODUCTS.map((p, idx) => normalizeProduct(p, idx));
  saveProducts(seeded);
  return seeded;
}

export function getSettings(): SiteSettings {
  try {
    const raw = readStorageItem(SETTINGS_KEY);
    if (!raw) {
      writeStorageItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      affiliateTags: {
        ...DEFAULT_SETTINGS.affiliateTags,
        ...(parsed.affiliateTags || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: SiteSettings): void {
  writeStorageItem(SETTINGS_KEY, JSON.stringify(settings));
  window.dispatchEvent(new Event('novapicks-storage-updated'));
}

export function getCustomerRequests(): CustomerRequest[] {
  try {
    const raw = readStorageItem(REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addCustomerRequest(
  req: Omit<CustomerRequest, 'id' | 'createdAt' | 'status'>
): CustomerRequest {
  const current = getCustomerRequests();
  const newItem: CustomerRequest = {
    ...req,
    id: `req-${Date.now()}`,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };
  current.unshift(newItem);
  writeStorageItem(REQUESTS_KEY, JSON.stringify(current));
  window.dispatchEvent(new Event('novapicks-storage-updated'));
  return newItem;
}

export function updateCustomerRequestStatus(
  id: string,
  status: CustomerRequest['status']
): CustomerRequest[] {
  const updated = getCustomerRequests().map((r) => (r.id === id ? { ...r, status } : r));
  writeStorageItem(REQUESTS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('novapicks-storage-updated'));
  return updated;
}

export function deleteCustomerRequest(id: string): CustomerRequest[] {
  const filtered = getCustomerRequests().filter((r) => r.id !== id);
  writeStorageItem(REQUESTS_KEY, JSON.stringify(filtered));
  window.dispatchEvent(new Event('novapicks-storage-updated'));
  return filtered;
}

export function getPublicFulfilledRequests(): PublicFulfilledRequest[] {
  try {
    const raw = readStorageItem(PUBLIC_REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addPublicFulfilledRequest(
  item: Omit<PublicFulfilledRequest, 'id' | 'fulfilledAt'>
): PublicFulfilledRequest[] {
  const current = getPublicFulfilledRequests();
  const newEntry: PublicFulfilledRequest = {
    ...item,
    id: `pub-req-${Date.now()}`,
    fulfilledAt: new Date().toISOString(),
  };
  current.unshift(newEntry);
  writeStorageItem(PUBLIC_REQUESTS_KEY, JSON.stringify(current));
  window.dispatchEvent(new Event('novapicks-storage-updated'));
  return current;
}

export function deletePublicFulfilledRequest(id: string): PublicFulfilledRequest[] {
  const filtered = getPublicFulfilledRequests().filter((item) => item.id !== id);
  writeStorageItem(PUBLIC_REQUESTS_KEY, JSON.stringify(filtered));
  window.dispatchEvent(new Event('novapicks-storage-updated'));
  return filtered;
}

export function getWishlist(): string[] {
  try {
    const raw = readStorageItem(WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleWishlist(productId: string): string[] {
  const current = getWishlist();
  const exists = current.includes(productId);
  const updated = exists ? current.filter((id) => id !== productId) : [productId, ...current];
  writeStorageItem(WISHLIST_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('novapicks-storage-updated'));
  return updated;
}

export function getRecentlyViewed(): string[] {
  try {
    const raw = readStorageItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(productId: string): string[] {
  const current = getRecentlyViewed().filter((id) => id !== productId);
  const updated = [productId, ...current].slice(0, 8);
  writeStorageItem(RECENT_KEY, JSON.stringify(updated));
  return updated;
}

export function getSubscribers(): NewsletterSubscriber[] {
  try {
    const raw = readStorageItem(SUBSCRIBERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addSubscriber(
  email: string,
  preferredCategory: CategoryId | 'all' = 'all'
): NewsletterSubscriber[] {
  const cleanEmail = email.trim().toLowerCase();
  const current = getSubscribers();
  if (current.some((s) => s.email === cleanEmail)) {
    return current;
  }
  const updated: NewsletterSubscriber[] = [
    {
      id: `sub-${Date.now()}`,
      email: cleanEmail,
      preferredCategory,
      subscribedAt: new Date().toISOString(),
    },
    ...current,
  ];
  writeStorageItem(SUBSCRIBERS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('novapicks-storage-updated'));
  return updated;
}

export function getStoredLanguage(): Language {
  const saved = readStorageItem(LANGUAGE_KEY);
  return saved === 'ar' ? 'ar' : 'en';
}

export function setStoredLanguage(lang: Language): void {
  writeStorageItem(LANGUAGE_KEY, lang);
}

export function verifyAdminPassword(password: string): boolean {
  const settings = getSettings();
  const activePassword = settings.adminPassword?.trim() || DEFAULT_ADMIN_PASSWORD;
  return password.trim() === activePassword;
}

export function isAdminAuthenticated(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAdminAuthenticated(value: boolean): void {
  try {
    if (value) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } else {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

export function buildAffiliateUrl(
  store: StoreName,
  rawUrl: string,
  productNameEn: string,
  settings: SiteSettings
): string {
  const trimmed = rawUrl.trim();
  const tag = settings.affiliateTags[store]?.trim();

  if (trimmed) {
    try {
      const parsed = new URL(trimmed);
      if (tag) {
        if (store === 'Amazon' && !parsed.searchParams.has('tag')) {
          parsed.searchParams.set('tag', tag);
        } else if (store === 'eBay' && !parsed.searchParams.has('campid')) {
          parsed.searchParams.set('campid', tag);
        } else if (store === 'AliExpress' && !parsed.searchParams.has('aff_fcid')) {
          parsed.searchParams.set('aff_fcid', tag);

        } else if (store === 'Temu' && !parsed.searchParams.has('_x_sessn_id')) {
          parsed.searchParams.set('refer_page_name', tag);
        } else if (store === 'Walmart' && !parsed.searchParams.has('athbdg')) {
          parsed.searchParams.set('wmlspartner', tag);
        }
      }
      return parsed.toString();
    } catch {
      return trimmed;
    }
  }

  const query = encodeURIComponent(productNameEn);
  switch (store) {
    case 'Amazon':
      return `https://www.amazon.com/s?k=${query}${tag ? `&tag=${encodeURIComponent(tag)}` : ''}`;
    case 'eBay':
      return `https://www.ebay.com/sch/i.html?_nkw=${query}${tag ? `&campid=${encodeURIComponent(tag)}` : ''}`;
    case 'AliExpress':
      return `https://www.aliexpress.com/wholesale?SearchText=${query}${tag ? `&aff_fcid=${encodeURIComponent(tag)}` : ''}`;
    case 'Temu':
      return `https://www.temu.com/search_result.html?search_key=${query}`;
    case 'Walmart':
      return `https://www.walmart.com/search?q=${query}`;
  }
}

export function exportBackupJson(): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    version: '2.1',
    products: getProducts(),
    settings: getSettings(),
    requests: getCustomerRequests(),
    publicFulfilledRequests: getPublicFulfilledRequests(),
    subscribers: getSubscribers(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importBackupJson(jsonText: string): {
  ok: boolean;
  message: string;
} {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, message: 'Invalid JSON structure.' };
    }
    if (Array.isArray(parsed.products) && parsed.products.length > 0) {
      saveProducts(parsed.products);
    }
    if (parsed.settings && typeof parsed.settings === 'object') {
      saveSettings({
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
      });
    }
    if (Array.isArray(parsed.requests)) {
      writeStorageItem(REQUESTS_KEY, JSON.stringify(parsed.requests));
    }
    if (Array.isArray(parsed.publicFulfilledRequests)) {
      writeStorageItem(PUBLIC_REQUESTS_KEY, JSON.stringify(parsed.publicFulfilledRequests));
    }
    if (Array.isArray(parsed.subscribers)) {
      writeStorageItem(SUBSCRIBERS_KEY, JSON.stringify(parsed.subscribers));
    }
    window.dispatchEvent(new Event('novapicks-storage-updated'));
    return { ok: true, message: 'Backup restored successfully.' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Failed to parse backup file.',
    };
  }
}
