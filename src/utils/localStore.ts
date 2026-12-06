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
        if (Array.isArray(parsed) && parsed.length > 0) {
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
