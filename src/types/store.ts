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

export const GLOBAL_STORES: StoreName[] = [
  'Amazon',
  'eBay',
  'AliExpress',
  'Temu',
  'Walmart',
];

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

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'smart-home',
    labelEn: 'Smart Home Gadgets',
    labelAr: 'الأدوات المنزلية الذكية',
    shortEn: 'Smart Home',
    shortAr: 'المنزل الذكي',
  },
  {
    id: 'kitchen',
    labelEn: 'Innovative Kitchen Tools',
    labelAr: 'أدوات المطبخ المبتكرة',
    shortEn: 'Kitchen',
    shortAr: 'المطبخ',
  },
  {
    id: 'travel',
    labelEn: 'Travel & Camping Gear',
    labelAr: 'السفر والتخييم',
    shortEn: 'Travel',
    shortAr: 'السفر والتخييم',
  },
  {
    id: 'smartphone',
    labelEn: 'Smartphone Accessories',
    labelAr: 'إكسسوارات الهواتف الذكية',
    shortEn: 'Smartphones',
    shortAr: 'الهواتف',
  },
  {
    id: 'gardening',
    labelEn: 'Home Gardening',
    labelAr: 'الزراعة المنزلية والحدائق',
    shortEn: 'Gardening',
    shortAr: 'الحدائق',
  },
  {
    id: 'pets',
    labelEn: 'Pets 🐾',
    labelAr: 'الحيوانات الأليفة 🐾',
    shortEn: 'Pets 🐾',
    shortAr: 'الحيوانات الأليفة 🐾',
  },
];

export const CURRENCY_RATES: Record<Currency, { symbol: string; rate: number; code: string }> = {
  USD: { symbol: '$', rate: 1, code: 'USD' },
  EUR: { symbol: '€', rate: 0.92, code: 'EUR' },
  AED: { symbol: 'AED ', rate: 3.67, code: 'AED' },
};

export const PUBLIC_CATALOG_JSON_URL = '/novapicks-backup-2026-12-10.json';
export const MIN_AUTO_IMPORT_PRODUCTS = 10;

// Updated when you click "Export Published Catalog (store.ts)" in the Owner Store Console
// and replace src/types/store.ts with the downloaded file.
export const PUBLISHED_CATALOG_VERSION = '';
export const PUBLISHED_SEED_PRODUCTS: Product[] = [];
export const SEED_PRODUCTS: Product[] = PUBLISHED_SEED_PRODUCTS;

