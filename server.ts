import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_SETTINGS, SEED_PRODUCTS } from './src/data/seedCatalog.ts';
import type {
  CategoryId,
  CustomerRequest,
  Language,
  NewsletterSubscriber,
  Product,
  PublicFulfilledRequest,
  SiteSettings,
  StoreName,
  StoreOffer,
} from './src/types/store.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

interface AdminAuthRecord {
  salt: string;
  hash: string;
}

interface PersistedStore {
  hasInitializedCatalog: boolean;
  products: Product[];
  customerRequests: CustomerRequest[];
  newsletterSubscribers: NewsletterSubscriber[];
  settings: SiteSettings;
  adminAuth: AdminAuthRecord | null;
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const VALID_CATEGORIES = new Set<CategoryId>([
  'smart-home',
  'kitchen',
  'gardening',
  'travel',
  'smartphone',
]);

const VALID_STORES = new Set<StoreName>([
  'Amazon',
  'eBay',
  'AliExpress',
  'Temu',
  'Walmart',
]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function normalizeProduct(p: Partial<Product>): Product {
  const seedMatch = p.id ? SEED_PRODUCTS.find((s) => s.id === p.id) : undefined;

  const rawOffers: StoreOffer[] =
    Array.isArray(p.storeOffers) && p.storeOffers.length > 0
      ? p.storeOffers.filter((o) => VALID_STORES.has(o.storeName))
      : seedMatch?.storeOffers && seedMatch.storeOffers.length > 0
        ? seedMatch.storeOffers
        : p.storeName && VALID_STORES.has(p.storeName) && p.priceUsd && p.affiliateUrl
          ? [{ storeName: p.storeName, priceUsd: p.priceUsd, affiliateUrl: p.affiliateUrl }]
          : [];

  const offers =
    rawOffers.length > 0
      ? rawOffers
      : seedMatch?.storeOffers || [];

  const sorted = [...offers].sort((a, b) => a.priceUsd - b.priceUsd);
  const best = sorted[0];

  return {
    id: p.id || `np-${crypto.randomUUID().slice(0, 8)}`,
    slug: p.slug || 'novapicks-item',
    nameEn: p.nameEn || 'NovaPicks Curated Product',
    nameAr: p.nameAr || p.nameEn || 'منتج مختار من نوفا بيكس',
    category: VALID_CATEGORIES.has(p.category as CategoryId)
      ? (p.category as CategoryId)
      : 'smart-home',
    descriptionEn: p.descriptionEn || '',
    descriptionAr: p.descriptionAr || '',
    whyPickedEn: p.whyPickedEn || seedMatch?.whyPickedEn || p.descriptionEn || '',
    whyPickedAr: p.whyPickedAr || seedMatch?.whyPickedAr || p.descriptionAr || '',
    prosEn:
      Array.isArray(p.prosEn) && p.prosEn.length > 0
        ? p.prosEn
        : seedMatch?.prosEn || p.highlightsEn || [],
    prosAr:
      Array.isArray(p.prosAr) && p.prosAr.length > 0
        ? p.prosAr
        : seedMatch?.prosAr || p.highlightsAr || [],
    consEn:
      Array.isArray(p.consEn) && p.consEn.length > 0
        ? p.consEn
        : seedMatch?.consEn || [],
    consAr:
      Array.isArray(p.consAr) && p.consAr.length > 0
        ? p.consAr
        : seedMatch?.consAr || [],
    setupGuideEn:
      typeof p.setupGuideEn === 'string'
        ? p.setupGuideEn
        : seedMatch?.setupGuideEn || '',
    setupGuideAr:
      typeof p.setupGuideAr === 'string'
        ? p.setupGuideAr
        : seedMatch?.setupGuideAr || '',
    highlightsEn: Array.isArray(p.highlightsEn) ? p.highlightsEn : [],
    highlightsAr: Array.isArray(p.highlightsAr) ? p.highlightsAr : [],
    priceUsd: best ? best.priceUsd : Number(p.priceUsd) || 49,
    originalPriceUsd: p.originalPriceUsd,
    rating: Number(p.rating) || 4.8,
    reviewCount: Number(p.reviewCount) || 120,
    storeName: best ? best.storeName : (p.storeName as StoreName) || 'Amazon',
    affiliateUrl: best ? best.affiliateUrl : p.affiliateUrl || 'https://www.amazon.com',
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
    imageUrl: p.imageUrl || '',
    videoUrl: p.videoUrl,
    illustrationKey: p.illustrationKey,
    isProductOfTheDay: Boolean(p.isProductOfTheDay),
    isWeeklyTrend: Boolean(p.isWeeklyTrend),
    isEditorsChoice: Boolean(p.isEditorsChoice),
    createdAt: p.createdAt || new Date().toISOString(),
    updatedAt: p.updatedAt || new Date().toISOString(),
  };
}

function readStore(): PersistedStore {
  ensureDirs();
  if (!fs.existsSync(STORE_FILE)) {
    const initial: PersistedStore = {
      hasInitializedCatalog: true,
      products: SEED_PRODUCTS,
      customerRequests: [],
      newsletterSubscribers: [],
      settings: {
        ...DEFAULT_SETTINGS,
        siteUrl: process.env.APP_URL || '',
      },
      adminAuth: null,
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    const initialized = Boolean(parsed.hasInitializedCatalog) || Array.isArray(parsed.products);
    const rawProducts = Array.isArray(parsed.products)
      ? parsed.products
      : initialized
        ? []
        : SEED_PRODUCTS;
    return {
      hasInitializedCatalog: initialized,
      products: rawProducts.map(normalizeProduct),
      customerRequests: Array.isArray(parsed.customerRequests) ? parsed.customerRequests : [],
      newsletterSubscribers: Array.isArray(parsed.newsletterSubscribers)
        ? parsed.newsletterSubscribers
        : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
      adminAuth: parsed.adminAuth ?? null,
    };
  } catch {
    return {
      hasInitializedCatalog: true,
      products: [],
      customerRequests: [],
      newsletterSubscribers: [],
      settings: DEFAULT_SETTINGS,
      adminAuth: null,
    };
  }
}

function toPublicFulfilledRequests(requests: CustomerRequest[]): PublicFulfilledRequest[] {
  return requests
    .filter(
      (r) =>
        r.status === 'fulfilled' &&
        typeof r.foundPriceUsd === 'number' &&
        r.foundStoreName &&
        r.foundAffiliateUrl
    )
    .map((r) => ({
      id: r.id,
      requesterFirstName: r.name.trim().split(/\s+/)[0] || 'Shopper',
      productQuery: r.productQuery,
      budgetUsd: r.budgetUsd,
      foundPriceUsd: Number(r.foundPriceUsd),
      foundStoreName: r.foundStoreName as StoreName,
      foundAffiliateUrl: r.foundAffiliateUrl as string,
      fulfilledAt: r.fulfilledAt || r.createdAt,
    }))
    .sort((a, b) => Date.parse(b.fulfilledAt) - Date.parse(a.fulfilledAt));
}

function writeStore(data: PersistedStore): void {
  ensureDirs();
  const tempFile = path.resolve(DATA_DIR, `store.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempFile, STORE_FILE);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function hashPassword(password: string, salt?: string): AdminAuthRecord {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPassword(password: string, record: AdminAuthRecord): boolean {
  const candidate = crypto.scryptSync(password, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (candidate.length !== stored.length) {
    return false;
  }
  return crypto.timingSafeEqual(candidate, stored);
}

function issueToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'owner',
      exp: Date.now() + TOKEN_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'owner' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const token = auth.slice(7).trim();
  if (!verifyToken(token)) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  next();
}

function sanitizeSafeUrl(raw: unknown, allowRelative: boolean): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (allowRelative && (trimmed.startsWith('/src/') || trimmed.startsWith('/uploads/'))) {
    return trimmed;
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

function parseStoreOffers(rawOffers: unknown): StoreOffer[] {
  if (!Array.isArray(rawOffers)) return [];
  const deduped = new Map<StoreName, StoreOffer>();
  for (const item of rawOffers) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const storeName = obj.storeName as StoreName;
    const priceUsd = Number(obj.priceUsd);
    const affiliateUrl = sanitizeSafeUrl(obj.affiliateUrl, false);
    if (
      VALID_STORES.has(storeName) &&
      Number.isFinite(priceUsd) &&
      priceUsd > 0 &&
      affiliateUrl
    ) {
      deduped.set(storeName, {
        storeName,
        priceUsd: Number(priceUsd.toFixed(2)),
        affiliateUrl,
      });
    }
  }
  return Array.from(deduped.values());
}

function parseStringList(raw: unknown, limit = 6): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => String(item).trim())
    .filter(Boolean)
    .slice(0, limit);
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || `pick-${Date.now()}`
  );
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveBaseUrl(req: Request, settings: SiteSettings): string {
  const configured = sanitizeSafeUrl(settings.siteUrl || process.env.APP_URL || '', false);
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  app.use('/api/upload', express.json({ limit: '4mb' }));
  app.use(express.json({ limit: '512kb' }));

  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = req.params.filename || '';
    if (!/^[a-f0-9-]+\.(jpg|jpeg|png|webp|gif)$/i.test(filename)) {
      res.status(400).send('Invalid filename');
      return;
    }
    const target = path.resolve(UPLOADS_DIR, filename);
    if (!target.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(target)) {
      res.status(404).send('Not found');
      return;
    }
    res.sendFile(target);
  });

  app.get('/api/catalog', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({
      hasInitializedCatalog: store.hasInitializedCatalog,
      products: store.products,
      settings: {
        gscVerificationCode: store.settings.gscVerificationCode,
        siteUrl: store.settings.siteUrl,
        dealEndsAt: store.settings.dealEndsAt,
      },
    });
  });

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const store = readStore();
    const envPass = getEnvPasscode();
    res.json({
      configured: Boolean(envPass || store.adminAuth),
      usingEnv: Boolean(envPass),
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const store = readStore();
    if (getEnvPasscode() || store.adminAuth) {
      res.status(409).json({ error: 'Owner password is already configured' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters' });
      return;
    }
    store.adminAuth = hashPassword(password);
    writeStore(store);
    res.json({ token: issueToken() });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const store = readStore();
    const envPass = getEnvPasscode();

    if (envPass) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPass);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Invalid passcode' });
        return;
      }
      res.json({ token: issueToken() });
      return;
    }

    if (!store.adminAuth) {
      res.status(400).json({ error: 'Owner password not set up yet' });
      return;
    }

    if (!verifyPassword(password, store.adminAuth)) {
      res.status(401).json({ error: 'Invalid password' });
      return;
    }

    res.json({ token: issueToken() });
  });

  app.get('/api/admin/verify', requireAdmin, (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/upload', requireAdmin, (req: Request, res: Response) => {
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : '';
    const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data : '';
    const ext = MIME_TO_EXT[mimeType];
    if (!ext || !base64Data) {
      res.status(400).json({ error: 'Unsupported image format. Use JPG, PNG, WebP, or GIF.' });
      return;
    }
    const cleaned = base64Data.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    const buffer = Buffer.from(cleaned, 'base64');
    if (buffer.length === 0 || buffer.length > 2.5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be under 2.5 MB.' });
      return;
    }

    ensureDirs();
    const filename = `${crypto.randomUUID()}.${ext}`;
    const dest = path.resolve(UPLOADS_DIR, filename);
    if (!dest.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid destination path' });
      return;
    }
    fs.writeFileSync(dest, buffer);
    res.json({ url: `/uploads/${filename}` });
  });

  app.post('/api/products', requireAdmin, (req: Request, res: Response) => {
    const body = req.body || {};
    const nameEn = typeof body.nameEn === 'string' ? body.nameEn.trim() : '';
    const nameAr = typeof body.nameAr === 'string' ? body.nameAr.trim() : '';
    const category = body.category as CategoryId;

    let storeOffers = parseStoreOffers(body.storeOffers);
    if (storeOffers.length === 0) {
      const singleStore = body.storeName as StoreName;
      const singleUrl = sanitizeSafeUrl(body.affiliateUrl, false);
      const singlePrice = Number(body.priceUsd);
      if (
        VALID_STORES.has(singleStore) &&
        singleUrl &&
        Number.isFinite(singlePrice) &&
        singlePrice > 0
      ) {
        storeOffers = [
          {
            storeName: singleStore,
            priceUsd: Number(singlePrice.toFixed(2)),
            affiliateUrl: singleUrl,
          },
        ];
      }
    }

    if (!nameEn || !VALID_CATEGORIES.has(category) || storeOffers.length === 0) {
      res.status(400).json({
        error: 'Please provide a product name, category, and at least one valid store price & URL.',
      });
      return;
    }

    const bestOffer = [...storeOffers].sort((a, b) => a.priceUsd - b.priceUsd)[0];
    const originalPriceUsd = body.originalPriceUsd ? Number(body.originalPriceUsd) : undefined;
    const rating = body.rating ? Math.min(5, Math.max(1, Number(body.rating))) : 4.8;
    const reviewCount = body.reviewCount ? Math.max(1, Math.round(Number(body.reviewCount))) : 120;
    const imageUrl = sanitizeSafeUrl(body.imageUrl, true);
    const videoUrl = sanitizeSafeUrl(body.videoUrl, true);
    const cheaperAlternativeUrl = sanitizeSafeUrl(body.cheaperAlternativeUrl, false);
    const premiumVersionUrl = sanitizeSafeUrl(body.premiumVersionUrl, false);
    const expertSource =
      typeof body.expertSource === 'string' ? body.expertSource.trim().slice(0, 80) : '';
    const expertSummaryEn =
      typeof body.expertSummaryEn === 'string' ? body.expertSummaryEn.trim().slice(0, 600) : '';
    const expertSummaryAr =
      typeof body.expertSummaryAr === 'string' ? body.expertSummaryAr.trim().slice(0, 600) : '';
    const expertUrl = sanitizeSafeUrl(body.expertUrl, false);

    const store = readStore();
    const now = new Date().toISOString();
    const isProductOfTheDay = Boolean(body.isProductOfTheDay);

    if (isProductOfTheDay) {
      store.products = store.products.map((p) => ({ ...p, isProductOfTheDay: false }));
    }

    const highlightsEn = parseStringList(body.highlightsEn, 3);
    const highlightsAr = parseStringList(body.highlightsAr, 3);
    const prosEn = parseStringList(body.prosEn, 6);
    const prosAr = parseStringList(body.prosAr, 6);
    const consEn = parseStringList(body.consEn, 6);
    const consAr = parseStringList(body.consAr, 6);

    const descriptionEn = typeof body.descriptionEn === 'string' ? body.descriptionEn.trim() : '';
    const descriptionAr = typeof body.descriptionAr === 'string' ? body.descriptionAr.trim() : '';

    const newProduct: Product = {
      id: `np-${crypto.randomUUID().slice(0, 8)}`,
      slug: slugify(nameEn),
      nameEn,
      nameAr: nameAr || nameEn,
      category,
      descriptionEn,
      descriptionAr: descriptionAr || descriptionEn,
      whyPickedEn:
        typeof body.whyPickedEn === 'string' && body.whyPickedEn.trim()
          ? body.whyPickedEn.trim()
          : descriptionEn || 'Selected for top build quality and lowest verified global pricing.',
      whyPickedAr:
        typeof body.whyPickedAr === 'string' && body.whyPickedAr.trim()
          ? body.whyPickedAr.trim()
          : descriptionAr || 'تم اختياره لأعلى جودة تصنيع وأفضل سعر عالمي موثوق.',
      prosEn: prosEn.length > 0 ? prosEn : highlightsEn.length > 0 ? highlightsEn : ['Verified global value'],
      prosAr: prosAr.length > 0 ? prosAr : highlightsAr.length > 0 ? highlightsAr : ['قيمة وجودة موثوقة عالمياً'],
      consEn,
      consAr,
      setupGuideEn:
        typeof body.setupGuideEn === 'string' ? body.setupGuideEn.trim() : '',
      setupGuideAr:
        typeof body.setupGuideAr === 'string' ? body.setupGuideAr.trim() : '',
      highlightsEn: highlightsEn.length > 0 ? highlightsEn : prosEn.slice(0, 3),
      highlightsAr: highlightsAr.length > 0 ? highlightsAr : prosAr.slice(0, 3),
      priceUsd: bestOffer.priceUsd,
      originalPriceUsd:
        originalPriceUsd && Number.isFinite(originalPriceUsd) && originalPriceUsd > bestOffer.priceUsd
          ? Number(originalPriceUsd.toFixed(2))
          : undefined,
      rating: Number(rating.toFixed(1)),
      reviewCount,
      storeName: bestOffer.storeName,
      affiliateUrl: bestOffer.affiliateUrl,
      storeOffers,
      cheaperAlternativeUrl: cheaperAlternativeUrl || undefined,
      premiumVersionUrl: premiumVersionUrl || undefined,
      expertSource: expertSource || undefined,
      expertSummaryEn: expertSummaryEn || undefined,
      expertSummaryAr: expertSummaryAr || expertSummaryEn || undefined,
      expertUrl: expertUrl || undefined,
      imageUrl,
      videoUrl: videoUrl || undefined,
      isProductOfTheDay,
      isWeeklyTrend: Boolean(body.isWeeklyTrend),
      isEditorsChoice: Boolean(body.isEditorsChoice),
      createdAt: now,
      updatedAt: now,
    };

    store.hasInitializedCatalog = true;
    store.products.unshift(newProduct);
    writeStore(store);
    res.status(201).json({ product: newProduct, products: store.products });
  });

  app.put('/api/products/:id', requireAdmin, (req: Request, res: Response) => {
    const id = req.params.id;
    const store = readStore();
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const existing = store.products[idx];
    const body = req.body || {};

    const nameEn = typeof body.nameEn === 'string' ? body.nameEn.trim() : existing.nameEn;
    const nameAr = typeof body.nameAr === 'string' ? body.nameAr.trim() : existing.nameAr;
    const category = VALID_CATEGORIES.has(body.category)
      ? (body.category as CategoryId)
      : existing.category;

    let storeOffers =
      body.storeOffers !== undefined ? parseStoreOffers(body.storeOffers) : existing.storeOffers;

    if (body.storeOffers === undefined && (body.priceUsd !== undefined || body.affiliateUrl !== undefined)) {
      const sName = VALID_STORES.has(body.storeName) ? (body.storeName as StoreName) : existing.storeName;
      const sUrl =
        body.affiliateUrl !== undefined ? sanitizeSafeUrl(body.affiliateUrl, false) : existing.affiliateUrl;
      const sPrice = body.priceUsd !== undefined ? Number(body.priceUsd) : existing.priceUsd;
      if (sUrl && Number.isFinite(sPrice) && sPrice > 0) {
        storeOffers = [{ storeName: sName, priceUsd: Number(sPrice.toFixed(2)), affiliateUrl: sUrl }];
      }
    }

    if (!nameEn || storeOffers.length === 0) {
      res.status(400).json({ error: 'Invalid product fields or missing store pricing.' });
      return;
    }

    const bestOffer = [...storeOffers].sort((a, b) => a.priceUsd - b.priceUsd)[0];

    const imageUrl =
      body.imageUrl !== undefined ? sanitizeSafeUrl(body.imageUrl, true) : existing.imageUrl;
    const videoUrl =
      body.videoUrl !== undefined ? sanitizeSafeUrl(body.videoUrl, true) : existing.videoUrl;
    const cheaperAlternativeUrl =
      body.cheaperAlternativeUrl !== undefined
        ? sanitizeSafeUrl(body.cheaperAlternativeUrl, false)
        : existing.cheaperAlternativeUrl;
    const premiumVersionUrl =
      body.premiumVersionUrl !== undefined
        ? sanitizeSafeUrl(body.premiumVersionUrl, false)
        : existing.premiumVersionUrl;
    const expertSource =
      typeof body.expertSource === 'string'
        ? body.expertSource.trim().slice(0, 80) || undefined
        : existing.expertSource;
    const expertSummaryEn =
      typeof body.expertSummaryEn === 'string'
        ? body.expertSummaryEn.trim().slice(0, 600) || undefined
        : existing.expertSummaryEn;
    const expertSummaryAr =
      typeof body.expertSummaryAr === 'string'
        ? body.expertSummaryAr.trim().slice(0, 600) || undefined
        : existing.expertSummaryAr;
    const expertUrl =
      body.expertUrl !== undefined
        ? sanitizeSafeUrl(body.expertUrl, false) || undefined
        : existing.expertUrl;
    const originalPriceUsd =
      body.originalPriceUsd !== undefined
        ? body.originalPriceUsd
          ? Number(body.originalPriceUsd)
          : undefined
        : existing.originalPriceUsd;

    const isProductOfTheDay =
      body.isProductOfTheDay !== undefined
        ? Boolean(body.isProductOfTheDay)
        : existing.isProductOfTheDay;

    if (isProductOfTheDay) {
      store.products = store.products.map((p) =>
        p.id === id ? p : { ...p, isProductOfTheDay: false }
      );
    }

    const updated: Product = {
      ...existing,
      nameEn,
      nameAr: nameAr || nameEn,
      slug: slugify(nameEn),
      category,
      descriptionEn:
        typeof body.descriptionEn === 'string' ? body.descriptionEn.trim() : existing.descriptionEn,
      descriptionAr:
        typeof body.descriptionAr === 'string' ? body.descriptionAr.trim() : existing.descriptionAr,
      whyPickedEn:
        typeof body.whyPickedEn === 'string' ? body.whyPickedEn.trim() : existing.whyPickedEn,
      whyPickedAr:
        typeof body.whyPickedAr === 'string' ? body.whyPickedAr.trim() : existing.whyPickedAr,
      prosEn: body.prosEn !== undefined ? parseStringList(body.prosEn, 6) : existing.prosEn,
      prosAr: body.prosAr !== undefined ? parseStringList(body.prosAr, 6) : existing.prosAr,
      consEn: body.consEn !== undefined ? parseStringList(body.consEn, 6) : existing.consEn,
      consAr: body.consAr !== undefined ? parseStringList(body.consAr, 6) : existing.consAr,
      setupGuideEn:
        typeof body.setupGuideEn === 'string' ? body.setupGuideEn.trim() : existing.setupGuideEn || '',
      setupGuideAr:
        typeof body.setupGuideAr === 'string' ? body.setupGuideAr.trim() : existing.setupGuideAr || '',
      highlightsEn:
        body.highlightsEn !== undefined
          ? parseStringList(body.highlightsEn, 3)
          : existing.highlightsEn,
      highlightsAr:
        body.highlightsAr !== undefined
          ? parseStringList(body.highlightsAr, 3)
          : existing.highlightsAr,
      priceUsd: bestOffer.priceUsd,
      originalPriceUsd:
        originalPriceUsd && Number.isFinite(originalPriceUsd) && originalPriceUsd > bestOffer.priceUsd
          ? Number(originalPriceUsd.toFixed(2))
          : undefined,
      rating:
        body.rating !== undefined
          ? Number(Math.min(5, Math.max(1, Number(body.rating))).toFixed(1))
          : existing.rating,
      reviewCount:
        body.reviewCount !== undefined
          ? Math.max(1, Math.round(Number(body.reviewCount)))
          : existing.reviewCount,
      storeName: bestOffer.storeName,
      affiliateUrl: bestOffer.affiliateUrl,
      storeOffers,
      cheaperAlternativeUrl: cheaperAlternativeUrl || undefined,
      premiumVersionUrl: premiumVersionUrl || undefined,
      expertSource,
      expertSummaryEn,
      expertSummaryAr,
      expertUrl,
      imageUrl,
      videoUrl: videoUrl || undefined,
      isProductOfTheDay,
      isWeeklyTrend:
        body.isWeeklyTrend !== undefined ? Boolean(body.isWeeklyTrend) : existing.isWeeklyTrend,
      isEditorsChoice:
        body.isEditorsChoice !== undefined
          ? Boolean(body.isEditorsChoice)
          : existing.isEditorsChoice,
      updatedAt: new Date().toISOString(),
    };

    store.hasInitializedCatalog = true;
    store.products[idx] = updated;
    writeStore(store);
    res.json({ product: updated, products: store.products });
  });

  app.delete('/api/products', requireAdmin, (_req: Request, res: Response) => {
    const store = readStore();
    store.hasInitializedCatalog = true;
    store.products = [];
    writeStore(store);
    res.json({ products: [] });
  });

  app.delete('/api/products/:id', requireAdmin, (req: Request, res: Response) => {
    const id = req.params.id;
    const store = readStore();
    const filtered = store.products.filter((p) => p.id !== id);
    if (filtered.length === store.products.length) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    store.hasInitializedCatalog = true;
    store.products = filtered;
    writeStore(store);
    res.json({ products: store.products });
  });

  app.put('/api/settings', requireAdmin, (req: Request, res: Response) => {
    const store = readStore();
    const rawCode =
      typeof req.body?.gscVerificationCode === 'string' ? req.body.gscVerificationCode.trim() : '';
    const gscVerificationCode = rawCode.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    const siteUrl = sanitizeSafeUrl(req.body?.siteUrl, false).replace(/\/+$/, '');
    const dealEndsAt =
      typeof req.body?.dealEndsAt === 'string' && !Number.isNaN(Date.parse(req.body.dealEndsAt))
        ? new Date(req.body.dealEndsAt).toISOString()
        : store.settings.dealEndsAt;

    store.settings = {
      gscVerificationCode,
      siteUrl,
      dealEndsAt,
    };
    writeStore(store);
    res.json({ settings: store.settings });
  });

  // Public Deal Concierge endpoints (strictly omit email PII on public read)
  app.get('/api/requests/fulfilled', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({
      fulfilledRequests: toPublicFulfilledRequests(store.customerRequests),
    });
  });

  app.post('/api/requests', (req: Request, res: Response) => {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 120) : '';
    const productQuery =
      typeof body.productQuery === 'string' ? body.productQuery.trim().slice(0, 200) : '';
    const budgetUsd = Number(body.budgetUsd);

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (
      name.length < 2 ||
      !emailValid ||
      productQuery.length < 2 ||
      !Number.isFinite(budgetUsd) ||
      budgetUsd <= 0 ||
      budgetUsd > 1000000
    ) {
      res.status(400).json({
        error: 'Please enter a valid name, email address, product name/specs, and target budget.',
      });
      return;
    }

    const store = readStore();
    const created: CustomerRequest = {
      id: `req-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      productQuery,
      budgetUsd: Number(budgetUsd.toFixed(2)),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    store.customerRequests.unshift(created);
    writeStore(store);
    res.status(201).json({ ok: true, id: created.id });
  });

  // Owner-only Customer Requests management endpoints
  app.get('/api/admin/requests', requireAdmin, (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ requests: store.customerRequests });
  });

  app.put('/api/admin/requests/:id/fulfill', requireAdmin, (req: Request, res: Response) => {
    const id = req.params.id;
    const body = req.body || {};
    const foundPriceUsd = Number(body.foundPriceUsd);
    const foundStoreName = body.foundStoreName as StoreName;
    const foundAffiliateUrl = sanitizeSafeUrl(body.foundAffiliateUrl, false);

    if (
      !Number.isFinite(foundPriceUsd) ||
      foundPriceUsd <= 0 ||
      !VALID_STORES.has(foundStoreName) ||
      !foundAffiliateUrl
    ) {
      res.status(400).json({
        error: 'Please provide a valid found price, store name, and https:// affiliate link.',
      });
      return;
    }

    const store = readStore();
    const idx = store.customerRequests.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Customer request not found' });
      return;
    }

    const existing = store.customerRequests[idx];
    store.customerRequests[idx] = {
      ...existing,
      status: 'fulfilled',
      foundPriceUsd: Number(foundPriceUsd.toFixed(2)),
      foundStoreName,
      foundAffiliateUrl,
      fulfilledAt: new Date().toISOString(),
    };

    writeStore(store);
    res.json({
      requests: store.customerRequests,
      fulfilledRequests: toPublicFulfilledRequests(store.customerRequests),
    });
  });

  app.delete('/api/admin/requests/:id', requireAdmin, (req: Request, res: Response) => {
    const id = req.params.id;
    const store = readStore();
    const filtered = store.customerRequests.filter((r) => r.id !== id);
    if (filtered.length === store.customerRequests.length) {
      res.status(404).json({ error: 'Customer request not found' });
      return;
    }
    store.customerRequests = filtered;
    writeStore(store);
    res.json({
      requests: store.customerRequests,
      fulfilledRequests: toPublicFulfilledRequests(store.customerRequests),
    });
  });

  // Public VIP Newsletter signup endpoint (no subscriber list exposed publicly)
  app.post('/api/newsletter/subscribe', (req: Request, res: Response) => {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 120) : '';
    const lang: Language = body.lang === 'ar' ? 'ar' : 'en';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const store = readStore();
    const normalized = email.toLowerCase();
    const exists = store.newsletterSubscribers.some(
      (s) => s.email.toLowerCase() === normalized
    );
    if (exists) {
      res.json({ ok: true, alreadySubscribed: true });
      return;
    }

    const subscriber: NewsletterSubscriber = {
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      email,
      lang,
      createdAt: new Date().toISOString(),
    };
    store.newsletterSubscribers.unshift(subscriber);
    writeStore(store);
    res.status(201).json({ ok: true, alreadySubscribed: false });
  });

  // Owner-only Newsletter Subscriber management endpoints
  app.get('/api/admin/newsletter', requireAdmin, (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ subscribers: store.newsletterSubscribers });
  });

  app.delete('/api/admin/newsletter/:id', requireAdmin, (req: Request, res: Response) => {
    const id = req.params.id;
    const store = readStore();
    const filtered = store.newsletterSubscribers.filter((s) => s.id !== id);
    if (filtered.length === store.newsletterSubscribers.length) {
      res.status(404).json({ error: 'Subscriber not found' });
      return;
    }
    store.newsletterSubscribers = filtered;
    writeStore(store);
    res.json({ subscribers: store.newsletterSubscribers });
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const store = readStore();
    const baseUrl = resolveBaseUrl(req, store.settings);
    const today = new Date().toISOString().split('T')[0];

    const urls = [
      `  <url>\n    <loc>${escapeXml(baseUrl)}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
      ...store.products.map(
        (p) =>
          `  <url>\n    <loc>${escapeXml(`${baseUrl}/?product=${encodeURIComponent(p.slug)}`)}</loc>\n    <lastmod>${(p.updatedAt || today).split('T')[0]}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
      ),
    ].join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
    res.type('application/xml').send(xml);
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    const store = readStore();
    const baseUrl = resolveBaseUrl(req, store.settings);
    res
      .type('text/plain')
      .send(`User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf8');
        template = await vite.transformIndexHtml(url, template);
        template = injectDynamicHeadTags(template, req);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req: Request, res: Response) => {
      const indexPath = path.resolve(distDir, 'index.html');
      let html = fs.readFileSync(indexPath, 'utf8');
      html = injectDynamicHeadTags(html, req);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`NovaPicks server running on http://0.0.0.0:${port}`);
  });
}

function injectDynamicHeadTags(html: string, req: Request): string {
  const store = readStore();
  const baseUrl = resolveBaseUrl(req, store.settings);
  const gscCode = store.settings.gscVerificationCode;
  const headTags = [
    gscCode
      ? `<meta name="google-site-verification" content="${escapeHtmlAttr(gscCode)}" />`
      : '',
    `<link rel="canonical" href="${escapeHtmlAttr(baseUrl)}/" />`,
    `<link rel="sitemap" type="application/xml" title="Sitemap" href="${escapeHtmlAttr(baseUrl)}/sitemap.xml" />`,
  ]
    .filter(Boolean)
    .join('\n    ');

  let output = html.replace('<!-- DYNAMIC_SEO_HEAD -->', headTags);

  const productParam = typeof req.query.product === 'string' ? req.query.product : '';
  if (productParam) {
    const matched = store.products.find(
      (p) => p.slug === productParam || p.id === productParam
    );
    if (matched) {
      const richTitle = `${matched.nameEn} | NovaPicks`;
      const richDesc = matched.descriptionEn;
      const richImg = matched.imageUrl.startsWith('http')
        ? matched.imageUrl
        : matched.imageUrl
          ? `${baseUrl}${matched.imageUrl}`
          : `${baseUrl}/src/assets/images/hero_smart_ambient_hub_1796346653928.jpg`;

      output = output.replace(
        /<title>.*?<\/title>/,
        `<title>${escapeHtmlAttr(richTitle)}</title>`
      );
      output = output.replace(
        /<meta property="og:type" content="website" \/>/,
        `<meta property="og:type" content="product" />\n    <meta property="product:price:amount" content="${matched.priceUsd.toFixed(2)}" />\n    <meta property="product:price:currency" content="USD" />`
      );
      output = output.replace(
        /<meta property="og:title" content=".*?" \/>/,
        `<meta property="og:title" content="${escapeHtmlAttr(richTitle)}" />`
      );
      output = output.replace(
        /<meta\s+property="og:description"\s+content=".*?"\s*\/>/,
        `<meta property="og:description" content="${escapeHtmlAttr(richDesc)}" />`
      );
      output = output.replace(
        /<meta property="og:image" content=".*?" \/>/,
        `<meta property="og:image" content="${escapeHtmlAttr(richImg)}" />`
      );
    }
  }

  return output;
}

startServer().catch((err) => {
  console.error('Failed to start NovaPicks server:', err);
  process.exit(1);
});
