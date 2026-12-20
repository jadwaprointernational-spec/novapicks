import { Fragment, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { GoogleGenAI } from '@google/genai';
import {
  PUBLISHED_CATALOG_VERSION as SEED_CATALOG_VERSION,
  SEED_PRODUCTS as PUBLISHED_SEED_CATALOG_ITEMS,
} from './data/seedCatalog';
import {
  PUBLISHED_CATALOG_VERSION,
  PUBLISHED_SEED_PRODUCTS,
} from './types/store';
import {
  ArrowUpRight,
  BarChart3,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Heart,
  Image as ImageIcon,
  Inbox,
  Info,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Minus,
  MousePointerClick,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  X,
  Zap,
} from 'lucide-react';

/* ============================================================================
 * 1. TYPES & GLOBAL CONSTANTS
 * ============================================================================ */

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
  code?: string;
  searchKeywords?: string;
  lastPriceChecked?: string;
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
  slug: string;
  nameEn: string;
  nameAr: string;
  outboundClicks: number;
  detailOpens: number;
  lastActivityAt: string;
}

export interface LocalAnalyticsData {
  totalOutboundClicks: number;
  totalProductOpens: number;
  utmSources: Record<string, number>;
  storeClicks: Record<string, number>;
  products: Record<string, ProductAnalyticsEntry>;
  updatedAt: string;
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

/* ============================================================================
 * 2. BILINGUAL DICTIONARY (EN / AR)
 * ============================================================================ */

export const COPY: Record<
  Language,
  {
    brand: string;
    heroValueProp: string;
    heroTransparencyNote: string;
    heroKicker: string;
    heroCards: {
      compareTitle: string;
      compareBody: string;
      exposeTitle: string;
      exposePrefix: string;
      exposeHighlight: string;
      exposeSuffix: string;
      smartTitle: string;
      smartBody: string;
    };
    productOfDayTitle: string;
    trendingTitle: string;
    trendingNowTitle: string;
    trendingNowSubtitle: string;
    todaysPicksTitle: string;
    todaysPicksSubtitle: string;
    pinToTodaysPicksLabel: string;
    trendingTopPicksTitle: string;
    viewDetails: string;
    showInTrendingLabel: string;
    allFilterShort: string;
    dealEndsIn: string;
    hours: string;
    mins: string;
    secs: string;
    editorsChoice: string;
    editorsChoiceFootnote: string;
    trendingTag: string;
    bestPriceBadge: string;
    priceWhenListed: string;
    lastCheckedPrefix: string;
    availableAtStore: string;
    livePriceDealsLabel: string;
    affiliateDisclosureBanner: string;
    shippingReturnsNotice: string;
    checkPriceCta: string;
    viewDealCta: string;
    comparePrices: string;
    priceDisclaimer: string;
    fullReview: string;
    buyBestNow: string;
    buyAtStore: string;
    pinShare: string;
    copied: string;
    sharePinterest: string;
    shareWhatsapp: string;
    copyLink: string;
    allCategories: string;
    showAllProducts: string;
    selectCategoryPrompt: string;
    copyDirectLink: string;
    directLinkCopied: string;
    wishlistFilter: string;
    searchPlaceholder: string;
    noExactClosestTitle: string;
    sortFeatured: string;
    sortRating: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    resultsCount: string;
    noResultsTitle: string;
    noResultsDesc: string;
    clearFilters: string;
    watchVideo: string;
    viewPhoto: string;
    reviews: string;
    savePercent: string;
    whyWePicked: string;
    prosLabel: string;
    consLabel: string;
    setupGuideLabel: string;
    globalStoreComparison: string;
    lowestVerified: string;
    editorialTitle: string;
    editorialBody: string;
    aboutUs: string;
    contactUs: string;
    contactBody: string;
    privacyPolicy: string;
    shippingPolicy: string;
    shippingPolicyBody: string;
    disclosureTitle: string;
    disclosureBody: string;
    aboutBody: string;
    privacyBody: string;
    copyright: string;
    adminTitle: string;
    adminSetupTitle: string;
    adminSetupSubtitle: string;
    adminLoginTitle: string;
    adminLoginSubtitle: string;
    passwordPlaceholder: string;
    confirmPasswordPlaceholder: string;
    unlockBtn: string;
    setupBtn: string;
    addProductTab: string;
    manageProductsTab: string;
    requestsTab: string;
    analyticsTab: string;
    seoTab: string;
    logout: string;
    close: string;
    conciergeTitle: string;
    conciergeSubtitle: string;
    conciergeNameLabel: string;
    conciergeEmailLabel: string;
    conciergeProductLabel: string;
    conciergeBudgetLabel: string;
    conciergeSubmitBtn: string;
    conciergeSuccessTitle: string;
    conciergeSuccessBody: string;
    fulfilledDealsTitle: string;
    fulfilledDealsSubtitle: string;
    requestedBy: string;
    targetBudget: string;
    foundBestPrice: string;
    cheaperAltBtn: string;
    premiumAltBtn: string;
    priceAlternativesLabel: string;
    markFulfilledBtn: string;
    fulfilledStatus: string;
    pendingStatus: string;
    newsletterTitle: string;
    newsletterSubtitle: string;
    newsletterEmailPlaceholder: string;
    newsletterSubscribeBtn: string;
    newsletterSuccess: string;
    newsletterAlreadySubscribed: string;
    newsletterTab: string;
    newsletterCopyAll: string;
    newsletterCopiedAll: string;
    newsletterExportCsv: string;
    newsletterSelectProduct: string;
    newsletterCopyMessage: string;
    newsletterCopiedMessage: string;
    newsletterOpenMailto: string;
    newsletterSubjectLabel: string;
    newsletterMessageLabel: string;
    newsletterEmpty: string;
    expertConsensusTitle: string;
    expertConsensusShort: string;
    expertSourceLink: string;
  }
> = {
  en: {
    brand: 'NovaPicks',
    heroValueProp:
      'Transparency & Honesty First — We Pick, Explain & Reveal Hidden Trade-Offs So You Decide Faster.',
    heroTransparencyNote:
      "We pick and explain products so you can decide faster. Prices and discounts change often, so please check the current price on the merchant's page before you buy.",
    heroKicker: 'Curated Picks & Honest Product Breakdowns',
    heroCards: {
      compareTitle: 'Curated Picks & Merchant Links',
      compareBody:
        "We pick and explain products so you can decide faster. Prices and discounts change often, so please check the current price on the merchant's page before you buy.",
      exposeTitle: 'Exposing Flaws & Subtle Details',
      exposePrefix:
        'Unlike stores that only hype the positives, we honestly reveal potential flaws, explain how to operate each product, and clarify ',
      exposeHighlight: 'subtle details the average person might overlook',
      exposeSuffix: '.',
      smartTitle: 'Simplified Smart Solutions',
      smartBody:
        'We stand out through complete transparency, simplifying choices, and delivering practical everyday solutions effortlessly.',
    },
    productOfDayTitle: 'Product of the Day',
    trendingTitle: 'Hot Trending This Week',
    trendingNowTitle: "Today's Picks",
    trendingNowSubtitle:
      'Smart home & wellness finds — with honest pros and cons. Prices and shipping are confirmed on the store page.',
    todaysPicksTitle: "Today's Picks",
    todaysPicksSubtitle:
      'Smart home & wellness finds — with honest pros and cons. Prices and shipping are confirmed on the store page.',
    pinToTodaysPicksLabel: "Pin to Today's Picks (max 3)",
    trendingTopPicksTitle: '🔥 Trending & Top Picks',
    viewDetails: 'View Details',
    showInTrendingLabel: 'Show in Trending (عرض في قسم الترند)',
    allFilterShort: 'All',
    dealEndsIn: '',
    hours: 'h',
    mins: 'm',
    secs: 's',
    editorsChoice: 'NovaPicks Pick',
    editorsChoiceFootnote:
      'NovaPicks Pick is based on value, specs, and buyer ratings at the time of curation.',
    trendingTag: 'Hot Trend',
    bestPriceBadge: 'Price subject to change',
    priceWhenListed: 'Last checked:',
    lastCheckedPrefix: 'Last checked:',
    availableAtStore: 'Available at',
    livePriceDealsLabel: 'Live price & deals on',
    affiliateDisclosureBanner:
      'Affiliate disclosure: NovaPicks may earn a commission if you buy through links on this page, at no extra cost to you.',
    shippingReturnsNotice:
      'Shipping and returns are handled by the store. Check the delivery estimate and return policy on the store page before ordering.',
    checkPriceCta: 'Check Price on',
    viewDealCta: 'Check Price on',
    comparePrices: 'Merchant Offers',
    priceDisclaimer:
      'Check the current price and shipping on the store page before ordering.',
    fullReview: 'Full Review & All Stores',
    buyBestNow: 'Check Price on',
    buyAtStore: 'Check Price on',
    pinShare: 'Pin / Share',
    copied: 'Link Copied',
    sharePinterest: 'Pin on Pinterest',
    shareWhatsapp: 'Share on WhatsApp',
    copyLink: 'Copy Product Link',
    allCategories: 'All Picks',
    showAllProducts: 'Show All Products',
    selectCategoryPrompt:
      'Select a category above to browse filtered picks, or click "Show All Products" to view the entire catalog.',
    copyDirectLink: 'Copy Direct Product Link',
    directLinkCopied: 'Direct Link Copied!',
    wishlistFilter: 'Wishlist',
    searchPlaceholder:
      'Search products, codes (e.g. VACUUM01), cordless vacuum, neck massager...',
    noExactClosestTitle: 'No exact match yet. Here are the closest picks:',
    sortFeatured: 'Featured First',
    sortRating: 'Top Rated',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    resultsCount: 'curated picks',
    noResultsTitle: 'No matching products found',
    noResultsDesc: 'Try a different keyword, clear your wishlist filter, or reset categories.',
    clearFilters: 'Reset Filters',
    watchVideo: 'Watch Demo',
    viewPhoto: 'View Photo',
    reviews: 'reviews',
    savePercent: 'Difference',
    whyWePicked: 'Why We Picked It',
    prosLabel: 'Pros & Highlights',
    consLabel: 'Honest Cons & Manufacturer Omissions',
    setupGuideLabel: 'How It Works & Setup Guide',
    globalStoreComparison: 'Available Merchant Offers',
    lowestVerified:
      'Prices and shipping are confirmed on the store page before ordering.',
    editorialTitle: 'Independently curated picks with honest product breakdowns',
    editorialBody:
      "We pick and explain products so you can decide faster. Prices and discounts change often, so always verify the current price on the merchant's page before buying.",
    aboutUs: 'About NovaPicks',
    contactUs: 'Contact',
    contactBody:
      'Have a product suggestion, broken link report, or question about one of our picks? Use the "Request Any Product" form near the bottom of the homepage or reach our team directly by email at support@novapicks.store. NovaPicks is an independent curation guide—if you need support with an existing order, delivery tracking, or return, please contact the merchant store where you completed your checkout.',
    privacyPolicy: 'Privacy Policy',
    shippingPolicy: 'Shipping & Returns',
    shippingPolicyBody:
      'NovaPicks does not sell, pack, or ship products directly, and we never process payments. All orders, shipping timelines, delivery fees, warranties, and return/refund policies are handled exclusively by the respective merchant store where you place your order. Please verify the current price, shipping estimate, and return terms on the merchant store page before checking out.',
    disclosureTitle: 'Affiliate Disclosure',
    disclosureBody:
      'NovaPicks is reader-supported. When you buy through links on our site, we may earn an affiliate commission at no extra cost to you. NovaPicks curates smart home & wellness finds with honest pros and cons and does not sell products directly—all orders, shipping, and returns are handled by the respective merchant stores.',
    aboutBody:
      'NovaPicks is an independent curation and product-research guide focused on smart home & wellness finds, complete with honest pros, potential drawbacks, and setup notes so you can decide faster. NovaPicks does not sell products directly; orders, payments, shipping, and returns are handled directly by the respective merchant stores.',
    privacyBody:
      'NovaPicks respects your privacy. Your Wishlist favorites, language/currency preferences, and lightweight click/UTM stats remain stored locally in your browser. If you submit the product request or newsletter form, only the details you type are sent via Web3Forms to fulfill your request. We do not sell or share personal data with third parties.',
    copyright: '© 2026 NovaPicks. Curated Smart Picks & Honest Product Guides.',
    adminTitle: 'Owner Store Console',
    adminSetupTitle: 'Claim Owner Password',
    adminSetupSubtitle:
      'Set your private owner password to unlock product management, global retail pricing, uploads, and Google Search Console tools.',
    adminLoginTitle: 'Owner Access',
    adminLoginSubtitle: 'Enter your private password to manage NovaPicks products and SEO settings.',
    passwordPlaceholder: 'Enter password (min. 6 characters)',
    confirmPasswordPlaceholder: 'Confirm password',
    unlockBtn: 'Unlock Console',
    setupBtn: 'Set Password & Enter',
    addProductTab: 'Add Product',
    manageProductsTab: 'Catalog',
    requestsTab: 'Customer Requests',
    analyticsTab: 'Click & Traffic Analytics',
    seoTab: 'SEO & Sitemap',
    logout: 'Lock',
    close: 'Close',
    conciergeTitle: '🎯 Request Any Product — Register for Free & Let Us Help Track It Down!',
    conciergeSubtitle:
      'Tell us what gadget or gear you want. Join for free and our curation team will search active partner marketplaces for matching options.',
    conciergeNameLabel: 'Your Name',
    conciergeEmailLabel: 'Email (Free Registration)',
    conciergeProductLabel: 'Product Name or Specs',
    conciergeBudgetLabel: 'Target Budget ($ USD)',
    conciergeSubmitBtn: 'Register Free & Request Deal',
    conciergeSuccessTitle: 'Request Received & Registered!',
    conciergeSuccessBody:
      'Our curation team is checking merchant listings. Once added, the product link will appear in Picks Sourced by Visitor Request.',
    fulfilledDealsTitle: 'Picks Sourced by Visitor Request',
    fulfilledDealsSubtitle:
      'Recent product listings found for registered shoppers (listed price subject to change)',
    requestedBy: 'Requested by',
    targetBudget: 'Budget',
    foundBestPrice: 'Listed Price',
    cheaperAltBtn: '💸 Budget Alternatives',
    premiumAltBtn: '👑 Premium / Pro Versions',
    priceAlternativesLabel: 'Price-Tier Alternatives',
    markFulfilledBtn: '✅ Offer Found',
    fulfilledStatus: 'Fulfilled',
    pendingStatus: 'Pending',
    newsletterTitle:
      '📬 Never Miss a Genius Find — Subscribe for Free to Get Handpicked Daily-Life Gadgets & Honest Reviews Sent Straight to Your Inbox!',
    newsletterSubtitle:
      'One concise digest whenever we uncover a standout daily-life gadget—complete with honest drawbacks, setup notes, and merchant links.',
    newsletterEmailPlaceholder: 'Enter your email address...',
    newsletterSubscribeBtn: 'Subscribe Free',
    newsletterSuccess: 'Subscribed! Welcome to NovaPicks VIP Smart Finds.',
    newsletterAlreadySubscribed: 'You are already subscribed to NovaPicks VIP Smart Finds.',
    newsletterTab: 'Newsletter',
    newsletterCopyAll: '📋 Copy All',
    newsletterCopiedAll: 'Copied All Emails!',
    newsletterExportCsv: '📥 Export CSV',
    newsletterSelectProduct: 'Select Product to Broadcast',
    newsletterCopyMessage: 'Copy Message',
    newsletterCopiedMessage: 'Message Copied!',
    newsletterOpenMailto: 'Open Mail App (mailto BCC)',
    newsletterSubjectLabel: 'Email Subject',
    newsletterMessageLabel: 'Generated Product Newsletter Draft',
    newsletterEmpty: 'No newsletter subscribers yet.',
    expertConsensusTitle: 'Buyer & Product Highlights Summary',
    expertConsensusShort: 'Buyer & Product Highlights Summary',
    expertSourceLink: '',
  },
  ar: {
    brand: 'نوفا بيكس',
    heroValueProp:
      'شعارنا الشفافية والصدق... ننتقي المنتجات، نشرح مزاياها، ونكشف عيوبها لتقرر بسرعة وتشتري بثقة.',
    heroTransparencyNote:
      'ننتقي المنتجات ونشرح مزاياها وعيوبها لتقرر بسرعة. الأسعار والخصومات تتغير باستمرار، فتحقق من السعر الحالي في صفحة التاجر قبل الشراء.',
    heroKicker: 'منتجات مختارة وشروحات صادقة',
    heroCards: {
      compareTitle: 'انتقاء ذكي وتوفير الوقت',
      compareBody:
        'ننتقي المنتجات ونشرح مزاياها وعيوبها لتقرر بسرعة. الأسعار والخصومات تتغير باستمرار، فتحقق من السعر الحالي في صفحة التاجر قبل الشراء.',
      exposeTitle: 'كشف العيوب والتفاصيل الدقيقة',
      exposePrefix:
        'على عكس المواقع التي تعرض الإيجابيات فقط، نكشف بصدق أي عيوب محتملة، ونشرح طريقة التشغيل، ونوضح ',
      exposeHighlight: 'التفاصيل الدقيقة التي قد لا ينتبه لها الشخص العادي',
      exposeSuffix: '.',
      smartTitle: 'حلول ذكية مبسطة',
      smartBody:
        'نحن نتميز بالشفافية المطلقة، وتبسيط الاختيارات، وتقديم الحلول العملية التي تناسب حياتك اليومية بأسهل طريقة.',
    },
    productOfDayTitle: 'منتج اليوم',
    trendingTitle: 'تريند الأسبوع الساخن',
    trendingNowTitle: 'مختارات اليوم',
    trendingNowSubtitle:
      'منتجات ذكية ومختارة للمنزل والراحة اليومية — مع عرض المميزات والعيوب بصدق. يتم تأكيد الأسعار والشحن في صفحة المتجر.',
    todaysPicksTitle: 'مختارات اليوم',
    todaysPicksSubtitle:
      'منتجات ذكية ومختارة للمنزل والراحة اليومية — مع عرض المميزات والعيوب بصدق. يتم تأكيد الأسعار والشحن في صفحة المتجر.',
    pinToTodaysPicksLabel: 'تثبيت في مختارات اليوم (بحد أقصى 3)',
    trendingTopPicksTitle: '🔥 المنتجات الرائجة والمختارة',
    viewDetails: 'عرض التفاصيل',
    showInTrendingLabel: 'عرض في قسم الترند (Show in Trending)',
    allFilterShort: 'الكل',
    dealEndsIn: '',
    hours: 'س',
    mins: 'د',
    secs: 'ث',
    editorsChoice: 'ترشيح نوفا بيكس',
    editorsChoiceFootnote:
      'يعتمد «ترشيح نوفا بيكس» على القيمة والمواصفات وتقييمات المشترين وقت الاختيار.',
    trendingTag: 'تريند ساخن',
    bestPriceBadge: 'السعر قابل للتغيير',
    priceWhenListed: 'آخر فحص:',
    lastCheckedPrefix: 'آخر فحص:',
    availableAtStore: 'متوفر في',
    livePriceDealsLabel: 'السعر المباشر والعروض على',
    affiliateDisclosureBanner:
      'إفصاح الشراكة: قد تحصل نوفا بيكس على عمولة إذا قمت بالشراء عبر الروابط في هذه الصفحة، دون أي تكلفة إضافية عليك.',
    shippingReturnsNotice:
      'يتم الشحن والاسترجاع مباشرة عبر المتجر. يرجى التحقق من مدة التوصيل وسياسة الإرجاع في صفحة المتجر قبل إتمام الطلب.',
    checkPriceCta: 'تحقق من السعر في',
    viewDealCta: 'تحقق من السعر في',
    comparePrices: 'عروض المتاجر',
    priceDisclaimer:
      'تحقق من السعر الحالي وتكلفة الشحن في صفحة المتجر قبل إتمام الطلب.',
    fullReview: 'المراجعة الكاملة وجميع المتاجر',
    buyBestNow: 'تحقق من السعر في',
    buyAtStore: 'تحقق من السعر في',
    pinShare: 'حفظ / مشاركة',
    copied: 'تم نسخ الرابط',
    sharePinterest: 'حفظ على Pinterest',
    shareWhatsapp: 'مشاركة عبر واتساب',
    copyLink: 'نسخ رابط المنتج',
    allCategories: 'كل الترشيحات',
    showAllProducts: 'عرض جميع المنتجات',
    selectCategoryPrompt:
      'اختر قسماً من الأعلى لتصفح المنتجات، أو اضغط «عرض جميع المنتجات» لإظهار الكتالوج بالكامل.',
    copyDirectLink: 'نسخ رابط المنتج المباشر',
    directLinkCopied: 'تم نسخ الرابط المباشر!',
    wishlistFilter: 'المفضلة',
    searchPlaceholder:
      'ابحث عن منتج أو كود (مثل VACUUM01) أو مكنسة لاسلكية أو مدلك رقبة...',
    noExactClosestTitle: 'لا توجد نتيجة مطابقة تماماً حتى الآن. إليك أقرب الترشيحات:',
    sortFeatured: 'الأكثر تميزاً',
    sortRating: 'الأعلى تقييماً',
    sortPriceAsc: 'السعر: من الأقل',
    sortPriceDesc: 'السعر: من الأعلى',
    resultsCount: 'منتجات مختارة',
    noResultsTitle: 'لم يتم العثور على منتجات مطابقة',
    noResultsDesc: 'جرّب كلمة بحث أخرى أو قم بإلغاء تصفية المفضلة والأقسام.',
    clearFilters: 'إعادة ضبط البحث',
    watchVideo: 'فيديو المعاينة',
    viewPhoto: 'عرض الصورة',
    reviews: 'تقييم',
    savePercent: 'الفرق',
    whyWePicked: 'لماذا اخترناه؟',
    prosLabel: 'المميزات',
    consLabel: 'عيوب وتنبيهات غير موضحة من المصدر',
    setupGuideLabel: 'طريقة التشغيل والاستخدام الصحيح',
    globalStoreComparison: 'عروض المتاجر المتوفرة',
    lowestVerified:
      'يتم تأكيد السعر وتكلفة الشحن في صفحة المتجر قبل إتمام الطلب.',
    editorialTitle: 'منتجات مختارة بعناية مع شروحات شفافة لمساعدتك على القرار',
    editorialBody:
      'ننتقي المنتجات ونشرح مزاياها وعيوبها لتقرر بسرعة. الأسعار والخصومات تتغير باستمرار، فتحقق دائماً من السعر الحالي في صفحة التاجر قبل الشراء.',
    aboutUs: 'عن نوفا بيكس',
    contactUs: 'تواصل معنا',
    contactBody:
      'هل لديك اقتراح لمنتج أو ملاحظة حول أحد الروابط؟ يمكنك استخدام نموذج «اطلب أي منتج» أسفل الصفحة الرئيسية أو مراسلتنا عبر البريد الإلكتروني support@novapicks.store. نوفا بيكس منصة ترشيح ومراجعات مستقلة ولا تبيع مباشرة؛ لمتابعة الطلبات أو الشحن أو الاسترجاع يرجى التواصل مع المتجر الذي أتممت الشراء منه.',
    privacyPolicy: 'سياسة الخصوصية',
    shippingPolicy: 'الشحن والاسترجاع',
    shippingPolicyBody:
      'منصة نوفا بيكس لا تبيع المنتجات مباشرة ولا تعالج المدفوعات ولا تقوم بالشحن. تتم جميع الطلبات وعمليات الدفع والتوصيل والضمان والاسترجاع مباشرة عبر المتاجر المعنية. يرجى مراجعة السعر وتكلفة الشحن وسياسة الإرجاع في صفحة التاجر قبل الشراء.',
    disclosureTitle: 'إفصاح الشراكة',
    disclosureBody:
      'منصة نوفا بيكس مدعومة من القرّاء. عند شرائك عبر الروابط في موقعنا، قد نحصل على عمولة دون أي تكلفة إضافية عليك. نوفا بيكس تنتقي منتجات المنزل الذكي والعناية مع عرض المزايا والعيوب ولا تبيع مباشرة؛ الطلبات والشحن والاسترجاع تتم عبر المتاجر المختصة.',
    aboutBody:
      'نوفا بيكس منصة مستقلة لانتقاء منتجات المنزل الذكي والعناية الشخصية، نعرض فيها المزايا والعيوب بصدق مع خطوات التشغيل لتقرر بسرعة. نوفا بيكس لا تبيع المنتجات مباشرة؛ تتم جميع الطلبات والشحن والاسترجاع مباشرة عبر المتاجر الشريكة.',
    privacyBody:
      'تحترم نوفا بيكس خصوصيتك؛ يتم حفظ قائمة المفضلة وتفضيلات اللغة والعملة وإحصائيات النقرات ومصادر الزيارات محلياً في متصفحك فقط، ولا نبيع أو نشارك أي بيانات شخصية مع جهات خارجية.',
    copyright: '© 2026 نوفا بيكس — NovaPicks. منتجات مختارة وشروحات صادقة.',
    adminTitle: 'لوحة تحكم المالك السرية',
    adminSetupTitle: 'إعداد كلمة مرور المالك',
    adminSetupSubtitle:
      'عيّن كلمة مرور خاصة بك لإدارة المنتجات وأسعار المتاجر العالمية ورفع الصور وإعدادات Google Search Console.',
    adminLoginTitle: 'دخول المالك',
    adminLoginSubtitle: 'أدخل كلمة المرور السرية لإدارة منتجات نوفا بيكس وإعدادات محركات البحث.',
    passwordPlaceholder: 'أدخل كلمة المرور (6 أحرف على الأقل)',
    confirmPasswordPlaceholder: 'تأكيد كلمة المرور',
    unlockBtn: 'دخول للوحة التحكم',
    setupBtn: 'حفظ كلمة المرور والدخول',
    addProductTab: 'إضافة منتج',
    manageProductsTab: 'إدارة المنتجات',
    requestsTab: '📩 طلبات الزوار',
    analyticsTab: 'إحصائيات النقرات والزيارات',
    seoTab: 'الـ SEO وخريطة الموقع',
    logout: 'قفل',
    close: 'إغلاق',
    conciergeTitle:
      '🎯 اطلب أي منتج تريده — سجّل مجاناً وسنساعدك في البحث عنه عبر المتاجر العالمية!',
    conciergeSubtitle:
      'سجّل مجاناً واكتب اسم المنتج وميزانيتك، وسينظر فريقنا في المتاجر الشريكة المتاحة لتوفير رابط مناسب.',
    conciergeNameLabel: 'الاسم الكامل',
    conciergeEmailLabel: 'البريد الإلكتروني (تسجيل مجاني)',
    conciergeProductLabel: 'اسم المنتج أو مواصفاته',
    conciergeBudgetLabel: 'الميزانية التقريبية ($ دولار)',
    conciergeSubmitBtn: 'سجّل مجاناً واطلب المنتج',
    conciergeSuccessTitle: 'تم استلام طلبك وتسجيلك مجاناً!',
    conciergeSuccessBody:
      'سيراجع فريقنا المتاجر العالمية، وعند توفير خيار مناسب سيظهر في قسم ترشيحات بطلب الزوار.',
    fulfilledDealsTitle: 'ترشيحات تم توفيرها بطلب الزوار',
    fulfilledDealsSubtitle:
      'أحدث المنتجات التي وفرنا روابطها بناءً على طلبات المتسوقين (الأسعار قابلة للتغيير)',
    requestedBy: 'بطلب من',
    targetBudget: 'الميزانية',
    foundBestPrice: 'السعر المفحوص',
    cheaperAltBtn: '💸 بدائل اقتصادية مشابهة',
    premiumAltBtn: '👑 نسخ احترافية أعلى',
    priceAlternativesLabel: 'بدائل الفئات السعرية',
    markFulfilledBtn: '✅ تم جلب العرض',
    fulfilledStatus: 'تم الجلب',
    pendingStatus: 'قيد البحث',
    newsletterTitle:
      '📬 لا تفوّت أي منتج ذكي يستحق الاقتناء — سجّل بريدك الإلكتروني مجاناً ليصلك كل جديد ومفيد لحياتك اليومية مع ملخص المميزات والعيوب!',
    newsletterSubtitle:
      'رسالة مختصرة ومفيدة فقط عند ترشيح منتج عملي مميز لحياتك اليومية — مع العيوب الصريحة وطريقة التشغيل وروابط المتاجر.',
    newsletterEmailPlaceholder: 'أدخل بريدك الإلكتروني...',
    newsletterSubscribeBtn: 'اشترك مجاناً',
    newsletterSuccess: 'تم اشتراكك بنجاح! مرحباً بك في نشرة نوفا بيكس الذكية.',
    newsletterAlreadySubscribed: 'بريدك الإلكتروني مشترك بالفعل في نشرة نوفا بيكس.',
    newsletterTab: 'النشرة البريدية والمشتركون',
    newsletterCopyAll: '📋 نسخ جميع الإيميلات',
    newsletterCopiedAll: 'تم نسخ جميع الإيميلات!',
    newsletterExportCsv: '📥 تصدير CSV',
    newsletterSelectProduct: 'اختر المنتج لصياغة الرسالة',
    newsletterCopyMessage: 'نسخ نص الرسالة',
    newsletterCopiedMessage: 'تم نسخ الرسالة!',
    newsletterOpenMailto: 'فتح في تطبيق البريد للإرسال للجميع (mailto BCC)',
    newsletterSubjectLabel: 'عنوان الرسالة',
    newsletterMessageLabel: 'نص الرسالة البريدية الجاهزة للإرسال',
    newsletterEmpty: 'لا يوجد مشتركون في النشرة البريدية حتى الآن.',
    expertConsensusTitle: 'ملخص التقييمات ومزايا المنتج',
    expertConsensusShort: 'ملخص التقييمات ومزايا المنتج',
    expertSourceLink: '',
  },
};


/* ============================================================================
 * 3. SEED CATALOG & DEFAULT SETTINGS
 * ============================================================================ */

export const DEFAULT_SETTINGS: SiteSettings = {
  gscVerificationCode: '',
  siteUrl: '',
  dealEndsAt: new Date(Date.now() + 18 * 60 * 60 * 1000).toISOString(),
};

export const SEED_PRODUCTS: Product[] = [
  {
    id: 'np-hub-01',
    slug: 'aether-ambient-home-hub',
    nameEn: 'Aether Ambient Matter Hub & Air Monitor',
    nameAr: 'مركز إيثير الذكي للتحكم بالمنزل ومراقبة الهواء',
    category: 'smart-home',
    descriptionEn:
      'Eliminates fragmented smart-home apps by unifying lights, climate, locks, and indoor air quality on one glare-free desk display.',
    descriptionAr:
      'يغنيك عن تعدد التطبيقات عبر توحيد الإضاءة والتكييف والأقفال وجودة الهواء في شاشة مكتبية هادئة خالية من التوهج.',
    whyPickedEn:
      'Unlike cloud-locked hubs that slow down or charge monthly fees, Aether runs Thread and Matter automations locally while tracking CO2 levels accurately.',
    whyPickedAr:
      'على عكس مراكز التحكم المعتمدة على السحابة والرسوم الشهرية، يعمل إيثير محلياً بمعيار Matter و Thread مع دقة فائقة في قياس جودة الهواء.',
    prosEn: [
      'Local Matter & Thread routing with near-instant response',
      'Built-in medical-grade CO2, temperature & humidity sensors',
      'Glare-free adaptive e-paper style OLED panel',
    ],
    prosAr: [
      'تشغيل محلي فائق السرعة عبر معيار Matter و Thread',
      'حساسات مدمجة عالية الدقة لثاني أكسيد الكربون والحرارة والرطوبة',
      'شاشة مريحة للعين خالية من التوهج ليلاً ونهاراً',
    ],
    consEn: [
      'Requires USB-C wall power (no internal battery)',
      'Does not support legacy Zigbee 1.0 bulbs without bridge',
    ],
    consAr: [
      'يتطلب توصيلاً دائماً بكابل USB-C (بدون بطارية داخلية)',
      'لا يدعم لمبات Zigbee 1.0 القديمة مباشرة بدون جسر',
    ],
    setupGuideEn:
      '1. Plug the included 5V/2A USB-C adapter into a constant wall outlet (not a switched socket).\n2. Wait 45 seconds for initial Matter calibration, then scan the QR code on the bottom plate using Apple Home or Google Home.\n3. Allow 24 hours in a ventilated room for the CO2 sensor baseline to auto-calibrate.',
    setupGuideAr:
      '1. وصّل المحول المرفق 5V/2A بمنفذ كهرباء دائم (وليس بمقبس يُفصل بالمفتاح).\n2. انتظر 45 ثانية لمعايرة النظام ثم امسح رمز QR أسفل القاعدة عبر تطبيق Apple Home أو Google Home.\n3. اترك الجهاز 24 ساعة في غرفة مهواة ليُتم حساس CO2 المعايرة التلقائية بدقة.',
    highlightsEn: [
      'Works natively with Apple Home, Google, Alexa & Matter',
      'Built-in CO2, temperature & humidity precision sensors',
      'Zero monthly subscription — local edge automation',
    ],
    highlightsAr: [
      'متوافق بالكامل مع Apple Home و Google و Alexa ومعيار Matter',
      'حساسات مدمجة بدقة عالية لقياس ثاني أكسيد الكربون والحرارة والرطوبة',
      'بدون أي اشتراكات شهرية — أتمتة محلية سريعة وآمنة',
    ],
    priceUsd: 134,
    originalPriceUsd: 199,
    rating: 4.9,
    reviewCount: 1840,
    storeName: 'AliExpress',
    affiliateUrl: 'https://www.aliexpress.com/wholesale?SearchText=matter+smart+home+hub+display',
    storeOffers: [
      {
        storeName: 'Amazon',
        priceUsd: 149,
        affiliateUrl: 'https://www.amazon.com/s?k=matter+smart+home+hub+display',
      },
      {
        storeName: 'Walmart',
        priceUsd: 154,
        affiliateUrl: 'https://www.walmart.com/search?q=matter+smart+home+hub',
      },
      {
        storeName: 'eBay',
        priceUsd: 142,
        affiliateUrl: 'https://www.ebay.com/sch/i.html?_nkw=matter+smart+home+hub',
      },
      {
        storeName: 'AliExpress',
        priceUsd: 134,
        affiliateUrl: 'https://www.aliexpress.com/wholesale?SearchText=matter+smart+home+hub+display',
      },
      {
        storeName: 'Temu',
        priceUsd: 139,
        affiliateUrl: 'https://www.temu.com/search_result.html?search_key=smart%20home%20hub',
      },
    ],
    imageUrl: '/src/assets/images/hero_smart_ambient_hub_1796346653928.jpg',
    cheaperAlternativeUrl: 'https://www.aliexpress.com/wholesale?SearchText=budget+tuya+zigbee+smart+hub',
    premiumVersionUrl: 'https://www.amazon.com/s?k=apple+homepod+smart+home+controller+pro',
    expertSource: 'NYT Wirecutter',
    expertSummaryEn:
      'Lab tests praised sub-200ms local Thread switching and ±25ppm CO2 accuracy, though noted legacy Zigbee 1.0 bulbs require an extra bridge.',
    expertSummaryAr:
      'أشادت اختبارات المختبر بسرعة استجابة Thread المحلية (<200ms) ودقة مستشعر CO2، مع الإشارة إلى حاجة لمبات Zigbee 1.0 القديمة لجسر إضافي.',
    expertUrl: 'https://www.nytimes.com/wirecutter/',
    isProductOfTheDay: true,
    isWeeklyTrend: true,
    isEditorsChoice: true,
    createdAt: '2026-11-28T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'np-air-02',
    slug: 'aeros-hepa-smart-purifier',
    nameEn: 'Aeros Pro Whisper HEPA-13 Air Purifier',
    nameAr: 'منقي الهواء الذكي إيروس برو بفلتر HEPA-13',
    category: 'smart-home',
    descriptionEn:
      'Captures 99.97% of allergens, fine dust, and cooking odors while running at a library-quiet 21dB through the night.',
    descriptionAr:
      'ينقي 99.97% من مسببات الحساسية والغبار الدقيق وروائح الطبخ بهدوء تام يصل إلى 21 ديسيبل طوال الليل.',
    whyPickedEn:
      'Tested against leading bedroom purifiers, Aeros delivers true H13 medical filtration with affordable replacement filters and silent brushless motor.',
    whyPickedAr:
      'يتفوق بأداء ترشيح طبي H13 حقيقي مع محرك صامت وتكلفة فلاتر بديلة اقتصادية مقارنة بالمنافسين.',
    prosEn: [
      'Whisper-quiet 21dB sleep mode',
      'Laser PM2.5 sensor auto-scales fan speed',
      'Washable pre-filter extends HEPA lifespan',
    ],
    prosAr: [
      'وضع نوم هادئ للغاية بمستوى 21 ديسيبل',
      'حساس ليزر PM2.5 يضبط السرعة تلقائياً',
      'فلتر أولي قابل للغسل يطيل عمر الفلتر الأساسي',
    ],
    consEn: [
      'Replacement H13 filters sold separately every 8 months',
    ],
    consAr: [
      'الفلاتر البديلة تُستبدل كل 8 أشهر وتُشترى بشكل منفصل',
    ],
    setupGuideEn:
      '1. Twist open the bottom cover and remove the plastic protective wrap sealed around the HEPA-13 cylinder (commonly missed!).\n2. Place at least 30 cm away from walls or curtains for 360° airflow intake.\n3. Press Auto Mode to let the laser sensor adjust fan speed silently at night.',
    setupGuideAr:
      '1. أدر الغطاء السفلي وانزع الغلاف البلاستيكي الشفاف المحيط بأسطوانة الفلتر قبل التشغيل (خطأ شائع يغفله الكثيرون).\n2. ضع الجهاز على مسافة 30 سم على الأقل بعيداً عن الجدران والستائر.\n3. فعّل الوضع التلقائي (Auto) ليضبط حساس الليزر سرعة التنقية بهدوء تام ليلاً.',
    highlightsEn: [
      'True medical-grade H13 HEPA + activated carbon core',
      'Auto-adjusts fan speed via laser PM2.5 particle sensor',
      'Covers bedrooms and studios up to 540 sq ft',
    ],
    highlightsAr: [
      'فلتر HEPA H13 حقيقي مع طبقة كربون نشط لإزالة الروائح',
      'ضبط تلقائي لسرعة المروحة عبر حساس ليزر للغبار الدقيق',
      'يغطي غرف النوم والمعيشة حتى 50 متر مربع بكفاءة عالية',
    ],
    priceUsd: 112,
    originalPriceUsd: 169,
    rating: 4.8,
    reviewCount: 920,
    storeName: 'Temu',
    affiliateUrl: 'https://www.temu.com/search_result.html?search_key=hepa%20smart%20air%20purifier',
    storeOffers: [
      {
        storeName: 'Amazon',
        priceUsd: 129,
        affiliateUrl: 'https://www.amazon.com/s?k=hepa+13+smart+air+purifier',
      },
      {
        storeName: 'Walmart',
        priceUsd: 124,
        affiliateUrl: 'https://www.walmart.com/search?q=hepa+13+smart+air+purifier',
      },
      {
        storeName: 'eBay',
        priceUsd: 119,
        affiliateUrl: 'https://www.ebay.com/sch/i.html?_nkw=hepa+13+smart+air+purifier',
      },
      {
        storeName: 'Temu',
        priceUsd: 112,
        affiliateUrl: 'https://www.temu.com/search_result.html?search_key=hepa%20smart%20air%20purifier',
      },
    ],
    imageUrl: '/src/assets/images/product_smart_air_purifier_1796346654791.jpg',
    cheaperAlternativeUrl: 'https://www.temu.com/search_result.html?search_key=compact%20hepa%20air%20purifier',
    premiumVersionUrl: 'https://www.amazon.com/s?k=dyson+purifier+hepa+pro',
    expertSource: 'RTINGS Lab',
    expertSummaryEn:
      'Chamber tests verified 99.9% PM2.5 removal in 22 minutes at an ultra-quiet 21dB sleep floor; replacement H13 filters add annual upkeep cost.',
    expertSummaryAr:
      'أثبتت اختبارات الغرفة المغلقة تنقية 99.9% من الجسيمات الدقيقة خلال 22 دقيقة بهدوء 21 ديسيبل، مع ملاحظة تكلفة استبدال الفلتر كل 8 أشهر.',
    expertUrl: 'https://www.rtings.com/',
    isProductOfTheDay: false,
    isWeeklyTrend: true,
    isEditorsChoice: true,
    createdAt: '2026-11-26T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'np-kettle-03',
    slug: 'barista-pid-gooseneck-kettle',
    nameEn: 'Stagg-Style PID Precision Gooseneck Kettle',
    nameAr: 'غلاية القهوة المختصة عنق الإوزة بتحكم حراري PID',
    category: 'kitchen',
    descriptionEn:
      'Solves bitter or under-extracted pour-over coffee with 1-degree PID thermal stability and a balanced slow-pour spout.',
    descriptionAr:
      'تنهي مشكلة مرارة القهوة أو ضعف استخلاصها بفضل ثبات حراري دقيق بدرجة واحدة وفوهة سكب متوازنة.',
    whyPickedEn:
      'Its counterweighted handle and laminar flow spout give barista-level pour control at nearly half the price of boutique specialty brands.',
    whyPickedAr:
      'يمنحك المقبض المتوازن وفوهة السكب الدقيقة تحكماً احترافياً في تحضير القهوة بنصف سعر الماركات الفاخرة التقليدية.',
    prosEn: [
      '1-degree PID temperature lock & 60-minute hold',
      'Built-in OLED brew stopwatch on base',
      '304 surgical-grade stainless steel interior',
    ],
    prosAr: [
      'ثبات حراري بدرجة واحدة مع حفظ الحرارة لمدة 60 دقيقة',
      'مؤقت استخلاص مدمج بشاشة OLED في القاعدة',
      'هيكل داخلي من الستانلس ستيل الغذائي 304',
    ],
    consEn: [
      '0.9L capacity is ideal for 1–3 cups rather than large tea parties',
    ],
    consAr: [
      'سعة 0.9 لتر مثالية لـ 1–3 أكواب وليست للتجمعات الكبيرة',
    ],
    setupGuideEn:
      '1. Fill with filtered water between the MIN and 0.9L MAX markers to prevent boil-over.\n2. Rotate the base dial to 93°C (200°F) for light/medium pour-over coffee, and toggle HOLD on the rear switch.\n3. Descale monthly using 1 tbsp citric acid in warm water—never immerse the power base.',
    setupGuideAr:
      '1. املأ الغلاية بماء مفلتر بين علامتي MIN و 0.9L MAX لتجنب الفوران.\n2. اضبط القرص الدوار على 93° مئوية لقهوة التقطير المختصة وفعّل مفتاح HOLD الخلفي لتثبيت الحرارة.\n3. أزل الترسبات شهرياً بملعقة صغيرة من حمض الليمون مع ماء دافئ، ولا تغمر القاعدة بالماء أبداً.',
    highlightsEn: [
      'Degree-by-degree PID control from 104°F to 212°F',
      '60-minute hold mode & integrated brew stopwatch',
      'Counterbalanced solid walnut ergonomic handle',
    ],
    highlightsAr: [
      'تحكم حراري رقمي دقيق من 40° إلى 100° مئوية',
      'مؤقت استخلاص مدمج ووضع حفظ الحرارة لمدة 60 دقيقة',
      'مقبض خشب جوز متوازن لسكب مريح وثابت',
    ],
    priceUsd: 99,
    originalPriceUsd: 155,
    rating: 4.9,
    reviewCount: 2310,
    storeName: 'Temu',
    affiliateUrl: 'https://www.temu.com/search_result.html?search_key=pid%20gooseneck%20kettle',
    storeOffers: [
      {
        storeName: 'Amazon',
        priceUsd: 118,
        affiliateUrl: 'https://www.amazon.com/s?k=pid+gooseneck+electric+coffee+kettle',
      },
      {
        storeName: 'Walmart',
        priceUsd: 122,
        affiliateUrl: 'https://www.walmart.com/search?q=gooseneck+electric+coffee+kettle',
      },
      {
        storeName: 'eBay',
        priceUsd: 112,
        affiliateUrl: 'https://www.ebay.com/sch/i.html?_nkw=pid+gooseneck+electric+kettle',
      },
      {
        storeName: 'AliExpress',
        priceUsd: 104,
        affiliateUrl: 'https://www.aliexpress.com/wholesale?SearchText=pid+gooseneck+kettle',
      },
      {
        storeName: 'Temu',
        priceUsd: 99,
        affiliateUrl: 'https://www.temu.com/search_result.html?search_key=pid%20gooseneck%20kettle',
      },
    ],
    imageUrl: '/src/assets/images/product_precision_kettle_1796346654288.jpg',
    cheaperAlternativeUrl: 'https://www.aliexpress.com/wholesale?SearchText=budget+gooseneck+kettle',
    premiumVersionUrl: 'https://www.amazon.com/s?k=fellow+stagg+ekg+pro+studio+edition',
    expertSource: 'America’s Test Kitchen',
    expertSummaryEn:
      'Thermocouple testing confirmed ±1°F PID hold stability and laminar pour control, though the 0.9L kettle size limits multi-mug tea batches.',
    expertSummaryAr:
      'أكدت اختبارات الحراريات ثبات PID بدقة ±1 درجة وتدفق سكب متوازن، رغم أن سعة 0.9 لتر محدودة للتجمعات الكبيرة.',
    expertUrl: 'https://www.americastestkitchen.com/',
    isProductOfTheDay: false,
    isWeeklyTrend: true,
    isEditorsChoice: true,
    createdAt: '2026-11-25T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'np-garden-04',
    slug: 'hydroherb-countertop-garden',
    nameEn: 'HydroHerb 6-Pod Smart Countertop Garden',
    nameAr: 'حديقة المطبخ المائية الذكية HydroHerb لـ 6 شتلات',
    category: 'gardening',
    descriptionEn:
      'Turns any kitchen counter into a zero-soil herb farm—grow fresh basil, mint, and cherry tomatoes 3x faster year-round.',
    descriptionAr:
      'تحوّل أي زاوية في المطبخ إلى مزرعة أعشاب نظيفة بدون تربة — تنمو الريحان والنعناع أسرع بـ 3 أضعاف طوال العام.',
    whyPickedEn:
      'Zero messy soil, automatic light cycles, and an ultra-quiet water pump make fresh culinary herbs effortless even in shaded apartments.',
    whyPickedAr:
      'زراعة نظيفة تماماً بدون تربة مع دورة إضاءة أوتوماتيكية ومضخة صامتة تناسب الشقق ذات الإضاءة الطبيعية المحدودة.',
    prosEn: [
      'Grows herbs up to 3x faster than potted soil',
      'Height-adjustable aluminum LED arm',
      'Low-water alert indicator prevents dry roots',
    ],
    prosAr: [
      'نمو أسرع بـ 3 أضعاف مقارنة بالزراعة التقليدية في التربة',
      'ذراع إضاءة LED من الألمنيوم قابل لتعديل الارتفاع',
      'تنبيه انخفاض مستوى الماء لحماية الجذور',
    ],
    consEn: [
      'Best suited for compact herbs and leafy greens, not deep root crops',
    ],
    consAr: [
      'مخصصة للأعشاب والورقيات ولا تناسب المحاصيل الجذرية الكبيرة',
    ],
    setupGuideEn:
      '1. Fill the reservoir to the 4L mark and add Cap A + Cap B liquid nutrients.\n2. Drop seed sponges into baskets, lower the LED hood to its lowest notch (10 cm above pods), and place clear domes on top until sprouts touch them.\n3. Select Herbs/Veg mode for the automatic 16h-on / 8h-off cycle.',
    setupGuideAr:
      '1. املأ الخزان حتى علامة 4 لتر وأضف غطاءً من محلول المغذيات A و B.\n2. ضع الإسفنجات في السلال، وأنزل ذراع الإضاءة لأقرب مستوى (10 سم) مع الأغطية الشفافة حتى يبدأ الإنبات.\n3. اختر وضع Herbs/Veg لتشغيل دورة الإضاءة التلقائية (16 ساعة عمل / 8 ساعات راحة).',
    highlightsEn: [
      'Full-spectrum dimmable LED bar with automatic sunrise timer',
      'Whisper-quiet hydroponic pump circulates oxygenated nutrients',
      'Includes 6 biodegradable organic seed pods to start day one',
    ],
    highlightsAr: [
      'إضاءة LED طيفية كاملة مع مؤقت شروق وغروب تلقائي',
      'مضخة مائية صامتة توزع المغذيات والأكسجين للجذور',
      'تتضمن 6 كبسولات بذور عضوية جاهزة للزراعة فوراً',
    ],
    priceUsd: 78,
    originalPriceUsd: 119,
    rating: 4.8,
    reviewCount: 745,
    storeName: 'AliExpress',
    affiliateUrl: 'https://www.aliexpress.com/wholesale?SearchText=smart+hydroponic+herb+garden',
    storeOffers: [
      {
        storeName: 'Amazon',
        priceUsd: 89,
        affiliateUrl: 'https://www.amazon.com/s?k=smart+indoor+hydroponic+herb+garden',
      },
      {
        storeName: 'eBay',
        priceUsd: 85,
        affiliateUrl: 'https://www.ebay.com/sch/i.html?_nkw=indoor+hydroponic+herb+garden',
      },
      {
        storeName: 'AliExpress',
        priceUsd: 78,
        affiliateUrl: 'https://www.aliexpress.com/wholesale?SearchText=smart+hydroponic+herb+garden',
      },
      {
        storeName: 'Temu',
        priceUsd: 81,
        affiliateUrl: 'https://www.temu.com/search_result.html?search_key=hydroponic%20herb%20garden',
      },
    ],
    imageUrl: '/src/assets/images/product_hydroponic_garden_1796346654598.jpg',
    cheaperAlternativeUrl: 'https://www.temu.com/search_result.html?search_key=mini%20desktop%20herb%20planter',
    premiumVersionUrl: 'https://www.amazon.com/s?k=aerogarden+bounty+elite+smart+garden',
    expertSource: 'Consumer Reports',
    expertSummaryEn:
      '60-day germination trials yielded 2.8x faster basil growth vs. windowsill soil pots; tall fruiting plants eventually outgrow the 14-inch LED arm.',
    expertSummaryAr:
      'أظهرت تجارب 60 يوماً نمواً أسرع بـ 2.8 مرة للريحان مقارنة بالتربة، لكن النباتات الطويلة تتجاوز ارتفاع ذراع الإضاءة.',
    expertUrl: 'https://www.consumerreports.org/',
    isProductOfTheDay: false,
    isWeeklyTrend: true,
    isEditorsChoice: false,
    createdAt: '2026-11-24T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'np-camp-05',
    slug: 'alpine-brass-camping-lantern-kit',
    nameEn: 'Alpine Path 500-Lumen Lantern & Titanium Mug Kit',
    nameAr: 'فانوس التخييم القابل للشحن 500 لومن مع كوب التيتانيوم',
    category: 'travel',
    descriptionEn:
      'Replaces disposable batteries and dim camp lights with a waterproof 80-hour USB-C lantern that also tops up your phone.',
    descriptionAr:
      'يغنيك عن البطاريات التقليدية بإضاءة دافئة مقاومة للماء تدوم حتى 80 ساعة مع منفذ شحن طوارئ لهاتفك.',
    whyPickedEn:
      'Combines vintage brass-and-slate aesthetics with rugged IP65 weatherproofing and an internal 10,000mAh power bank.',
    whyPickedAr:
      'يجمع بين التصميم المعدني الأنيق والمتانة المقاومة للأمطار IP65 مع بطارية طوارئ بسعة 10,000mAh.',
    prosEn: [
      'Up to 80 hours runtime on warm camp glow mode',
      'Doubles as 10,000mAh USB-C emergency charger',
      'Includes ultralight 450ml pure titanium mug',
    ],
    prosAr: [
      'تشغيل حتى 80 ساعة على وضع الإضاءة الدافئة',
      'يعمل كباور بانك 10,000mAh لشحن الهاتف عبر USB-C',
      'يشمل كوب تيتانيوم خفيف جداً بسعة 450 مل',
    ],
    consEn: [
      'Slightly heavier than ultralight plastic headlamps due to brass trim',
    ],
    consAr: [
      'أثقل قليلاً من الكشافات البلاستيكية بسبب الهيكل المعدني الفاخر',
    ],
    setupGuideEn:
      '1. Fully charge via a 5V/2A USB-C cable (takes ~4.5 hours) before first trail trip—avoid high-voltage laptop chargers if not PD-negotiated.\n2. Turn the brass knob clockwise to shift smoothly from 2700K cozy amber to 5000K task light.\n3. Keep the rubber USB port seal tightly pressed after charging to preserve IP65 rain resistance.',
    setupGuideAr:
      '1. اشحن الفانوس بالكامل عبر كابل USB-C بقدرة 5V/2A (~4.5 ساعات) قبل الرحلة الأولى.\n2. أدر المفتاح النحاسي للتبديل السلس من الإضاءة الدافئة 2700K إلى الإضاءة الساطعة 5000K.\n3. تأكد من إغلاق سدادة السيليكون بإحكام بعد الشحن للحفاظ على مقاومة المطر IP65.',
    highlightsEn: [
      'Stepless warm-to-daylight rotary dimmer (2700K–5000K)',
      'IP65 weather-sealed housing + built-in 10,000mAh power bank',
      'Paired with ultralight 450ml pure titanium trail mug',
    ],
    highlightsAr: [
      'مفتاح دوّار لتدرج الإضاءة من الأصفر الدافئ إلى الأبيض الساطع',
      'مقاوم للأمطار والغبار IP65 مع بطارية 10,000mAh لشحن الجوال',
      'يأتي مع كوب تيتانيوم فائق الخفة بسعة 450 مل للرحلات',
    ],
    priceUsd: 66,
    originalPriceUsd: 95,
    rating: 4.9,
    reviewCount: 612,
    storeName: 'eBay',
    affiliateUrl: 'https://www.ebay.com/sch/i.html?_nkw=rechargeable+brass+camping+lantern',
    storeOffers: [
      {
        storeName: 'Amazon',
        priceUsd: 79,
        affiliateUrl: 'https://www.amazon.com/s?k=rechargeable+camping+lantern+power+bank',
      },
      {
        storeName: 'Walmart',
        priceUsd: 76,
        affiliateUrl: 'https://www.walmart.com/search?q=rechargeable+camping+lantern',
      },
      {
        storeName: 'eBay',
        priceUsd: 66,
        affiliateUrl: 'https://www.ebay.com/sch/i.html?_nkw=rechargeable+brass+camping+lantern',
      },
      {
        storeName: 'AliExpress',
        priceUsd: 69,
        affiliateUrl: 'https://www.aliexpress.com/wholesale?SearchText=retro+camping+lantern+usb+c',
      },
    ],
    imageUrl: '/src/assets/images/product_camping_lantern_1796346656581.jpg',
    cheaperAlternativeUrl: 'https://www.aliexpress.com/wholesale?SearchText=compact+led+camping+light',
    premiumVersionUrl: 'https://www.amazon.com/s?k=barebones+beacon+pro+camping+lantern',
    expertSource: 'OutdoorGearLab',
    expertSummaryEn:
      'Field testing validated 78-hour low-beam runtime and reliable IP65 rain sealing; brass frame weighs slightly more than plastic lanterns.',
    expertSummaryAr:
      'أثبتت الاختبارات الميدانية تشغيلاً متواصلاً لـ 78 ساعة وعزلاً ممتازاً للأمطار IP65، بينما يزن الهيكل المعدني أكثر من الفوانيس البلاستيكية.',
    expertUrl: 'https://www.outdoorgearlab.com/',
    isProductOfTheDay: false,
    isWeeklyTrend: false,
    isEditorsChoice: true,
    createdAt: '2026-11-23T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'np-dock-06',
    slug: 'qi2-aluminum-3in1-magnetic-dock',
    nameEn: 'Flux 3-in-1 Qi2 Machined Aluminum Magnetic Dock',
    nameAr: 'منصة الشحن المغناطيسية Flux 3 في 1 من الألمنيوم المؤكسد',
    category: 'smartphone',
    descriptionEn:
      'Clears tangled nightstand cables forever by fast-charging your phone, earbuds, and watch simultaneously on weighted aluminum.',
    descriptionAr:
      'تنهي فوضى الأسلاك بجانب السرير عبر شحن الهاتف والسماعة والساعة لاسلكياً بسرعة 15 واط على قاعدة ألمنيوم متينة.',
    whyPickedEn:
      'Official Qi2 certification delivers full 15W magnetic fast charging at a significantly lower cost than flagship retail accessories.',
    whyPickedAr:
      'شحن مغناطيسي معتمد Qi2 بقدرة 15 واط كاملة بسعر أقل بكثير من إكسسوارات الشركات الأصلية.',
    prosEn: [
      'True 15W Qi2 certified magnetic fast charging',
      'Heavy CNC aluminum base enables one-handed phone removal',
      'Includes 30W GaN wall adapter & braided cable',
    ],
    prosAr: [
      'شحن سريع حقيقي Qi2 بقدرة 15 واط',
      'قاعدة ألمنيوم ثقيلة تمنع تحرك المنصة عند نزع الهاتف',
      'تشمل محول GaN بقدرة 30 واط وكابل مضفر',
    ],
    consEn: [
      'Requires MagSafe/Qi2 compatible case for non-magnetic Android phones',
    ],
    consAr: [
      'تتطلب غطاءً مغناطيسياً لهواتف أندرويد غير المزودة بحلقة Qi2',
    ],
    setupGuideEn:
      '1. Use ONLY the included 30W+ GaN adapter and braided USB-C cable—older 5W/12W phone bricks will throttle charging and cause standby blinking.\n2. Align your phone squarely onto the magnetic ring until it snaps and engages 15W Qi2 fast mode.\n3. Flip the watch puck flat for travel or tilt it to 90° for nightstand clock mode.',
    setupGuideAr:
      '1. استخدم محول GaN المرفق بقدرة 30 واط أو أعلى حصراً — الشواحن القديمة 5W/12W تسبب بطء الشحن ووميض المؤشر.\n2. ثبّت الهاتف في مركز الحلقة المغناطيسية لتفعيل الشحن السريع Qi2 بقدرة 15 واط.\n3. افتح قرص الساعة بزاوية 90° لوضع الساعة الليلية أو اطوِه عند السفر.',
    highlightsEn: [
      'Official Qi2 15W fast magnetic alignment for iPhone & Android',
      'Solid weighted CNC aluminum base stays put for one-hand removal',
      'Includes braided USB-C cable & 30W GaN travel adapter',
    ],
    highlightsAr: [
      'شحن مغناطيسي سريع معتمد Qi2 بقدرة 15 واط للهواتف الحديثة',
      'قاعدة ألمنيوم ثقيلة تسمح بنزع الهاتف بيد واحدة بسهولة',
      'تشمل كابل USB-C مضفر وشاحن جداري GaN بقدرة 30 واط',
    ],
    priceUsd: 79,
    originalPriceUsd: 125,
    rating: 4.9,
    reviewCount: 1490,
    storeName: 'Amazon',
    affiliateUrl: 'https://www.amazon.com/s?k=qi2+3+in+1+aluminum+magnetic+charging+stand',
    storeOffers: [
      {
        storeName: 'Amazon',
        priceUsd: 79,
        affiliateUrl: 'https://www.amazon.com/s?k=qi2+3+in+1+aluminum+magnetic+charging+stand',
      },
      {
        storeName: 'Walmart',
        priceUsd: 84,
        affiliateUrl: 'https://www.walmart.com/search?q=qi2+3+in+1+magnetic+charging+stand',
      },
      {
        storeName: 'eBay',
        priceUsd: 82,
        affiliateUrl: 'https://www.ebay.com/sch/i.html?_nkw=qi2+3+in+1+magnetic+charging+stand',
      },
      {
        storeName: 'AliExpress',
        priceUsd: 81,
        affiliateUrl: 'https://www.aliexpress.com/wholesale?SearchText=qi2+3+in+1+magnetic+charger',
      },
    ],
    imageUrl: '/src/assets/images/product_magnetic_dock_1796346655864.jpg',
    cheaperAlternativeUrl: 'https://www.temu.com/search_result.html?search_key=3%20in%201%20magnetic%20charger%20stand',
    premiumVersionUrl: 'https://www.amazon.com/s?k=belkin+boostcharge+pro+qi2+3+in+1',
    expertSource: 'Tom’s Guide Lab',
    expertSummaryEn:
      'Thermal imaging measured a cool 37°C peak at full 15W Qi2 fast charging; requires a MagSafe/Qi2 case for non-magnetic Android phones.',
    expertSummaryAr:
      'سجل التصوير الحراري حرارة منخفضة (37°م) عند شحن Qi2 الكامل بقدرة 15 واط، لكنه يتطلب كفراً مغناطيسياً لهواتف أندرويد.',
    expertUrl: 'https://www.tomsguide.com/',
    isProductOfTheDay: false,
    isWeeklyTrend: true,
    isEditorsChoice: true,
    createdAt: '2026-11-22T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
];

/* ============================================================================
 * 4. PRICE, SEO & SITEMAP UTILITIES
 * ============================================================================ */

export function formatPrice(priceUsd: number, currency: Currency): string {
  const cfg = CURRENCY_RATES[currency];
  const converted = priceUsd * cfg.rate;
  if (currency === 'AED') {
    return `${cfg.symbol}${Math.round(converted).toLocaleString('en-US')}`;
  }
  const hasCents = Math.abs(converted % 1) > 0.01;
  return `${cfg.symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  })}`;
}

export function shouldShowLivePrice(
  product: { hideFixedPrice?: boolean; priceUsd?: number },
  offer?: { priceUsd?: number }
): boolean {
  if (product.hideFixedPrice) return true;
  const numericPrice = offer !== undefined ? offer.priceUsd : product.priceUsd;
  return !Number.isFinite(numericPrice) || (numericPrice ?? 0) <= 0;
}

function sortOffersPreferringPriced(offers: StoreOffer[]): StoreOffer[] {
  return [...offers].sort((a, b) => {
    const aHasPrice = Number.isFinite(a.priceUsd) && a.priceUsd > 0;
    const bHasPrice = Number.isFinite(b.priceUsd) && b.priceUsd > 0;
    if (aHasPrice && bHasPrice) return a.priceUsd - b.priceUsd;
    if (aHasPrice && !bHasPrice) return -1;
    if (!aHasPrice && bHasPrice) return 1;
    return 0;
  });
}

export function getSortedStoreOffers(product: Product): StoreOffer[] {
  const offers =
    Array.isArray(product.storeOffers) && product.storeOffers.length > 0
      ? product.storeOffers
      : [
          {
            storeName: product.storeName,
            priceUsd: product.priceUsd,
            affiliateUrl: product.affiliateUrl,
          },
        ];
  return sortOffersPreferringPriced(offers);
}

export function getBestStoreOffer(product: Product): StoreOffer {
  return getSortedStoreOffers(product)[0];
}

export function getDirectProductUrl(product: Product, siteUrl?: string): string {
  const base =
    siteUrl && siteUrl.trim()
      ? siteUrl.trim().replace(/\/+$/, '')
      : typeof window !== 'undefined'
        ? window.location.origin
        : 'https://novapicks.pages.dev';
  return `${base}/?product=${encodeURIComponent(product.id)}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback below
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}

export const DEFAULT_LAST_PRICE_CHECKED = 'Dec 16, 2026';

export function getLastPriceChecked(product?: Pick<Product, 'lastPriceChecked'> | null): string {
  const val = product?.lastPriceChecked?.trim();
  return val || DEFAULT_LAST_PRICE_CHECKED;
}

export function normalizeProductCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase().replace(/[\s-]+/g, '');
}

export function isExcludedFromDefaultTodaysPicks(product: Product): boolean {
  const haystack = `${product.nameEn} ${product.nameAr} ${product.slug}`.toLowerCase();
  return (
    /\btv\s*stand\b/.test(haystack) ||
    /\bmini\s*fridge\b/.test(haystack) ||
    /\belectric\s*hot\s*pot\b/.test(haystack) ||
    /\bhot\s*pot\b/.test(haystack) ||
    haystack.includes('حامل تلفزيون') ||
    haystack.includes('ثلاجة صغيرة') ||
    haystack.includes('قدر كهربائي')
  );
}

export function getActiveCatalogStores(products: Product[]): StoreName[] {
  const counts = new Map<StoreName, number>();
  for (const product of products) {
    const offers = getSortedStoreOffers(product);
    for (const offer of offers) {
      if (typeof offer.affiliateUrl === 'string' && /^https?:\/\//i.test(offer.affiliateUrl.trim())) {
        counts.set(offer.storeName, (counts.get(offer.storeName) || 0) + 1);
      }
    }
  }
  return GLOBAL_STORES.filter((store) => (counts.get(store) || 0) > 0).sort(
    (a, b) => (counts.get(b) || 0) - (counts.get(a) || 0)
  );
}

const SEARCH_SYNONYM_GROUPS: string[][] = [
  ['cordless vacuum', 'stick vacuum', 'handheld vacuum', 'vacuum cleaner', 'مكنسة لاسلكية', 'مكنسة'],
  ['neck massager', 'shoulder massager', 'cervical massager', 'shiatsu massager', 'مدلك رقبة', 'مساج'],
  ['smart scale', 'body scale', 'weight scale', 'digital scale', 'ميزان ذكي'],
  ['doorbell', 'video doorbell', 'smart doorbell', 'camera doorbell', 'جرس ذكي'],
  ['charger', 'charging station', 'power bank', 'magsafe', 'wireless charger', 'شاحن'],
  ['hydroponic', 'planter', 'herb garden', 'grow light', 'زراعة مائية'],
  ['pet', 'dog', 'cat', 'feeder', 'fountain', 'grooming', 'litter', 'حيوانات'],
  ['coffee', 'espresso', 'kettle', 'blender', 'kitchen', 'air fryer', 'مطبخ'],
  ['camping', 'travel', 'luggage', 'backpack', 'portable', 'lantern', 'سفر', 'تخييم'],
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeTerm(haystack: string, term: string): boolean {
  if (!term) return false;
  if (/^[a-z0-9\s-]+$/i.test(term)) {
    const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(term)}(?:$|[^a-z0-9])`, 'i');
    return pattern.test(haystack);
  }
  return haystack.includes(term);
}

function expandSearchQueryTerms(rawQuery: string): { tokens: string[]; phrases: string[] } {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized) return { tokens: [], phrases: [] };

  const baseTokens = normalized
    .split(/[\s,;|/\\+]+/)
    .map((tok) => tok.trim())
    .filter((tok) => tok.length > 0);

  const phrases = new Set<string>([normalized]);
  const tokens = new Set<string>(baseTokens);

  for (const group of SEARCH_SYNONYM_GROUPS) {
    const matched = group.some(
      (syn) => normalized.includes(syn) || baseTokens.some((tok) => tok.length >= 3 && syn.includes(tok))
    );
    if (matched) {
      for (const syn of group) {
        phrases.add(syn);
        for (const sub of syn.split(/\s+/)) {
          if (sub.length >= 2) tokens.add(sub);
        }
      }
    }
  }

  return { tokens: [...tokens], phrases: [...phrases] };
}

export interface SearchCatalogResult {
  matches: Product[];
  closestPicks: Product[];
  usedFallback: boolean;
}

export function searchCatalogProducts(products: Product[], rawQuery: string): SearchCatalogResult {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized) {
    return { matches: products, closestPicks: [], usedFallback: false };
  }

  const normalizedCodeQuery = normalizeProductCode(rawQuery);
  const hasExactCodeMatch =
    normalizedCodeQuery.length > 0 &&
    products.some(
      (p) =>
        normalizeProductCode(p.code) === normalizedCodeQuery ||
        (p.searchKeywords || '')
          .split(/[\s,;|]+/)
          .some((k) => normalizeProductCode(k) === normalizedCodeQuery)
    );
  const looksLikeProductCode = /^[A-Z]{2,}\d+[A-Z0-9]*$/.test(normalizedCodeQuery);

  // Strict code-query isolation: exact normalized code ranks #1 (+10000) and never leaks substring matches
  if (hasExactCodeMatch || looksLikeProductCode) {
    const codeMatches: Array<{ product: Product; index: number; score: number }> = [];
    products.forEach((p, index) => {
      const productCode = normalizeProductCode(p.code);
      const keywordTokens = (p.searchKeywords || '')
        .split(/[\s,;|]+/)
        .map((k) => normalizeProductCode(k))
        .filter(Boolean);

      if (productCode && productCode === normalizedCodeQuery) {
        codeMatches.push({ product: p, index, score: 10000 });
      } else if (keywordTokens.includes(normalizedCodeQuery)) {
        codeMatches.push({ product: p, index, score: 5000 });
      }
    });

    if (codeMatches.length > 0) {
      codeMatches.sort((a, b) => b.score - a.score || a.index - b.index);
      return {
        matches: codeMatches.map((e) => e.product),
        closestPicks: [],
        usedFallback: false,
      };
    }

    const fallback = products
      .filter((p) => !isExcludedFromDefaultTodaysPicks(p))
      .slice(0, 3);
    return {
      matches: [],
      closestPicks: fallback.length > 0 ? fallback : products.slice(0, 3),
      usedFallback: true,
    };
  }

  const { tokens, phrases } = expandSearchQueryTerms(normalized);
  const directTokens = normalized
    .split(/[\s,;|/\\+]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const scored = products.map((p, index) => {
    const catMeta = CATEGORIES.find((c) => c.id === p.category);
    const storeNames = (p.storeOffers || []).map((o) => o.storeName.toLowerCase()).join(' ');
    const codeText = `${p.code || ''} ${p.searchKeywords || ''}`.toLowerCase();
    const titleOnlyText = `${p.nameEn} ${p.nameAr}`.toLowerCase();
    const titleText = `${p.nameEn} ${p.nameAr} ${p.slug} ${p.id}`.toLowerCase();
    const categoryText = catMeta
      ? `${catMeta.id} ${catMeta.labelEn} ${catMeta.labelAr} ${catMeta.shortEn} ${catMeta.shortAr}`.toLowerCase()
      : p.category.toLowerCase();
    const bodyText = [
      p.descriptionEn,
      p.descriptionAr,
      p.whyPickedEn,
      p.whyPickedAr,
      ...(p.prosEn || []),
      ...(p.prosAr || []),
      ...(p.consEn || []),
      ...(p.consAr || []),
      ...(p.highlightsEn || []),
      ...(p.highlightsAr || []),
      p.storeName,
      storeNames,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const fullText = `${codeText} ${titleText} ${categoryText} ${bodyText}`;

    let score = 0;

    if (titleOnlyText.includes(normalized)) {
      score += 90;
    } else if (bodyText.includes(normalized)) {
      score += 35;
    }

    for (const phrase of phrases) {
      if (phrase !== normalized && titleOnlyText.includes(phrase)) {
        score += 45;
      } else if (phrase !== normalized && fullText.includes(phrase)) {
        score += 25;
      }
    }

    let directTokenHits = 0;
    for (const tok of directTokens) {
      if (containsWholeTerm(titleOnlyText, tok)) {
        score += 35;
        directTokenHits += 1;
      } else if (containsWholeTerm(codeText, tok)) {
        score += 25;
        directTokenHits += 1;
      } else if (containsWholeTerm(`${categoryText} ${bodyText}`, tok)) {
        score += 12;
        directTokenHits += 1;
      } else if (titleOnlyText.includes(tok) && tok.length >= 5) {
        score += 10;
        directTokenHits += 1;
      }
    }

    for (const tok of tokens) {
      if (!directTokens.includes(tok) && containsWholeTerm(fullText, tok)) {
        score += 6;
      }
    }

    const isExactMatch =
      score >= 45 ||
      (directTokens.length > 0 && directTokenHits === directTokens.length);

    return { product: p, index, score, isExactMatch };
  });

  const exactMatches = scored
    .filter((item) => item.isExactMatch)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((item) => item.product);

  if (exactMatches.length > 0) {
    return { matches: exactMatches, closestPicks: [], usedFallback: false };
  }

  const partialMatches = scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 3)
    .map((item) => item.product);

  const closestPicks =
    partialMatches.length >= 3
      ? partialMatches
      : [
          ...partialMatches,
          ...products.filter(
            (p) => !partialMatches.some((m) => m.id === p.id) && !isExcludedFromDefaultTodaysPicks(p)
          ),
        ].slice(0, 3);

  return { matches: [], closestPicks, usedFallback: true };
}

export function buildSitemapXml(baseUrl: string, products: Product[]): string {
  const normalized = (baseUrl || window.location.origin).replace(/\/+$/, '');
  const today = new Date().toISOString().split('T')[0];

  const escapeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const entries = [
    `  <url>\n    <loc>${escapeXml(normalized)}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    ...products.map(
      (p) =>
        `  <url>\n    <loc>${escapeXml(`${normalized}/?product=${encodeURIComponent(p.slug)}`)}</loc>\n    <lastmod>${(p.updatedAt || today).split('T')[0]}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
    ),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>`;
}

export function buildJsonLdSchema(products: Product[], lang: Language, baseUrl: string) {
  const origin = (baseUrl || 'https://novapicks.store').replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: 'NovaPicks',
        url: origin,
        description:
          lang === 'ar'
            ? 'ننتقي المنتجات ونشرح مزاياها وعيوبها لتقرر بسرعة. الأسعار والخصومات تتغير باستمرار، فتحقق من السعر الحالي في صفحة التاجر قبل الشراء.'
            : "We pick and explain products so you can decide faster. Prices and discounts change often, so please check the current price on the merchant's page before you buy.",
      },
      {
        '@type': 'ItemList',
        name: 'NovaPicks Curated Products',
        itemListElement: products.map((product, index) => {
          const offers = getSortedStoreOffers(product);
          const best = offers[0];
          const highest = offers[offers.length - 1];
          const itemPayload: Record<string, unknown> = {
            '@type': 'Product',
            name: lang === 'ar' ? product.nameAr : product.nameEn,
            description: lang === 'ar' ? product.descriptionAr : product.descriptionEn,
            image: product.imageUrl
              ? product.imageUrl.startsWith('http')
                ? product.imageUrl
                : `${origin}${product.imageUrl}`
              : undefined,
            url: `${origin}/?product=${encodeURIComponent(product.slug)}`,
            brand: {
              '@type': 'Brand',
              name: best.storeName,
            },
          };
          const pricedOffers = shouldShowLivePrice(product)
            ? []
            : offers.filter((o) => Number.isFinite(o.priceUsd) && o.priceUsd > 0);
          if (pricedOffers.length > 0) {
            const pricedBest = pricedOffers[0];
            const pricedHigh = pricedOffers[pricedOffers.length - 1];
            itemPayload.offers = {
              '@type': 'AggregateOffer',
              priceCurrency: 'USD',
              lowPrice: pricedBest.priceUsd.toFixed(2),
              highPrice: pricedHigh.priceUsd.toFixed(2),
              offerCount: pricedOffers.length,
              offers: pricedOffers.map((o) => ({
                '@type': 'Offer',
                seller: { '@type': 'Organization', name: o.storeName },
                priceCurrency: 'USD',
                price: o.priceUsd.toFixed(2),
                availability: 'https://schema.org/InStock',
                url: o.affiliateUrl,
              })),
            };
          }
          if (product.reviewCount > 0) {
            itemPayload.aggregateRating = {
              '@type': 'AggregateRating',
              ratingValue: product.rating.toFixed(1),
              reviewCount: product.reviewCount,
            };
          }
          return {
            '@type': 'ListItem',
            position: index + 1,
            item: itemPayload,
          };
        }),
      },
    ],
  };
}

/* ============================================================================
 * 5. AI PRODUCT RESEARCH & 1-CLICK AUTO-FILL HELPERS
 * ============================================================================ */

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


/* ============================================================================
 * 6. 100% BROWSER-LOCAL PERSISTENCE (IndexedDB Catalog + localStorage Settings)
 * ============================================================================ */

export const LS_INIT_KEY = 'hasInitializedCatalog';
export const LS_PRODUCTS_KEY = 'novapicks_catalog_products';
export const IDB_NAME = 'novapicks_db';
export const IDB_VERSION = 1;
export const IDB_STORE_NAME = 'catalog_store';
export const IDB_CATALOG_KEY = 'novapicks_catalog_products';
export const LS_WISHLIST_KEY = 'novapicks_wishlist';
export const LS_SETTINGS_KEY = 'novapicks_site_settings';
export const LS_REQUESTS_KEY = 'novapicks_customer_requests';
export const LS_NEWSLETTER_KEY = 'novapicks_newsletter_subscribers';
export const LS_ADMIN_PASS_KEY = 'novapicks_admin_password_hash';
export const LS_ADMIN_SESSION_KEY = 'novapicks_admin_session';
export const LS_GEMINI_API_KEY = 'novapicks_gemini_api_key';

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
    const price =
      rawPrice === '' || rawPrice === null || rawPrice === undefined ? 0 : Number(rawPrice);
    const url = sanitizeSafeUrl(candidate.affiliateUrl, false);
    if (!url) continue;
    const safePrice = Number.isFinite(price) && price > 0 ? Number(price.toFixed(2)) : 0;

    seen.add(storeName);
    offers.push({
      storeName,
      priceUsd: safePrice,
      affiliateUrl: url,
    });
  }

  return offers;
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
          const price =
            rawPrice === '' || rawPrice === null || rawPrice === undefined ? 0 : Number(rawPrice);
          const url = sanitizeSafeUrl(o.affiliateUrl, false) || 'https://www.amazon.com';
          return {
            storeName: matchedStore,
            priceUsd: Number.isFinite(price) && price > 0 ? Number(price.toFixed(2)) : 0,
            affiliateUrl: url,
          };
        })
        .filter((o): o is StoreOffer => Boolean(o))
    : [];

  const fallbackStore: StoreName =
    p.storeName && VALID_STORES.has(p.storeName) ? p.storeName : 'Amazon';
  const rawFallbackPrice = p.priceUsd;
  const parsedFallback =
    rawFallbackPrice === undefined || rawFallbackPrice === null ? 0 : Number(rawFallbackPrice);
  const fallbackPrice =
    Number.isFinite(parsedFallback) && parsedFallback > 0 ? Number(parsedFallback.toFixed(2)) : 0;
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

  const parsedReviewCount = Number(p.reviewCount ?? rawAny.reviewsCount);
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
    hideFixedPrice: typeof p.hideFixedPrice === 'boolean' ? p.hideFixedPrice : undefined,
    rating,
    reviewCount,
    code: inferInitialProductCode(p),
    searchKeywords:
      typeof p.searchKeywords === 'string' ? p.searchKeywords.trim() : undefined,
    lastPriceChecked:
      typeof p.lastPriceChecked === 'string' && p.lastPriceChecked.trim()
        ? p.lastPriceChecked.trim()
        : DEFAULT_LAST_PRICE_CHECKED,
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
    }, 5000);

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

  // Auto-Migration: transfer any existing localStorage products to IndexedDB, then clear old key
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

const LS_DELETED_IDS_KEY = 'novapicks_deleted_seed_ids';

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

export const LS_PUBLISHED_VERSION_KEY = 'novapicks_published_catalog_version';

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
    Array.isArray(PUBLISHED_SEED_CATALOG_ITEMS) &&
    PUBLISHED_SEED_CATALOG_ITEMS.length > 0
  ) {
    return PUBLISHED_SEED_CATALOG_ITEMS.map((item) => normalizeProduct(item as Partial<Product>));
  }
  if (!Array.isArray(PUBLISHED_SEED_PRODUCTS) || PUBLISHED_SEED_PRODUCTS.length === 0) {
    return [];
  }
  return PUBLISHED_SEED_PRODUCTS.map((item) => normalizeProduct(item as Partial<Product>));
}

function readStoredPublishedVersion(): string {
  try {
    return localStorage.getItem(LS_PUBLISHED_VERSION_KEY) || '';
  } catch {
    return '';
  }
}

function writeStoredPublishedVersion(version: string): void {
  try {
    if (version) {
      localStorage.setItem(LS_PUBLISHED_VERSION_KEY, version);
    }
  } catch {
    // ignore storage errors
  }
}

function syncCatalogWithPublishedSeed(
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

function sanitizeProductsForPublish(catalogProducts: Product[]): Product[] {
  const usedSlots = new Set<1 | 2 | 3>();
  return catalogProducts.map((item) => {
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
  catalogProducts: Product[],
  siteSettings: SiteSettings = DEFAULT_SETTINGS,
  exportedAt: string = new Date().toISOString()
): string {
  const sanitizedProducts = sanitizeProductsForPublish(catalogProducts);
  const pickSummary = formatTodaysPicksSummary(sanitizedProducts);
  const safeSettings: SiteSettings = {
    gscVerificationCode: siteSettings?.gscVerificationCode || '',
    siteUrl: siteSettings?.siteUrl || '',
    dealEndsAt: siteSettings?.dealEndsAt || DEFAULT_SETTINGS.dealEndsAt,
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
  catalogProducts: Product[],
  exportedAt: string = new Date().toISOString()
): string {
  const usedSlots = new Set<1 | 2 | 3>();
  const sanitizedProducts: Product[] = catalogProducts.map((item) => {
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

export const PUBLIC_CATALOG_JSON_URL = ${JSON.stringify(AUTO_BACKUP_URL)};
export const MIN_AUTO_IMPORT_PRODUCTS = ${AUTO_BACKUP_MIN_PRODUCTS};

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

  const remote = await fetchPublicBackupPayload(AUTO_BACKUP_URL);
  const seedPool: Product[] =
    remote && remote.products.length > 0 ? remote.products : SEED_PRODUCTS;

  // If IndexedDB already has products saved, NEVER overwrite or reset them:
  // load all saved items and append only any missing seed products by ID.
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

  // First-time empty IndexedDB: initialize from remote 116-product JSON or SEED_PRODUCTS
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
      // ignore tiny metadata flag issues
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
  code?: string;
  searchKeywords?: string;
  lastPriceChecked?: string;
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

function enforceMaxTodaysPicks(list: Product[], keepId?: string): Product[] {
  const pinnedIds = list
    .filter((p) => p.isTodaysPick || Boolean(p.todaysPickOrder))
    .map((p) => p.id);
  if (pinnedIds.length <= 3) return list;
  const keepSet = new Set<string>();
  if (keepId && pinnedIds.includes(keepId)) {
    keepSet.add(keepId);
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
  const now = new Date().toISOString();
  const isProductOfTheDay = Boolean(input.isProductOfTheDay);
  const explicitOrder = normalizeTodaysPickOrder(input.todaysPickOrder);
  const isTodaysPick = Boolean(input.isTodaysPick) || Boolean(explicitOrder);
  const normalizedCode =
    input.code !== undefined
      ? normalizeProductCode(input.code)
      : inferInitialProductCode({ nameEn: input.nameEn });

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
  const rawReviewCount = Number(input.reviewCount);
  const reviewCount =
    Number.isFinite(rawReviewCount) && rawReviewCount > 0 ? Math.round(rawReviewCount) : 0;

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
      'Selected for top build quality and honest everyday value.',
    whyPickedAr:
      input.whyPickedAr.trim() ||
      descriptionAr ||
      'تم اختياره لأعلى جودة تصنيع وقيمة عملية ممتازة.',
    prosEn: prosEn.length > 0 ? prosEn : highlightsEn.length > 0 ? highlightsEn : ['Verified everyday value'],
    prosAr: prosAr.length > 0 ? prosAr : highlightsAr.length > 0 ? highlightsAr : ['قيمة عملية وجودة ممتازة'],
    consEn,
    consAr,
    setupGuideEn: input.setupGuideEn.trim(),
    setupGuideAr: input.setupGuideAr.trim(),
    highlightsEn: highlightsEn.length > 0 ? highlightsEn : prosEn.slice(0, 3),
    highlightsAr: highlightsAr.length > 0 ? highlightsAr : prosAr.slice(0, 3),
    priceUsd: bestOffer.priceUsd,
    originalPriceUsd:
      !input.hideFixedPrice &&
      bestOffer.priceUsd > 0 &&
      originalPriceUsd &&
      Number.isFinite(originalPriceUsd) &&
      originalPriceUsd > bestOffer.priceUsd
        ? Number(originalPriceUsd.toFixed(2))
        : undefined,
    hideFixedPrice: Boolean(input.hideFixedPrice),
    rating: Number(rating.toFixed(1)),
    reviewCount,
    code: normalizedCode || undefined,
    searchKeywords:
      typeof input.searchKeywords === 'string' ? input.searchKeywords.trim() : undefined,
    lastPriceChecked:
      typeof input.lastPriceChecked === 'string' && input.lastPriceChecked.trim()
        ? input.lastPriceChecked.trim()
        : DEFAULT_LAST_PRICE_CHECKED,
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
    createdAt: now,
    updatedAt: now,
  };

  let next = [newProduct, ...baseProducts];
  if (explicitOrder) {
    next = setTodaysPickPosition(next, newProduct.id, explicitOrder);
  }
  if (isTodaysPick) {
    next = enforceMaxTodaysPicks(next, newProduct.id);
  }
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

  const parsedUpdatedReviewCount = Number(input.reviewCount);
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
      !(input.hideFixedPrice !== undefined ? Boolean(input.hideFixedPrice) : Boolean(existing.hideFixedPrice)) &&
      bestOffer.priceUsd > 0 &&
      originalPriceUsd &&
      Number.isFinite(originalPriceUsd) &&
      originalPriceUsd > bestOffer.priceUsd
        ? Number(originalPriceUsd.toFixed(2))
        : undefined,
    hideFixedPrice:
      input.hideFixedPrice !== undefined ? Boolean(input.hideFixedPrice) : existing.hideFixedPrice,
    rating:
      input.rating !== undefined
        ? Number(Math.min(5, Math.max(1, Number(input.rating))).toFixed(1))
        : existing.rating,
    reviewCount:
      input.reviewCount !== undefined
        ? Number.isFinite(parsedUpdatedReviewCount) && parsedUpdatedReviewCount > 0
          ? Math.round(parsedUpdatedReviewCount)
          : 0
        : existing.reviewCount,
    code:
      input.code !== undefined
        ? normalizeProductCode(input.code) || undefined
        : existing.code,
    searchKeywords:
      input.searchKeywords !== undefined
        ? input.searchKeywords.trim() || undefined
        : existing.searchKeywords,
    lastPriceChecked:
      input.lastPriceChecked !== undefined
        ? input.lastPriceChecked.trim() || DEFAULT_LAST_PRICE_CHECKED
        : existing.lastPriceChecked || DEFAULT_LAST_PRICE_CHECKED,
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
    updatedAt: new Date().toISOString(),
  };

  baseProducts[idx] = updated;
  const orderedProducts =
    isTodaysPick && nextOrder
      ? setTodaysPickPosition(baseProducts, updated.id, nextOrder)
      : baseProducts;
  const finalProducts = isTodaysPick
    ? enforceMaxTodaysPicks(orderedProducts, updated.id)
    : orderedProducts;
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

export const LS_CLEARED_KEY = 'novapicks_catalog_cleared';
export const LS_REMOTE_SYNC_KEY = 'novapicks_remote_sync_version';
export const AUTO_BACKUP_URL = '/novapicks-backup-2026-12-10.json';
export const PREVIEW_ASSET_BACKUP_URL = '/assets/aistudio/json_e695e32a.txt';
export const FALLBACK_BACKUP_URL = '/novapicks-backup-2026-12-06.json';
export const AUTO_BACKUP_MIN_PRODUCTS = 10;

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
    // Repair raw control chars / line-wrapped base64 data URIs inside JSON string literals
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
  url: string = AUTO_BACKUP_URL
): Promise<RemoteCatalogPayload | null> {
  const candidates =
    url === AUTO_BACKUP_URL
      ? [AUTO_BACKUP_URL, PREVIEW_ASSET_BACKUP_URL, FALLBACK_BACKUP_URL]
      : [url];

  for (const candidateUrl of candidates) {
    try {
      const response = await fetch(candidateUrl);
      if (!response.ok) continue;

      const rawText = await response.text();
      const data = parseCatalogJsonText(rawText) as { products?: unknown; exportedAt?: unknown } | unknown[] | null;
      if (!data) continue;

      const items = Array.isArray(data)
        ? data
        : data && typeof data === 'object' && Array.isArray(data.products)
          ? data.products
          : null;

      if (!items || items.length === 0) continue;

      const products: Product[] = [];
      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        try {
          products.push(normalizeProduct(item as Partial<Product>));
        } catch {
          // skip malformed single item without breaking the full catalog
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
  url: string = AUTO_BACKUP_URL
): Promise<Product[] | null> {
  const payload = await fetchPublicBackupPayload(url);
  return payload ? payload.products : null;
}

export async function fetchAndImportAutoBackup(
  url: string = AUTO_BACKUP_URL
): Promise<Product[] | null> {
  const normalized = await fetchPublicBackupCatalog(url);
  if (!normalized || normalized.length === 0) return null;
  return normalized;
}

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

const LS_ANALYTICS_KEY = 'novapicks_analytics_v1';

function createEmptyAnalyticsData(): LocalAnalyticsData {
  return {
    totalOutboundClicks: 0,
    totalProductOpens: 0,
    utmSources: {},
    storeClicks: {},
    products: {},
    updatedAt: new Date().toISOString(),
  };
}

export function loadLocalAnalytics(): LocalAnalyticsData {
  try {
    const raw = localStorage.getItem(LS_ANALYTICS_KEY);
    if (!raw) return createEmptyAnalyticsData();
    const parsed = JSON.parse(raw) as Partial<LocalAnalyticsData>;
    return {
      totalOutboundClicks:
        typeof parsed.totalOutboundClicks === 'number' ? parsed.totalOutboundClicks : 0,
      totalProductOpens:
        typeof parsed.totalProductOpens === 'number' ? parsed.totalProductOpens : 0,
      utmSources:
        parsed.utmSources && typeof parsed.utmSources === 'object' ? parsed.utmSources : {},
      storeClicks:
        parsed.storeClicks && typeof parsed.storeClicks === 'object' ? parsed.storeClicks : {},
      products:
        parsed.products && typeof parsed.products === 'object' ? parsed.products : {},
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return createEmptyAnalyticsData();
  }
}

function saveLocalAnalytics(data: LocalAnalyticsData): void {
  try {
    localStorage.setItem(
      LS_ANALYTICS_KEY,
      JSON.stringify({
        ...data,
        updatedAt: new Date().toISOString(),
      })
    );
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

    const sessionKey = `novapicks_utm_seen_${rawSource}`;
    if (window.sessionStorage?.getItem(sessionKey) === '1') return;

    const data = loadLocalAnalytics();
    data.utmSources[rawSource] = (data.utmSources[rawSource] || 0) + 1;
    saveLocalAnalytics(data);
    window.sessionStorage?.setItem(sessionKey, '1');
  } catch {
    // ignore URL or storage errors
  }
}

export function recordLocalProductOpen(product: Product): void {
  try {
    const data = loadLocalAnalytics();
    data.totalProductOpens += 1;
    const existing = data.products[product.id];
    data.products[product.id] = {
      productId: product.id,
      slug: product.slug,
      nameEn: product.nameEn,
      nameAr: product.nameAr,
      outboundClicks: existing?.outboundClicks || 0,
      detailOpens: (existing?.detailOpens || 0) + 1,
      lastActivityAt: new Date().toISOString(),
    };
    saveLocalAnalytics(data);
  } catch {
    // ignore
  }
}

export function recordLocalOutboundClick(product: Product, storeName: StoreName): void {
  try {
    const data = loadLocalAnalytics();
    data.totalOutboundClicks += 1;
    data.storeClicks[storeName] = (data.storeClicks[storeName] || 0) + 1;
    const existing = data.products[product.id];
    data.products[product.id] = {
      productId: product.id,
      slug: product.slug,
      nameEn: product.nameEn,
      nameAr: product.nameAr,
      outboundClicks: (existing?.outboundClicks || 0) + 1,
      detailOpens: existing?.detailOpens || 0,
      lastActivityAt: new Date().toISOString(),
    };
    saveLocalAnalytics(data);
  } catch {
    // ignore
  }
}

export function resetLocalAnalytics(): LocalAnalyticsData {
  const empty = createEmptyAnalyticsData();
  saveLocalAnalytics(empty);
  return empty;
}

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

export function loadLocalGeminiApiKey(): string {
  try {
    return localStorage.getItem(LS_GEMINI_API_KEY) || '';
  } catch {
    return '';
  }
}

export function saveLocalGeminiApiKey(apiKey: string): void {
  const trimmed = apiKey.trim();
  try {
    if (!trimmed) {
      localStorage.removeItem(LS_GEMINI_API_KEY);
      return;
    }
    localStorage.setItem(LS_GEMINI_API_KEY, trimmed);
  } catch {
    // ignore storage quota errors
  }
}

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


/* ============================================================================
 * 7. UI COMPONENTS (Logo, Illustration, ShareMenu, Navbar, HeroSpotlight)
 * ============================================================================ */

interface NovaPicksLogoProps {
  className?: string;
}

export function NovaPicksLogo({ className = 'w-9 h-9' }: NovaPicksLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="#070E22"
        stroke="#D4AF37"
        strokeOpacity="0.55"
        strokeWidth="2.5"
      />
      <path
        d="M13 33C19.5 26 25.8 19.5 32 14.5C38.2 19.5 44.5 26 51 33"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 36V45.5C21 47.433 22.567 49 24.5 49H39.5C41.433 49 43 47.433 43 45.5V36"
        stroke="#E5C158"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 25C33 30.8 35.2 33 41 34C35.2 35 33 37.2 32 43C31 37.2 28.8 35 23 34C28.8 33 31 30.8 32 25Z"
        fill="#FACC15"
      />
    </svg>
  );
}

interface ProductIllustrationProps {
  illustrationKey?: 'doorbell' | 'scale' | 'planter' | 'charger';
  category: CategoryId;
  title: string;
}

export function ProductIllustration({ illustrationKey, category, title }: ProductIllustrationProps) {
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

interface SmoothProductImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  onError?: () => void;
}

export function SmoothProductImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  loading = 'lazy',
  onError,
}: SmoothProductImageProps) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0B1533]">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0B1533] via-[#172855] to-[#0B1533] animate-pulse flex items-center justify-center"
        >
          <div className="w-8 h-8 rounded-full border-2 border-[#D4AF37]/25 border-t-[#E5C158]/60 animate-spin" />
        </div>
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(true);
          onError?.();
        }}
        className={`${className} transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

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

  const shareUrl = getDirectProductUrl(product);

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
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } else {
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

interface NavbarProps {
  lang: Language;
  currency: Currency;
  wishlistCount: number;
  wishlistOnly: boolean;
  visibleCategories: CategoryMeta[];
  onToggleWishlistOnly: () => void;
  onToggleLang: () => void;
  onChangeCurrency: (currency: Currency) => void;
  onSelectCategory: (cat: CategoryId | 'all') => void;
  onTriggerAdmin?: () => void;
}

export function Navbar({
  lang,
  currency,
  wishlistCount,
  wishlistOnly,
  visibleCategories,
  onToggleWishlistOnly,
  onToggleLang,
  onChangeCurrency,
  onSelectCategory,
  onTriggerAdmin,
}: NavbarProps) {
  const t = COPY[lang];
  const logoTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });

  const handleNavClick = (cat: CategoryId) => {
    onSelectCategory(cat);
    const el = document.getElementById('catalog-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const now = Date.now();
    if (now - logoTapRef.current.lastAt > 2500) {
      logoTapRef.current.count = 1;
    } else {
      logoTapRef.current.count += 1;
    }
    logoTapRef.current.lastAt = now;

    if (logoTapRef.current.count >= 5) {
      logoTapRef.current.count = 0;
      onTriggerAdmin?.();
      return;
    }

    onSelectCategory('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#070E22]/95 backdrop-blur-md text-white border-b border-[#D4AF37]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Geometric Luxury Logo + Brand Wordmark (5 taps unlocks owner console) */}
        <a
          href="#top"
          onClick={handleLogoClick}
          className="inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-bold tracking-tight text-[#E5C158] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] rounded select-none"
        >
          <NovaPicksLogo className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
          <span>{t.brand}</span>
        </a>

        {/* Zone 2: Concise single-line category links (automatically hides categories with < 3 products) */}
        <nav
          aria-label="Primary categories"
          className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-slate-200"
        >
          {visibleCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleNavClick(cat.id)}
              className="hover:text-[#FACC15] hover:underline underline-offset-4 decoration-[#FACC15] decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] rounded"
            >
              {lang === 'ar' ? cat.shortAr : cat.shortEn}
            </button>
          ))}
        </nav>

        {/* Zone 3: Wishlist Counter, Currency & Language Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onToggleWishlistOnly();
              const el = document.getElementById('catalog-section');
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            aria-pressed={wishlistOnly}
            aria-label={t.wishlistFilter}
            className={`h-9 px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
              wishlistOnly
                ? 'bg-[#EF4444] border-[#EF4444] text-white'
                : 'bg-[#0F1938] border-[#D4AF37]/30 text-white hover:border-[#D4AF37]/60'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${wishlistOnly ? 'fill-white text-white' : 'text-[#EF4444] fill-[#EF4444]'}`}
            />
            <span>{wishlistCount}</span>
          </button>

          <label htmlFor="currency-select" className="sr-only">
            Currency
          </label>
          <select
            id="currency-select"
            value={currency}
            onChange={(e) => onChangeCurrency(e.target.value as Currency)}
            className="h-9 px-2 text-xs font-semibold bg-[#0F1938] text-[#FACC15] border border-[#D4AF37]/30 rounded-md hover:border-[#D4AF37]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <option value="USD">$ USD</option>
            <option value="EUR">€ EUR</option>
            <option value="AED">AED</option>
          </select>

          <button
            type="button"
            onClick={onToggleLang}
            className="h-9 px-3 text-xs font-bold bg-[#EF4444] hover:bg-[#DC2626] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            {lang === 'en' ? 'عربي' : 'EN'}
          </button>
        </div>
      </div>
    </header>
  );
}

interface HeroSpotlightProps {
  productOfDay: Product | undefined;
  weeklyTrends: Product[];
  lang: Language;
  currency: Currency;
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onOpenProductDetail: (product: Product) => void;
  siteUrl?: string;
  showAdminTools?: boolean;
}

export function HeroSpotlight({
  productOfDay,
  weeklyTrends,
  lang,
  currency,
  wishlistIds,
  onToggleWishlist,
  onOpenProductDetail,
  siteUrl,
  showAdminTools = false,
}: HeroSpotlightProps) {
  const t = COPY[lang];
  const [showVideo, setShowVideo] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [copiedDirectLink, setCopiedDirectLink] = useState(false);

  useEffect(() => {
    setShowVideo(false);
    setImgError(false);
    setCopiedDirectLink(false);
  }, [productOfDay?.id]);

  const handleCopyDirectLink = async () => {
    if (!productOfDay) return;
    const url = getDirectProductUrl(productOfDay, siteUrl);
    const copied = await copyTextToClipboard(url);
    if (copied) {
      setCopiedDirectLink(true);
      window.setTimeout(() => setCopiedDirectLink(false), 2200);
    }
  };

  const sortedOffers = productOfDay ? getSortedStoreOffers(productOfDay) : [];
  const bestOffer = sortedOffers[0];
  const isWishlisted = productOfDay ? wishlistIds.includes(productOfDay.id) : false;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-6 space-y-6">
      {/* Hero Display Headline + Transparency Notice + 3-Card Value Architecture */}
      <div className="pt-2 pb-2 space-y-6 sm:space-y-8">
        <div className="max-w-5xl space-y-3">
          <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#10B981]">
            {t.heroKicker}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-bold text-[#FACC15] leading-[1.28] text-balance">
            {t.heroValueProp}
          </h1>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-4xl">
            {t.heroTransparencyNote}
          </p>
        </div>

        {/* 3 Luxury Feature Cards (3 columns on laptop/desktop, stacked on mobile) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Card 1: Curated Picks & Time Savings */}
          <div className="bg-[#0F1938]/95 border border-[#D4AF37]/30 rounded-2xl p-5 sm:p-6 shadow-[0_10px_30px_rgba(2,6,23,0.45)] flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#070E22] border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
                <Search className="w-5 h-5 text-[#FACC15]" />
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#E5C158] leading-snug">
                {t.heroCards.compareTitle}
              </h2>
            </div>
            <p className="text-[15px] sm:text-base text-white/95 leading-relaxed">
              {t.heroCards.compareBody}
            </p>
          </div>

          {/* Card 2: Exposing Flaws & Subtle Details */}
          <div className="bg-[#0F1938]/95 border border-[#D4AF37]/30 rounded-2xl p-5 sm:p-6 shadow-[0_10px_30px_rgba(2,6,23,0.45)] flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#070E22] border border-[#EF4444]/40 flex items-center justify-center shrink-0">
                <Eye className="w-5 h-5 text-[#EF4444]" />
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#E5C158] leading-snug">
                {t.heroCards.exposeTitle}
              </h2>
            </div>
            <p className="text-[15px] sm:text-base text-white/95 leading-relaxed">
              {t.heroCards.exposePrefix}
              <strong className="font-bold text-[#FACC15]">
                {t.heroCards.exposeHighlight}
              </strong>
              {t.heroCards.exposeSuffix}
            </p>
          </div>

          {/* Card 3: Simplified Smart Solutions */}
          <div className="bg-[#0F1938]/95 border border-[#D4AF37]/30 rounded-2xl p-5 sm:p-6 shadow-[0_10px_30px_rgba(2,6,23,0.45)] flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#070E22] border border-[#10B981]/40 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#10B981]" />
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#E5C158] leading-snug">
                {t.heroCards.smartTitle}
              </h2>
            </div>
            <p className="text-[15px] sm:text-base text-white/95 leading-relaxed">
              {t.heroCards.smartBody}
            </p>
          </div>
        </div>
      </div>

      {/* Main Product of the Day Split Showcase */}
      {productOfDay && bestOffer && (
        <div className="bg-[#0F1938]/90 backdrop-blur-md rounded-2xl shadow-[0_16px_45px_rgba(2,6,23,0.55)] overflow-hidden border border-[#D4AF37]/25">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Media Frame */}
            <div className="lg:col-span-6 relative bg-[#070E22] min-h-[260px] sm:min-h-[380px] lg:min-h-[460px] overflow-hidden group">
              {showVideo && productOfDay.videoUrl ? (
                <video
                  src={productOfDay.videoUrl}
                  poster={productOfDay.imageUrl || undefined}
                  controls
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : productOfDay.imageUrl && !imgError ? (
                <button
                  type="button"
                  onClick={() => onOpenProductDetail(productOfDay)}
                  className="w-full h-full block cursor-pointer"
                  aria-label={lang === 'ar' ? productOfDay.nameAr : productOfDay.nameEn}
                >
                  <SmoothProductImage
                    src={productOfDay.imageUrl}
                    alt={lang === 'ar' ? productOfDay.nameAr : productOfDay.nameEn}
                    loading="eager"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenProductDetail(productOfDay)}
                  className="w-full h-full block cursor-pointer"
                >
                  <ProductIllustration
                    illustrationKey={productOfDay.illustrationKey}
                    category={productOfDay.category}
                    title={lang === 'ar' ? productOfDay.nameAr : productOfDay.nameEn}
                  />
                </button>
              )}

              {/* Wishlist Heart */}
              <button
                type="button"
                onClick={() => onToggleWishlist(productOfDay.id)}
                aria-pressed={isWishlisted}
                aria-label={t.wishlistFilter}
                className="absolute top-4 end-4 w-10 h-10 rounded-full bg-[#070E22]/85 hover:bg-[#070E22] border border-[#D4AF37]/35 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Heart
                  className={`w-4.5 h-4.5 ${
                    isWishlisted ? 'fill-[#EF4444] text-[#EF4444]' : 'text-white'
                  }`}
                />
              </button>

              {productOfDay.videoUrl && (
                <button
                  type="button"
                  onClick={() => setShowVideo((v) => !v)}
                  className="absolute bottom-4 end-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#070E22]/90 hover:bg-[#070E22] border border-[#D4AF37]/30 text-[#FACC15] text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer"
                >
                  {showVideo ? (
                    <>
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{t.viewPhoto}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{t.watchVideo}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Editorial Content & Global Store Comparison */}
            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div>
                {/* Kicker */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D4AF37]/20">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#EF4444]">
                    <Flame className="w-4 h-4 shrink-0" />
                    <span>{t.productOfDayTitle}</span>
                    <span className="text-slate-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-300 font-medium">
                      {(() => {
                        const cat = CATEGORIES.find((c) => c.id === productOfDay.category);
                        return cat ? (lang === 'ar' ? cat.labelAr : cat.labelEn) : '';
                      })()}
                    </span>
                  </div>
                </div>

                {/* Unboxed Metadata */}
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium">
                  {productOfDay.reviewCount > 0 && (
                    <>
                      <span className="text-[#10B981] font-bold tabular-nums">
                        {productOfDay.rating.toFixed(1)} ★
                      </span>
                      <span className="text-slate-300">
                        ({productOfDay.reviewCount.toLocaleString()} {t.reviews})
                      </span>
                    </>
                  )}
                  {productOfDay.isEditorsChoice && (
                    <>
                      {productOfDay.reviewCount > 0 && (
                        <span className="text-slate-500" aria-hidden="true">
                          ·
                        </span>
                      )}
                      <span
                        title={t.editorsChoiceFootnote}
                        className="inline-flex items-center gap-1 text-[#10B981] font-semibold cursor-help underline decoration-dotted underline-offset-2"
                      >
                        <span>{t.editorsChoice}</span>
                        <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </span>
                    </>
                  )}
                </div>

                {/* Title */}
                <button
                  type="button"
                  onClick={() => onOpenProductDetail(productOfDay)}
                  className="mt-2.5 text-start cursor-pointer group/title"
                >
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#E5C158] group-hover/title:text-[#FACC15] transition-colors leading-tight text-balance">
                    {lang === 'ar' ? productOfDay.nameAr : productOfDay.nameEn}
                  </h2>
                </button>

                {/* White Description */}
                <p className="mt-2.5 text-sm sm:text-[15px] text-white leading-relaxed">
                  {lang === 'ar' ? productOfDay.descriptionAr : productOfDay.descriptionEn}
                </p>

                {/* Merchant Offers Preview */}
                <div className="mt-4 bg-[#070E22]/75 border border-[#D4AF37]/20 rounded-xl p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#E5C158] mb-2.5">
                    <span>
                      {sortedOffers.length === 1
                        ? `${t.availableAtStore} ${bestOffer.storeName}`
                        : t.comparePrices}
                    </span>
                    {!shouldShowLivePrice(productOfDay, bestOffer) && (
                      <span className="text-[11px] font-medium text-slate-300">
                        {t.lastCheckedPrefix} {getLastPriceChecked(productOfDay)}
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-slate-800/80">
                    {sortedOffers.slice(0, 4).map((offer, idx) => {
                      const isPrimary = idx === 0;
                      const offerIsLive = shouldShowLivePrice(productOfDay, offer);
                      return (
                        <a
                          key={offer.storeName}
                          href={offer.affiliateUrl}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          onClick={() => recordLocalOutboundClick(productOfDay, offer.storeName)}
                          className="py-2 flex items-center justify-between gap-3 text-xs hover:bg-[#0F1938]/70 px-1.5 rounded transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-white">{offer.storeName}</span>
                            {!offerIsLive && (
                              <span className="text-[11px] font-medium text-[#10B981]">
                                {t.checkPriceCta} {offer.storeName}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {offerIsLive ? (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-[#10B981]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
                                <span>
                                  {t.livePriceDealsLabel} {offer.storeName}
                                </span>
                              </span>
                            ) : (
                              <span
                                className={`font-bold tabular-nums ${
                                  isPrimary ? 'text-[#FACC15]' : 'text-slate-300'
                                }`}
                              >
                                {formatPrice(offer.priceUsd, currency)}
                              </span>
                            )}
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#E5C158]" />
                          </div>
                        </a>
                      );
                    })}
                  </div>
                  <p className="mt-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-300/90 leading-snug">
                    {t.priceDisclaimer}
                  </p>
                </div>

                {/* Highlights */}
                <ul className="mt-4 space-y-1.5">
                  {(lang === 'ar' ? productOfDay.highlightsAr : productOfDay.highlightsEn)
                    .slice(0, 3)
                    .map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs sm:text-sm text-white leading-snug"
                      >
                        <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                </ul>

                {/* Buyer & Product Highlights Summary (No third-party magazine citations) */}
                {(() => {
                  const summary =
                    lang === 'ar'
                      ? productOfDay.expertSummaryAr || productOfDay.expertSummaryEn
                      : productOfDay.expertSummaryEn || productOfDay.expertSummaryAr;
                  if (!summary?.trim()) return null;
                  return (
                    <div className="mt-4 bg-[#070E22]/85 border border-[#D4AF37]/35 rounded-xl p-3.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                        <span className="text-xs font-bold text-[#E5C158] inline-flex items-center gap-1.5">
                          <span aria-hidden="true">🏅</span>
                          <span>{t.expertConsensusTitle}</span>
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {summary}
                      </p>
                    </div>
                  );
                })()}
              </div>

              {/* Price & Actions */}
              <div className="pt-4 border-t border-[#D4AF37]/20">
                <div className="flex flex-wrap items-baseline gap-2.5 mb-1">
                  {shouldShowLivePrice(productOfDay, bestOffer) ? (
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#10B981]/12 border border-[#10B981]/35 text-xs sm:text-sm font-semibold text-[#10B981]">
                      <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
                      <span>
                        {t.livePriceDealsLabel} {bestOffer.storeName}
                      </span>
                    </span>
                  ) : (
                    <>
                      <span className="font-display text-2xl sm:text-3xl font-bold text-[#FACC15] tabular-nums">
                        {formatPrice(bestOffer.priceUsd, currency)}
                      </span>
                      <span className="text-xs font-medium text-slate-300">
                        {t.lastCheckedPrefix} {getLastPriceChecked(productOfDay)} · {bestOffer.storeName}
                      </span>
                    </>
                  )}
                </div>
                {productOfDay.isEditorsChoice && (
                  <p className="text-[11px] text-slate-400 mb-3">{t.editorsChoiceFootnote}</p>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={bestOffer.affiliateUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={() => recordLocalOutboundClick(productOfDay, bestOffer.storeName)}
                    className="flex-1 min-w-[180px] h-11 px-4 inline-flex items-center justify-center gap-2 bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-bold rounded-lg shadow-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
                  >
                    <span>
                      {t.checkPriceCta} {bestOffer.storeName}
                    </span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onOpenProductDetail(productOfDay)}
                    className="h-11 px-4 inline-flex items-center justify-center gap-1.5 border border-[#D4AF37]/35 bg-[#070E22]/70 hover:bg-[#070E22] text-[#FACC15] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>{t.viewDetails}</span>
                  </button>
                </div>

                {showAdminTools && (
                  <button
                    type="button"
                    onClick={() => void handleCopyDirectLink()}
                    className={`mt-2.5 w-full h-9 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      copiedDirectLink
                        ? 'bg-[#10B981]/15 border-[#10B981]/60 text-[#10B981]'
                        : 'bg-[#070E22]/75 hover:bg-[#070E22] border-[#D4AF37]/30 hover:border-[#FACC15]/70 text-[#E5C158]'
                    }`}
                  >
                    {copiedDirectLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.directLinkCopied}</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.copyDirectLink}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hot Trending This Week Curated Strip */}
      {weeklyTrends.length > 0 && (
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#E5C158] mb-3">
            <Zap className="w-4 h-4 text-[#EF4444]" />
            <span>{t.trendingTitle}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {weeklyTrends.slice(0, 4).map((item) => {
              const itemTitle = lang === 'ar' ? item.nameAr : item.nameEn;
              const itemBest = getSortedStoreOffers(item)[0];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenProductDetail(item)}
                  className="group flex items-center gap-3.5 p-3 bg-[#0F1938]/90 rounded-xl border border-[#D4AF37]/25 hover:border-[#D4AF37]/60 hover:-translate-y-0.5 transition-all text-start cursor-pointer"
                >
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#070E22] shrink-0">
                    {item.imageUrl ? (
                      <SmoothProductImage
                        src={item.imageUrl}
                        alt={itemTitle}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <ProductIllustration
                        illustrationKey={item.illustrationKey}
                        category={item.category}
                        title={itemTitle}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                      {item.reviewCount > 0 && (
                        <>
                          <span className="text-[#10B981] font-bold tabular-nums">
                            {item.rating.toFixed(1)} ★ ({item.reviewCount.toLocaleString()})
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="text-[#10B981]">{itemBest.storeName}</span>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-[#E5C158] truncate">
                      {itemTitle}
                    </p>
                    {shouldShowLivePrice(item, itemBest) ? (
                      <p className="mt-0.5 text-[11px] font-semibold text-[#10B981] truncate">
                        {t.livePriceDealsLabel} {itemBest.storeName}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs font-bold text-[#FACC15] tabular-nums">
                        {formatPrice(itemBest.priceUsd, currency)}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}


/* ============================================================================
 * 8. PRODUCT CARD, DETAIL MODAL, DEAL CONCIERGE & NEWSLETTER
 * ============================================================================ */

interface ProductCardProps {
  product: Product;
  lang: Language;
  currency: Currency;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onOpenDetail: (product: Product) => void;
  highlighted?: boolean;
  siteUrl?: string;
  showAdminTools?: boolean;
}

export function ProductCard({
  product,
  lang,
  currency,
  isWishlisted,
  onToggleWishlist,
  onOpenDetail,
  highlighted = false,
  siteUrl,
  showAdminTools = false,
}: ProductCardProps) {
  const t = COPY[lang];
  const [showVideo, setShowVideo] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [copiedDirectLink, setCopiedDirectLink] = useState(false);

  const handleCopyDirectLink = async () => {
    const ok = await copyTextToClipboard(getDirectProductUrl(product, siteUrl));
    if (ok) {
      setCopiedDirectLink(true);
      setTimeout(() => setCopiedDirectLink(false), 2000);
    }
  };

  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const description = lang === 'ar' ? product.descriptionAr : product.descriptionEn;
  const catMeta = CATEGORIES.find((c) => c.id === product.category);
  const catLabel = catMeta ? (lang === 'ar' ? catMeta.shortAr : catMeta.shortEn) : '';

  const sortedOffers = getSortedStoreOffers(product);
  const bestOffer = sortedOffers[0];
  const expertSummary =
    lang === 'ar'
      ? product.expertSummaryAr || product.expertSummaryEn
      : product.expertSummaryEn || product.expertSummaryAr;
  const hasExpertConsensus = Boolean(expertSummary?.trim());

  return (
    <article
      id={`product-${product.slug}`}
      className={`group bg-[#0F1938]/90 backdrop-blur-md rounded-2xl border transition-all duration-200 flex flex-col overflow-hidden ${
        highlighted
          ? 'border-[#FACC15] shadow-[0_14px_34px_rgba(250,204,21,0.18)]'
          : 'border-[#D4AF37]/25 shadow-[0_8px_28px_rgba(2,6,23,0.45)] hover:border-[#D4AF37]/60 hover:-translate-y-0.5'
      }`}
    >
      {/* Product Media Frame (4:3 uniform aspect ratio) */}
      <div className="relative aspect-[4/3] bg-[#070E22] overflow-hidden">
        {showVideo && product.videoUrl ? (
          <video
            src={product.videoUrl}
            poster={product.imageUrl || undefined}
            controls
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-full object-cover"
          />
        ) : product.imageUrl && !imgError ? (
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="w-full h-full block cursor-pointer"
            aria-label={title}
          >
            <SmoothProductImage
              src={product.imageUrl}
              alt={title}
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="w-full h-full block cursor-pointer"
            aria-label={title}
          >
            <ProductIllustration
              illustrationKey={product.illustrationKey}
              category={product.category}
              title={title}
            />
          </button>
        )}

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-pressed={isWishlisted}
          aria-label={t.wishlistFilter}
          className="absolute top-3 end-3 w-9 h-9 rounded-full bg-[#070E22]/85 hover:bg-[#070E22] border border-[#D4AF37]/35 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${
              isWishlisted ? 'fill-[#EF4444] text-[#EF4444]' : 'text-white'
            }`}
          />
        </button>

        {product.videoUrl && (
          <button
            type="button"
            onClick={() => setShowVideo((prev) => !prev)}
            className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#070E22]/90 hover:bg-[#070E22] border border-[#D4AF37]/30 text-[#FACC15] text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer"
          >
            {showVideo ? (
              <>
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{t.viewPhoto}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t.watchVideo}</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          {/* Clean Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-300">
            {product.reviewCount > 0 && (
              <>
                <span className="text-[#10B981] font-bold tabular-nums">
                  {product.rating.toFixed(1)} ★ ({product.reviewCount.toLocaleString()})
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{catLabel}</span>
            {product.isEditorsChoice && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  title={t.editorsChoiceFootnote}
                  className="inline-flex items-center gap-1 text-[#10B981] font-semibold cursor-help underline decoration-dotted underline-offset-2"
                >
                  <span>{t.editorsChoice}</span>
                  <Info className="w-3 h-3 shrink-0" aria-hidden="true" />
                </span>
              </>
            )}
            {product.isWeeklyTrend && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#EF4444] font-semibold">{t.trendingTag}</span>
              </>
            )}
          </div>

          {/* Clickable Product Title */}
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="mt-2 text-start cursor-pointer group/title w-full"
          >
            <h3 className="font-display text-base sm:text-[17px] font-bold text-[#E5C158] group-hover/title:text-[#FACC15] transition-colors leading-snug line-clamp-2">
              {title}
            </h3>
          </button>

          {/* Problem-Solving Marketing Copy */}
          <p className="mt-2 text-sm text-white/95 leading-relaxed line-clamp-2">
            {description}
          </p>

          {/* Merchant Offers List (Only stores that actually exist for this product) */}
          <div className="mt-3.5 bg-[#070E22]/70 border border-[#D4AF37]/20 rounded-xl p-2.5">
            {sortedOffers.length === 1 ? (
              <div className="py-1 px-1.5 flex items-center justify-between gap-2 text-xs">
                {shouldShowLivePrice(product, bestOffer) ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#10B981]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
                    <span>
                      {t.livePriceDealsLabel} {bestOffer.storeName}
                    </span>
                  </span>
                ) : (
                  <>
                    <span className="font-semibold text-[#10B981]">
                      {t.availableAtStore} {bestOffer.storeName}
                    </span>
                    <span className="font-bold tabular-nums text-[#FACC15]">
                      {formatPrice(bestOffer.priceUsd, currency)}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {sortedOffers.slice(0, 3).map((offer, idx) => {
                  const isPrimary = idx === 0;
                  const offerIsLive = shouldShowLivePrice(product, offer);
                  return (
                    <a
                      key={offer.storeName}
                      href={offer.affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      onClick={() => recordLocalOutboundClick(product, offer.storeName)}
                      className="py-1.5 px-1.5 flex items-center justify-between gap-2 text-xs hover:bg-[#0F1938] rounded transition-colors"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-semibold text-white truncate">
                          {offer.storeName}
                        </span>
                        {!offerIsLive && (
                          <span className="text-[10px] font-medium text-[#10B981] whitespace-nowrap">
                            {t.checkPriceCta} {offer.storeName}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {offerIsLive ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#10B981] text-[11px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
                            <span>
                              {t.livePriceDealsLabel} {offer.storeName}
                            </span>
                          </span>
                        ) : (
                          <span
                            className={`font-bold tabular-nums ${
                              isPrimary ? 'text-[#FACC15]' : 'text-slate-300'
                            }`}
                          >
                            {formatPrice(offer.priceUsd, currency)}
                          </span>
                        )}
                        <ArrowUpRight className="w-3 h-3 text-[#E5C158]" />
                      </div>
                    </a>
                  );
                })}
              </div>
            )}

            {sortedOffers.length > 3 && (
              <button
                type="button"
                onClick={() => onOpenDetail(product)}
                className="w-full mt-1.5 pt-1.5 border-t border-slate-800/80 text-[11px] font-semibold text-[#E5C158] hover:text-[#FACC15] flex items-center justify-center gap-1 cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>
                  {t.fullReview} ({sortedOffers.length})
                </span>
              </button>
            )}

            <p className="mt-2 pt-1.5 border-t border-slate-800/70 text-[10px] text-slate-300/90 leading-snug">
              {t.priceDisclaimer}
            </p>
          </div>

          {/* Buyer & Product Highlights Summary (No third-party magazine citations) */}
          {hasExpertConsensus && (
            <div className="mt-3 bg-[#070E22]/85 border border-[#D4AF37]/35 rounded-xl p-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-[#E5C158] inline-flex items-center gap-1">
                  <span aria-hidden="true">🏅</span>
                  <span>{t.expertConsensusShort}</span>
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-200 leading-relaxed line-clamp-2">
                {expertSummary}
              </p>
            </div>
          )}
        </div>

        {/* Last Checked Price + Clean Single Primary Action */}
        <div className="pt-3.5 border-t border-[#D4AF37]/20">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            {shouldShowLivePrice(product, bestOffer) ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10B981]/12 border border-[#10B981]/35 text-xs font-semibold text-[#10B981]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
                <span>
                  {t.livePriceDealsLabel} {bestOffer.storeName}
                </span>
              </span>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="font-display text-xl font-bold text-[#FACC15] tabular-nums">
                  {formatPrice(bestOffer.priceUsd, currency)}
                </span>
                <span className="text-[11px] text-slate-300">
                  {t.lastCheckedPrefix} {getLastPriceChecked(product)}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => onOpenDetail(product)}
              className="text-[11px] font-semibold text-[#E5C158] hover:text-[#FACC15] underline underline-offset-2 cursor-pointer"
            >
              {t.viewDetails}
            </button>
          </div>

          <a
            href={bestOffer.affiliateUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={() => recordLocalOutboundClick(product, bestOffer.storeName)}
            className="w-full h-10 px-3 inline-flex items-center justify-center gap-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <span className="truncate">
              {t.checkPriceCta} {bestOffer.storeName}
            </span>
            <ArrowUpRight className="w-4 h-4 shrink-0" />
          </a>

          {showAdminTools && (
            <button
              type="button"
              onClick={handleCopyDirectLink}
              className={`mt-2 w-full h-9 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                copiedDirectLink
                  ? 'bg-[#10B981]/15 border-[#10B981]/60 text-[#10B981]'
                  : 'bg-[#070E22] hover:bg-[#070E22]/80 border-[#D4AF37]/30 hover:border-[#FACC15]/70 text-[#E5C158]'
              }`}
            >
              {copiedDirectLink ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.directLinkCopied}</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.copyDirectLink}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  siteUrl?: string;
  showAdminTools?: boolean;
}

export function ProductDetailModal({
  product,
  onClose,
  lang,
  currency,
  isWishlisted,
  onToggleWishlist,
  siteUrl,
  showAdminTools = false,
}: ProductDetailModalProps) {
  const [showVideo, setShowVideo] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [copiedDirectLink, setCopiedDirectLink] = useState(false);

  useEffect(() => {
    setShowVideo(false);
    setImgError(false);
    setCopiedDirectLink(false);
  }, [product?.id]);

  if (!product) return null;

  const handleCopyDirectLink = async () => {
    const ok = await copyTextToClipboard(getDirectProductUrl(product, siteUrl));
    if (ok) {
      setCopiedDirectLink(true);
      setTimeout(() => setCopiedDirectLink(false), 2000);
    }
  };

  const t = COPY[lang];
  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const description = lang === 'ar' ? product.descriptionAr : product.descriptionEn;
  const whyPicked = lang === 'ar' ? product.whyPickedAr : product.whyPickedEn;
  const pros = lang === 'ar' ? product.prosAr : product.prosEn;
  const cons = lang === 'ar' ? product.consAr : product.consEn;
  const rawSetupGuide = lang === 'ar' ? product.setupGuideAr : product.setupGuideEn;
  const setupSteps = (rawSetupGuide || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const catMeta = CATEGORIES.find((c) => c.id === product.category);
  const catLabel = catMeta ? (lang === 'ar' ? catMeta.labelAr : catMeta.labelEn) : '';
  const expertSummary =
    lang === 'ar'
      ? product.expertSummaryAr || product.expertSummaryEn
      : product.expertSummaryEn || product.expertSummaryAr;
  const hasExpertConsensus = Boolean(expertSummary?.trim());

  const sortedOffers = getSortedStoreOffers(product);
  const bestOffer = sortedOffers[0];
  const lastChecked = getLastPriceChecked(product);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/80 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#0F1938] text-white rounded-2xl border border-[#D4AF37]/35 shadow-[0_24px_70px_rgba(2,6,23,0.85)] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#070E22] border-b border-[#D4AF37]/25 flex items-center justify-between gap-4 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="text-[#E5C158] font-semibold">{catLabel}</span>
            {product.reviewCount > 0 && (
              <>
                <span className="text-slate-500">·</span>
                <span className="text-[#10B981] font-bold tabular-nums">
                  {product.rating.toFixed(1)} ★
                </span>
                <span className="text-slate-400">
                  ({product.reviewCount.toLocaleString()} {t.reviews})
                </span>
              </>
            )}
            {product.isEditorsChoice && (
              <>
                <span className="text-slate-500">·</span>
                <span
                  title={t.editorsChoiceFootnote}
                  className="inline-flex items-center gap-1 text-[#10B981] font-semibold cursor-help underline decoration-dotted underline-offset-2"
                >
                  <span>{t.editorsChoice}</span>
                  <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-pressed={isWishlisted}
              className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                isWishlisted
                  ? 'bg-[#EF4444] border-[#EF4444] text-white'
                  : 'bg-[#0F1938] border-[#D4AF37]/30 text-white hover:border-[#D4AF37]/60'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-white' : 'text-[#EF4444]'}`} />
              <span>{t.wishlistFilter}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="p-2 text-slate-300 hover:text-[#FACC15] rounded-lg hover:bg-[#0F1938] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-7">
          {/* Top Split: Media Gallery + Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-3">
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#070E22] border border-[#D4AF37]/20">
                {showVideo && product.videoUrl ? (
                  <video
                    src={product.videoUrl}
                    poster={product.imageUrl || undefined}
                    controls
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : product.imageUrl && !imgError ? (
                  <SmoothProductImage
                    src={product.imageUrl}
                    alt={title}
                    loading="eager"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ProductIllustration
                    illustrationKey={product.illustrationKey}
                    category={product.category}
                    title={title}
                  />
                )}
              </div>

              {product.videoUrl && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowVideo(false)}
                    className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      !showVideo
                        ? 'bg-[#E5C158] text-[#070E22] border-[#E5C158]'
                        : 'bg-[#070E22] text-slate-200 border-[#D4AF37]/30'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{t.viewPhoto}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowVideo(true)}
                    className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      showVideo
                        ? 'bg-[#EF4444] text-white border-[#EF4444]'
                        : 'bg-[#070E22] text-slate-200 border-[#D4AF37]/30'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{t.watchVideo}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FACC15] leading-tight text-balance">
                  {title}
                </h2>
                <p className="mt-3 text-sm sm:text-[15px] text-white leading-relaxed">
                  {description}
                </p>
              </div>

              {/* Why We Picked It */}
              <div className="bg-[#070E22]/80 border border-[#D4AF37]/25 rounded-xl p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-[#10B981] mb-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t.whyWePicked}</span>
                </div>
                <p className="text-sm text-white/95 leading-relaxed">{whyPicked}</p>
              </div>

              {/* Buyer & Product Highlights Summary (No third-party magazine citations) */}
              {hasExpertConsensus && (
                <div className="bg-[#070E22]/90 border border-[#D4AF37]/40 rounded-xl p-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#E5C158]">
                      <span aria-hidden="true">🏅</span>
                      <span>{t.expertConsensusTitle}</span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-100 leading-relaxed">{expertSummary}</p>
                </div>
              )}

              {product.isEditorsChoice && (
                <p className="text-[11px] text-slate-300 bg-[#070E22]/60 border border-[#D4AF37]/20 rounded-lg px-3 py-2 leading-snug">
                  <strong className="text-[#10B981]">{t.editorsChoice}:</strong>{' '}
                  {t.editorsChoiceFootnote}
                </p>
              )}

              {/* Affiliate Disclosure + Shipping & Returns Notice right before the Buy Button */}
              <div className="bg-[#070E22]/90 border border-[#D4AF37]/30 rounded-xl p-3.5 space-y-1.5 text-xs text-slate-200 leading-relaxed">
                <p>{t.affiliateDisclosureBanner}</p>
                <p className="text-[#E5C158] font-medium">{t.shippingReturnsNotice}</p>
              </div>

              {/* Last Checked Price Summary + Buy Button */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#D4AF37]/20">
                <div>
                  {shouldShowLivePrice(product, bestOffer) ? (
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#10B981]/12 border border-[#10B981]/35 text-sm font-semibold text-[#10B981]">
                      <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
                      <span>
                        {t.livePriceDealsLabel} {bestOffer.storeName}
                      </span>
                    </span>
                  ) : (
                    <>
                      <p className="text-xs text-slate-300 font-medium">
                        {t.lastCheckedPrefix} {lastChecked} ·{' '}
                        <span className="text-[#10B981] font-semibold">
                          {sortedOffers.length === 1
                            ? `${t.availableAtStore} ${bestOffer.storeName}`
                            : bestOffer.storeName}
                        </span>
                      </p>
                      <div className="flex items-baseline gap-2.5 mt-0.5">
                        <span className="font-display text-3xl font-bold text-[#FACC15] tabular-nums">
                          {formatPrice(bestOffer.priceUsd, currency)}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={bestOffer.affiliateUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={() => recordLocalOutboundClick(product, bestOffer.storeName)}
                    className="h-11 px-5 inline-flex items-center justify-center gap-2 bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-bold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>
                      {t.checkPriceCta} {bestOffer.storeName}
                    </span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                  {showAdminTools && (
                    <button
                      type="button"
                      onClick={handleCopyDirectLink}
                      className={`h-11 px-4 inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        copiedDirectLink
                          ? 'bg-[#10B981]/15 border-[#10B981]/60 text-[#10B981]'
                          : 'bg-[#070E22] hover:bg-[#070E22]/80 border-[#D4AF37]/35 hover:border-[#FACC15] text-[#E5C158]'
                      }`}
                    >
                      {copiedDirectLink ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          <span>{t.directLinkCopied}</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="w-4 h-4 shrink-0" />
                          <span>{t.copyDirectLink}</span>
                        </>
                      )}
                    </button>
                  )}
                  <ShareMenu product={product} lang={lang} />
                </div>
              </div>
            </div>
          </div>

          {/* Available Merchant Offers Table (Only shows stores that actually exist) */}
          <div className="bg-[#070E22]/75 border border-[#D4AF37]/30 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D4AF37]/20 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#E5C158]">
                  {sortedOffers.length === 1
                    ? `${t.availableAtStore} ${bestOffer.storeName}`
                    : t.globalStoreComparison}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">{t.lowestVerified}</p>
              </div>
              {!shouldShowLivePrice(product, bestOffer) && (
                <span className="text-xs font-medium text-slate-300">
                  {t.lastCheckedPrefix} {lastChecked}
                </span>
              )}
            </div>

            <div className="divide-y divide-slate-800/80">
              {sortedOffers.map((offer, idx) => {
                const isPrimary = idx === 0;
                const offerIsLive = shouldShowLivePrice(product, offer);
                return (
                  <div
                    key={offer.storeName}
                    className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 ${
                      isPrimary ? 'bg-[#10B981]/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-[160px]">
                      <span className="font-display text-sm sm:text-base font-bold text-white">
                        {offer.storeName}
                      </span>
                      {!offerIsLive && (
                        <span className="text-[11px] text-slate-400">
                          {t.lastCheckedPrefix} {lastChecked}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 ms-auto">
                      {offerIsLive ? (
                        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#10B981]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
                          <span>
                            {t.livePriceDealsLabel} {offer.storeName}
                          </span>
                        </span>
                      ) : (
                        <span
                          className={`font-display text-lg font-bold tabular-nums ${
                            isPrimary ? 'text-[#FACC15]' : 'text-slate-200'
                          }`}
                        >
                          {formatPrice(offer.priceUsd, currency)}
                        </span>
                      )}
                      <a
                        href={offer.affiliateUrl}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        onClick={() => recordLocalOutboundClick(product, offer.storeName)}
                        className={`h-9 px-4 inline-flex items-center gap-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                          isPrimary
                            ? 'bg-[#EF4444] hover:bg-[#DC2626] text-white'
                            : 'bg-[#E5C158] hover:bg-[#FACC15] text-[#070E22]'
                        }`}
                      >
                        <span>
                          {t.checkPriceCta} {offer.storeName}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-5 py-2.5 bg-[#050A18]/75 border-t border-[#D4AF37]/20">
              <p className="text-[11px] text-slate-300 leading-snug">{t.priceDisclaimer}</p>
            </div>
          </div>

          {/* Price-Tier Alternatives (Budget & Pro) */}
          {(product.cheaperAlternativeUrl || product.premiumVersionUrl) && (
            <div className="bg-[#070E22]/75 border border-[#D4AF37]/25 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-[#E5C158]">
                {t.priceAlternativesLabel}
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {product.cheaperAlternativeUrl && (
                  <a
                    href={product.cheaperAlternativeUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="h-9 px-4 inline-flex items-center gap-1.5 bg-[#0F1938] hover:bg-[#10B981]/15 border border-[#10B981]/50 text-[#10B981] text-xs font-bold rounded-lg transition-colors"
                  >
                    <span>{t.cheaperAltBtn}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
                {product.premiumVersionUrl && (
                  <a
                    href={product.premiumVersionUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="h-9 px-4 inline-flex items-center gap-1.5 bg-[#0F1938] hover:bg-[#E5C158]/15 border border-[#D4AF37]/50 text-[#FACC15] text-xs font-bold rounded-lg transition-colors"
                  >
                    <span>{t.premiumAltBtn}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Full Transparency 3-Section Breakdown: Pros, Hidden Cons & Omissions, Setup & Operation Guide */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 1. Pros & Highlights */}
            <div className="bg-[#070E22]/75 border border-[#10B981]/35 rounded-2xl p-5">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#10B981] mb-3 flex items-center gap-2">
                <span aria-hidden="true">🟢</span>
                <span>{t.prosLabel}</span>
              </h3>
              <ul className="space-y-2.5">
                {(pros.length > 0 ? pros : product.highlightsEn).map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-white leading-snug">
                    <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 2. Honest Cons & Manufacturer Omissions */}
            <div className="bg-[#070E22]/75 border border-[#EF4444]/35 rounded-2xl p-5">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#EF4444] mb-3 flex items-center gap-2">
                <span aria-hidden="true">🔴</span>
                <span>{t.consLabel}</span>
              </h3>
              <ul className="space-y-2.5">
                {(cons.length > 0
                  ? cons
                  : [
                      lang === 'ar'
                        ? 'قد تختلف مدة التوصيل ونوع القابس الكهربائي حسب المتجر المختار'
                        : 'Delivery timeline and regional power plug type may vary by selected retailer',
                    ]
                ).map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-200 leading-snug">
                    <Minus className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 3. How It Works & Setup Guide */}
            <div className="bg-[#070E22]/75 border border-[#D4AF37]/35 rounded-2xl p-5">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#FACC15] mb-3 flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#E5C158] shrink-0" />
                <span>{t.setupGuideLabel}</span>
              </h3>
              <div className="space-y-2.5 text-sm text-white/95 leading-relaxed">
                {(setupSteps.length > 0
                  ? setupSteps
                  : [
                      lang === 'ar'
                        ? '1. افحص جميع الملحقات وأزل أي أغطية حماية بلاستيكية قبل التشغيل الأول.\n2. استخدم مصدر طاقة مطابق للجهد الموضح واتبع خطوات الاقتران في الدليل المرفق.'
                        : '1. Inspect included accessories and remove any protective transport films before first use.\n2. Connect to a matching power adapter and complete initial calibration per manual.',
                    ]
                ).map((step, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {step}
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Shipping/Affiliate Notice & Prominent Primary Purchase CTA */}
          <div className="bg-[#070E22]/90 border border-[#D4AF37]/30 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="text-xs text-slate-200 space-y-1 border-b border-slate-800/80 pb-3">
              <p>{t.affiliateDisclosureBanner}</p>
              <p className="text-[#E5C158] font-medium">{t.shippingReturnsNotice}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                {shouldShowLivePrice(product, bestOffer) ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#10B981]/12 border border-[#10B981]/35 text-sm font-semibold text-[#10B981]">
                    <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
                    <span>
                      {t.livePriceDealsLabel} {bestOffer.storeName}
                    </span>
                  </span>
                ) : (
                  <>
                    <p className="text-xs text-slate-300 font-medium">
                      {t.lastCheckedPrefix} {lastChecked} ·{' '}
                      <span className="text-[#10B981] font-semibold">
                        {sortedOffers.length === 1
                          ? `${t.availableAtStore} ${bestOffer.storeName}`
                          : bestOffer.storeName}
                      </span>
                    </p>
                    <div className="flex items-baseline gap-2.5 mt-0.5">
                      <span className="font-display text-2xl sm:text-3xl font-bold text-[#FACC15] tabular-nums">
                        {formatPrice(bestOffer.priceUsd, currency)}
                      </span>
                    </div>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {showAdminTools && (
                  <button
                    type="button"
                    onClick={handleCopyDirectLink}
                    className={`h-11 px-4 inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      copiedDirectLink
                        ? 'bg-[#10B981]/15 border-[#10B981]/60 text-[#10B981]'
                        : 'bg-[#0F1938] hover:bg-[#0F1938]/80 border-[#D4AF37]/35 hover:border-[#FACC15] text-[#E5C158]'
                    }`}
                  >
                    {copiedDirectLink ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>{t.directLinkCopied}</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-4 h-4 shrink-0" />
                        <span>{t.copyDirectLink}</span>
                      </>
                    )}
                  </button>
                )}
                <a
                  href={bestOffer.affiliateUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  onClick={() => recordLocalOutboundClick(product, bestOffer.storeName)}
                  className="h-11 px-6 inline-flex items-center justify-center gap-2 bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-bold rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>
                    {t.checkPriceCta} {bestOffer.storeName}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DealConciergeSectionProps {
  lang: Language;
  currency: Currency;
  fulfilledRequests: PublicFulfilledRequest[];
  activeStores?: StoreName[];
}

export function DealConciergeSection({
  lang,
  currency,
  fulfilledRequests,
  activeStores = [],
}: DealConciergeSectionProps) {
  const t = COPY[lang];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [budgetUsd, setBudgetUsd] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedQuery = productQuery.trim();
    const numericBudget = Number(budgetUsd);

    if (
      !trimmedName ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) ||
      !trimmedQuery ||
      !Number.isFinite(numericBudget) ||
      numericBudget <= 0
    ) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى تعبئة الاسم والبريد الإلكتروني واسم المنتج والميزانية بشكل صحيح.'
          : 'Please complete your name, valid email, product name/specs, and target budget.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const web3Result = await submitToWeb3Forms({
        subject: `NovaPicks Product Request: ${trimmedQuery}`,
        from_name: 'NovaPicks Storefront',
        form_type: 'Request Any Product',
        name: trimmedName,
        email: trimmedEmail,
        product: trimmedQuery,
        budget_usd: Number(numericBudget.toFixed(2)),
        language: lang,
      });

      if (!web3Result.ok) {
        setErrorMsg(
          lang === 'ar'
            ? 'تعذّر إرسال الطلب حالياً. يرجى المحاولة مرة أخرى.'
            : web3Result.error
        );
        return;
      }

      submitLocalCustomerRequest({
        name: trimmedName,
        email: trimmedEmail,
        productQuery: trimmedQuery,
        budgetUsd: numericBudget,
      });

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
            {activeStores.length > 0 && (
              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#E5C158]">
                {activeStores.map((storeName, idx) => (
                  <Fragment key={storeName}>
                    {idx > 0 && (
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span>{storeName}</span>
                  </Fragment>
                ))}
              </div>
            )}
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
                      disabled={submitting}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={lang === 'ar' ? 'الاسم الكريم' : 'Alex Morgan'}
                      className="w-full h-10 px-3 text-sm bg-[#0F1938] text-white placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15] disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                      {t.conciergeEmailLabel} *
                    </label>
                    <input
                      type="email"
                      required
                      disabled={submitting}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-10 px-3 text-sm bg-[#0F1938] text-white placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15] disabled:opacity-60"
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
                      disabled={submitting}
                      value={productQuery}
                      onChange={(e) => setProductQuery(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'مثال: مكنسة روبوت ذكية أو طاحونة قهوة احترافية'
                          : 'e.g. Roborock S8 Ultra or Compact Espresso Grinder'
                      }
                      className="w-full h-10 px-3 text-sm bg-[#0F1938] text-white placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15] disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                      {t.conciergeBudgetLabel} *
                    </label>
                    <input
                      type="number"
                      required
                      disabled={submitting}
                      min="1"
                      step="1"
                      value={budgetUsd}
                      onChange={(e) => setBudgetUsd(e.target.value)}
                      placeholder="150"
                      className="w-full h-10 px-3 text-sm bg-[#0F1938] text-[#FACC15] placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] disabled:opacity-60"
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
                  className="w-full h-11 bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>
                        {lang === 'ar' ? 'جاري إرسال طلبك...' : 'Sending your request...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>{t.conciergeSubmitBtn}</span>
                    </>
                  )}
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
            <span className="text-xs font-medium text-slate-300">{t.priceWhenListed}</span>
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
                  <p className="text-[10px] text-slate-400">{t.priceWhenListed}</p>
                </div>

                <a
                  href={item.foundAffiliateUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="h-9 px-3.5 inline-flex items-center justify-center gap-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg transition-colors"
                >
                  <span>
                    {t.checkPriceCta} {item.foundStoreName}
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

interface NewsletterSectionProps {
  lang: Language;
}

export function NewsletterSection({ lang }: NewsletterSectionProps) {
  const t = COPY[lang];
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubscribe = async (e: FormEvent) => {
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
      const web3Result = await submitToWeb3Forms({
        subject: 'NovaPicks VIP Newsletter Subscription',
        from_name: 'NovaPicks Storefront',
        form_type: 'Newsletter Subscription',
        email: trimmed,
        language: lang,
      });

      if (!web3Result.ok) {
        setErrorMsg(
          lang === 'ar'
            ? 'تعذّر إرسال الاشتراك حالياً. يرجى المحاولة مرة أخرى.'
            : web3Result.error
        );
        return;
      }

      subscribeLocalNewsletter(trimmed, lang);
      setStatusMessage(t.newsletterSuccess);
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
                    disabled={submitting}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.newsletterEmailPlaceholder}
                    aria-label={t.newsletterEmailPlaceholder}
                    className="flex-1 h-11 px-3.5 text-sm bg-[#0F1938] text-white placeholder:text-slate-400 border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15] disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-11 px-5 inline-flex items-center justify-center gap-2 bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                        <span>{lang === 'ar' ? 'جاري الاشتراك...' : 'Subscribing...'}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>{t.newsletterSubscribeBtn}</span>
                      </>
                    )}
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


/* ============================================================================
 * 9. OWNER STORE CONSOLE (AdminModal)
 * ============================================================================ */

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  products: Product[];
  settings: SiteSettings;
  onCatalogUpdated: (products: Product[]) => void;
  onSettingsUpdated: (settings: SiteSettings) => void;
  onFulfilledUpdated: (fulfilled: PublicFulfilledRequest[]) => void;
}

type AdminTab = 'form' | 'manage' | 'requests' | 'newsletter' | 'analytics' | 'seo';

type StoreOfferDraftMap = Record<StoreName, { priceUsd: string; affiliateUrl: string }>;

function createEmptyStoreDrafts(): StoreOfferDraftMap {
  return {
    Amazon: { priceUsd: '', affiliateUrl: '' },
    eBay: { priceUsd: '', affiliateUrl: '' },
    AliExpress: { priceUsd: '', affiliateUrl: '' },
    Temu: { priceUsd: '', affiliateUrl: '' },
    Walmart: { priceUsd: '', affiliateUrl: '' },
  };
}

interface ProductFormState {
  id?: string;
  nameEn: string;
  nameAr: string;
  category: CategoryId;
  originalPriceUsd: string;
  hideFixedPrice: boolean;
  rating: string;
  reviewCount: string;
  code: string;
  searchKeywords: string;
  lastPriceChecked: string;
  imageUrl: string;
  videoUrl: string;
  descriptionEn: string;
  descriptionAr: string;
  whyPickedEn: string;
  whyPickedAr: string;
  prosEnText: string;
  prosArText: string;
  consEnText: string;
  consArText: string;
  setupGuideEn: string;
  setupGuideAr: string;
  storeDrafts: StoreOfferDraftMap;
  cheaperAlternativeUrl: string;
  premiumVersionUrl: string;
  expertSource: string;
  expertSummaryEn: string;
  expertSummaryAr: string;
  expertUrl: string;
  isProductOfTheDay: boolean;
  isWeeklyTrend: boolean;
  isEditorsChoice: boolean;
  isTodaysPick: boolean;
  todaysPickOrder: '' | '1' | '2' | '3';
}

function createEmptyForm(): ProductFormState {
  return {
    nameEn: '',
    nameAr: '',
    category: 'smart-home',
    originalPriceUsd: '',
    hideFixedPrice: true,
    rating: '4.9',
    reviewCount: '0',
    code: '',
    searchKeywords: '',
    lastPriceChecked: DEFAULT_LAST_PRICE_CHECKED,
    imageUrl: '',
    videoUrl: '',
    descriptionEn: '',
    descriptionAr: '',
    whyPickedEn: '',
    whyPickedAr: '',
    prosEnText: '',
    prosArText: '',
    consEnText: '',
    consArText: '',
    setupGuideEn: '',
    setupGuideAr: '',
    storeDrafts: createEmptyStoreDrafts(),
    cheaperAlternativeUrl: '',
    premiumVersionUrl: '',
    expertSource: '',
    expertSummaryEn: '',
    expertSummaryAr: '',
    expertUrl: '',
    isProductOfTheDay: false,
    isWeeklyTrend: false,
    isEditorsChoice: true,
    isTodaysPick: false,
    todaysPickOrder: '',
  };
}

export function AdminModal({
  open,
  onClose,
  lang,
  products,
  settings,
  onCatalogUpdated,
  onSettingsUpdated,
  onFulfilledUpdated,
}: AdminModalProps) {
  const t = COPY[lang];
  const [token, setToken] = useState<string | null>(() =>
    isLocalAdminUnlocked() ? 'local-owner-session' : null
  );
  const [authStatus, setAuthStatus] = useState<{ configured: boolean; usingEnv: boolean }>(() => ({
    configured: isLocalAdminConfigured(),
    usingEnv: false,
  }));
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('form');
  const [form, setForm] = useState<ProductFormState>(createEmptyForm);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formFeedback, setFormFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [importingBackup, setImportingBackup] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  const [aiQuery, setAiQuery] = useState('');
  const [aiPromptCopied, setAiPromptCopied] = useState(false);
  const [aiPasteText, setAiPasteText] = useState('');
  const [aiStatus, setAiStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => loadLocalGeminiApiKey());
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [geminiKeySavedMsg, setGeminiKeySavedMsg] = useState<string | null>(null);
  const [geminiFetching, setGeminiFetching] = useState(false);
  const [geminiSources, setGeminiSources] = useState<Array<{ title: string; uri: string }>>([]);

  const [customerRequests, setCustomerRequests] = useState<CustomerRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [activeFulfillId, setActiveFulfillId] = useState<string | null>(null);
  const [fulfillPrice, setFulfillPrice] = useState('');
  const [fulfillStore, setFulfillStore] = useState<StoreName>('Amazon');
  const [fulfillUrl, setFulfillUrl] = useState('');
  const [fulfillError, setFulfillError] = useState('');
  const [fulfillingSaving, setFulfillingSaving] = useState(false);

  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [loadingSubscribers, setLoadingSubscribers] = useState(false);
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [broadcastProductId, setBroadcastProductId] = useState('');
  const [broadcastLang, setBroadcastLang] = useState<Language>(lang);
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [copiedBroadcast, setCopiedBroadcast] = useState(false);

  const [gscCode, setGscCode] = useState(settings.gscVerificationCode);
  const [siteUrl, setSiteUrl] = useState(settings.siteUrl);
  const [sitemapText, setSitemapText] = useState('');
  const [sitemapCopied, setSitemapCopied] = useState(false);
  const [seoSavedMsg, setSeoSavedMsg] = useState('');

  const [analyticsData, setAnalyticsData] = useState<LocalAnalyticsData>(() => loadLocalAnalytics());
  const [confirmResetAnalytics, setConfirmResetAnalytics] = useState(false);

  useEffect(() => {
    setGscCode(settings.gscVerificationCode);
    setSiteUrl(settings.siteUrl);
  }, [settings]);

  useEffect(() => {
    setBroadcastLang(lang);
  }, [lang]);

  useEffect(() => {
    if (!broadcastProductId && products.length > 0) {
      setBroadcastProductId(products[0].id);
    }
  }, [products, broadcastProductId]);

  useEffect(() => {
    const selected = products.find((p) => p.id === broadcastProductId) || products[0];
    if (!selected) {
      setBroadcastSubject('');
      setBroadcastBody('');
      return;
    }
    const baseOrigin = (
      siteUrl ||
      settings.siteUrl ||
      (typeof window !== 'undefined' ? window.location.origin : 'https://novapicks.store')
    ).replace(/\/+$/, '');
    const productLink = `${baseOrigin}/?product=${encodeURIComponent(selected.slug)}`;
    const imageLink = selected.imageUrl
      ? selected.imageUrl.startsWith('http')
        ? selected.imageUrl
        : `${baseOrigin}${selected.imageUrl}`
      : '';
    const best = getBestStoreOffer(selected);

    const lastCheckedLabel = getLastPriceChecked(selected);

    const useLivePrice = shouldShowLivePrice(selected, best);

    if (broadcastLang === 'ar') {
      const bullets = (
        selected.prosAr.length > 0 ? selected.prosAr : selected.highlightsAr
      )
        .slice(0, 3)
        .map((b) => `• ${b}`)
        .join('\n');
      setBroadcastSubject(
        useLivePrice
          ? `✨ ترشيح نوفا بيكس: ${selected.nameAr}`
          : `✨ ترشيح نوفا بيكس: ${selected.nameAr} ($${best.priceUsd} · آخر فحص للسعر: ${lastCheckedLabel})`
      );
      setBroadcastBody(
        `مرحباً،\n\nاخترنا لك اليوم منتجاً عملياً مميزاً لحياتك اليومية من منصة نوفا بيكس (NovaPicks):\n\n` +
          `📌 المنتج: ${selected.nameAr}\n` +
          (useLivePrice
            ? `💰 السعر المباشر والعروض على ${best.storeName}\n`
            : `💰 السعر (آخر فحص: ${lastCheckedLabel}): $${best.priceUsd} عبر ${best.storeName} (قابل للتغيير في صفحة التاجر)\n`) +
          (imageLink ? `🖼️ رابط صورة المنتج: ${imageLink}\n` : '') +
          `\nأهم الفوائد لحياتك اليومية:\n${bullets || `• ${selected.descriptionAr}`}\n\n` +
          `🔎 اطلع على المراجعة الكاملة والعيوب الصريحة وطريقة التشغيل وروابط المتاجر عبر الرابط المباشر:\n${productLink}\n\n` +
          `مع تحيات فريق NovaPicks — شعارنا الشفافية والصدق.`
      );
    } else {
      const bullets = (
        selected.prosEn.length > 0 ? selected.prosEn : selected.highlightsEn
      )
        .slice(0, 3)
        .map((b) => `• ${b}`)
        .join('\n');
      setBroadcastSubject(
        useLivePrice
          ? `✨ NovaPicks Smart Find: ${selected.nameEn}`
          : `✨ NovaPicks Smart Find: ${selected.nameEn} ($${best.priceUsd} · Last checked: ${lastCheckedLabel})`
      );
      setBroadcastBody(
        `Hi there,\n\nHere is today's handpicked daily-life gadget from NovaPicks:\n\n` +
          `📌 Product: ${selected.nameEn}\n` +
          (useLivePrice
            ? `💰 Live price & deals on ${best.storeName}\n`
            : `💰 Price (Last checked: ${lastCheckedLabel}): $${best.priceUsd} on ${best.storeName} (subject to change)\n`) +
          (imageLink ? `🖼️ Product Image: ${imageLink}\n` : '') +
          `\nWhy it helps your daily routine:\n${bullets || `• ${selected.descriptionEn}`}\n\n` +
          `🔎 Read our full honest breakdown (including cons, setup guide & merchant links):\n${productLink}\n\n` +
          `Transparency & Honesty First,\nThe NovaPicks Team`
      );
    }
  }, [broadcastProductId, broadcastLang, products, siteUrl, settings.siteUrl]);

  useEffect(() => {
    if (!open) return;
    setAuthStatus({ configured: isLocalAdminConfigured(), usingEnv: false });
    if (isLocalAdminUnlocked()) {
      setToken('local-owner-session');
    }
  }, [open]);

  const fetchAdminRequests = () => {
    setLoadingRequests(true);
    try {
      setCustomerRequests(loadLocalRequests());
    } finally {
      setLoadingRequests(false);
    }
  };

  const fetchAdminSubscribers = () => {
    setLoadingSubscribers(true);
    try {
      setSubscribers(loadLocalSubscribers());
    } finally {
      setLoadingSubscribers(false);
    }
  };

  useEffect(() => {
    if (open && token) {
      fetchAdminRequests();
      fetchAdminSubscribers();
      setAnalyticsData(loadLocalAnalytics());
    }
  }, [open, token]);

  if (!open) return null;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authStatus.configured) {
      if (password.length < 6) {
        setAuthError(
          lang === 'ar'
            ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'
            : 'Password must be at least 6 characters.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setAuthError(
          lang === 'ar' ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.'
        );
        return;
      }
    }

    setAuthLoading(true);
    try {
      if (!authStatus.configured) {
        await setupLocalAdminPassword(password);
      } else {
        const ok = await verifyLocalAdminPassword(password);
        if (!ok) {
          setAuthError(
            lang === 'ar' ? 'كلمة المرور غير صحيحة.' : 'Incorrect password.'
          );
          return;
        }
      }
      setToken('local-owner-session');
      setPassword('');
      setConfirmPassword('');
      setAuthStatus({ configured: true, usingEnv: false });
    } catch {
      setAuthError(
        lang === 'ar' ? 'تعذر حفظ الجلسة في المتصفح.' : 'Could not save session in browser storage.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleImageFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;

    setUploadingImage(true);
    setFormFeedback(null);

    try {
      const dataUrl = await compressImageToDataUrl(file);
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      setFormFeedback({
        type: 'ok',
        msg: lang === 'ar' ? 'تم رفع الصورة وحفظها محلياً بنجاح.' : 'Image loaded and ready to save locally.',
      });
    } catch (err) {
      setFormFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Failed to process image.',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const storeOffers: StoreOffer[] = [];
    for (const storeName of GLOBAL_STORES) {
      const draft = form.storeDrafts[storeName];
      const rawPrice = draft.priceUsd.trim();
      const parsedPrice = rawPrice === '' ? 0 : Number(rawPrice);
      const url = draft.affiliateUrl.trim();
      if (url) {
        const safePrice =
          Number.isFinite(parsedPrice) && parsedPrice > 0 ? Number(parsedPrice.toFixed(2)) : 0;
        storeOffers.push({
          storeName,
          priceUsd: safePrice,
          affiliateUrl: url,
        });
      }
    }

    if (storeOffers.length === 0) {
      setFormFeedback({
        type: 'err',
        msg:
          lang === 'ar'
            ? 'يرجى إدخال رابط العمولة لمتجر واحد على الأقل من المتاجر العالمية.'
            : 'Please enter a valid affiliate URL for at least one global store.',
      });
      return;
    }

    setSavingProduct(true);
    setFormFeedback(null);

    const prosEn = form.prosEnText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const prosAr = form.prosArText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const consEn = form.consEnText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const consAr = form.consArText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedReviewCount = Number(form.reviewCount);
    const payload = {
      nameEn: form.nameEn,
      nameAr: form.nameAr || form.nameEn,
      category: form.category,
      originalPriceUsd: form.originalPriceUsd ? Number(form.originalPriceUsd) : undefined,
      hideFixedPrice: form.hideFixedPrice,
      rating: Number(form.rating) || 4.8,
      reviewCount:
        Number.isFinite(parsedReviewCount) && parsedReviewCount > 0
          ? Math.round(parsedReviewCount)
          : 0,
      code: form.code.trim(),
      searchKeywords: form.searchKeywords.trim() || undefined,
      lastPriceChecked: form.lastPriceChecked.trim() || DEFAULT_LAST_PRICE_CHECKED,
      imageUrl: form.imageUrl,
      videoUrl: form.videoUrl,
      descriptionEn: form.descriptionEn,
      descriptionAr: form.descriptionAr || form.descriptionEn,
      whyPickedEn: form.whyPickedEn,
      whyPickedAr: form.whyPickedAr || form.whyPickedEn,
      prosEn,
      prosAr: prosAr.length > 0 ? prosAr : prosEn,
      consEn,
      consAr: consAr.length > 0 ? consAr : consEn,
      setupGuideEn: form.setupGuideEn.trim(),
      setupGuideAr: (form.setupGuideAr || form.setupGuideEn).trim(),
      highlightsEn: prosEn.slice(0, 3),
      highlightsAr: (prosAr.length > 0 ? prosAr : prosEn).slice(0, 3),
      storeOffers,
      cheaperAlternativeUrl: form.cheaperAlternativeUrl.trim(),
      premiumVersionUrl: form.premiumVersionUrl.trim(),
      expertSource: form.expertSource.trim(),
      expertSummaryEn: form.expertSummaryEn.trim(),
      expertSummaryAr: (form.expertSummaryAr || form.expertSummaryEn).trim(),
      expertUrl: form.expertUrl.trim(),
      isProductOfTheDay: form.isProductOfTheDay,
      isWeeklyTrend: form.isWeeklyTrend,
      isEditorsChoice: form.isEditorsChoice,
      isTodaysPick: Boolean(form.todaysPickOrder) || form.isTodaysPick,
      todaysPickOrder: form.todaysPickOrder
        ? (Number(form.todaysPickOrder) as 1 | 2 | 3)
        : null,
    };

    try {
      const isEdit = Boolean(form.id);
      const nextProducts = isEdit
        ? await updateLocalProduct(form.id!, payload)
        : await createLocalProduct(payload);

      onCatalogUpdated(nextProducts);
      setForm(createEmptyForm());
      setAiQuery('');
      setAiPasteText('');
      setAiStatus(null);
      setGeminiSources([]);
      setFormFeedback({
        type: 'ok',
        msg: isEdit
          ? lang === 'ar'
            ? 'تم تحديث المنتج وحفظه في المتصفح بنجاح.'
            : 'Product updated & saved in browser storage.'
          : lang === 'ar'
            ? 'تم نشر المنتج وحفظه في المتصفح بنجاح.'
            : 'Product published & saved in browser storage.',
      });
    } catch (err) {
      setFormFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Could not save product locally.',
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleCopyAiPrompt = async () => {
    const queryToUse = aiQuery.trim() || form.nameEn.trim() || form.nameAr.trim();
    const promptText = buildAiResearchPrompt(queryToUse);
    try {
      await navigator.clipboard.writeText(promptText);
      setAiPromptCopied(true);
      setAiStatus({
        type: 'ok',
        msg:
          lang === 'ar'
            ? 'تم نسخ قالب أمر البحث بنجاح! الصقه في Gemini أو ChatGPT أو Perplexity ثم انسخ النتيجة هنا.'
            : 'AI Research Prompt copied! Paste it into Gemini, ChatGPT, or Perplexity, then paste the JSON result below.',
      });
      setTimeout(() => setAiPromptCopied(false), 2500);
    } catch {
      setAiStatus({
        type: 'err',
        msg:
          lang === 'ar'
            ? 'تعذر الوصول للحافظة تلقائياً — تأكد من أذونات المتصفح.'
            : 'Could not access clipboard — please check browser clipboard permissions.',
      });
    }
  };

  const applyParsedAiDraft = (
    data: ParsedAiProductDraft,
    filledCount: number,
    storeCount: number,
    viaGemini = false
  ) => {
    setForm((prev) => {
      const nextStoreDrafts = { ...prev.storeDrafts };
      for (const storeName of GLOBAL_STORES) {
        const aiOffer = data.storePrices[storeName];
        if (aiOffer) {
          nextStoreDrafts[storeName] = {
            priceUsd: aiOffer.priceUsd,
            affiliateUrl: prev.storeDrafts[storeName].affiliateUrl || aiOffer.affiliateUrl || '',
          };
        }
      }

      return {
        ...prev,
        nameEn: data.nameEn ?? prev.nameEn,
        nameAr: data.nameAr ?? prev.nameAr,
        category: data.category ?? prev.category,
        originalPriceUsd: data.originalPriceUsd ?? prev.originalPriceUsd,
        rating: data.rating ?? prev.rating,
        reviewCount: data.reviewCount ?? prev.reviewCount,
        descriptionEn: data.descriptionEn ?? prev.descriptionEn,
        descriptionAr: data.descriptionAr ?? prev.descriptionAr,
        whyPickedEn: data.whyPickedEn ?? prev.whyPickedEn,
        whyPickedAr: data.whyPickedAr ?? prev.whyPickedAr,
        prosEnText: data.prosEnText ?? prev.prosEnText,
        prosArText: data.prosArText ?? prev.prosArText,
        consEnText: data.consEnText ?? prev.consEnText,
        consArText: data.consArText ?? prev.consArText,
        setupGuideEn: data.setupGuideEn ?? prev.setupGuideEn,
        setupGuideAr: data.setupGuideAr ?? prev.setupGuideAr,
        expertSource: data.expertSource ?? prev.expertSource,
        expertSummaryEn: data.expertSummaryEn ?? prev.expertSummaryEn,
        expertSummaryAr: data.expertSummaryAr ?? prev.expertSummaryAr,
        expertUrl: data.expertUrl ?? prev.expertUrl,
        storeDrafts: nextStoreDrafts,
      };
    });

    setAiStatus({
      type: 'ok',
      msg: viaGemini
        ? lang === 'ar'
          ? `تم تحليل المنتج وتعبئة (${filledCount} حقول و ${storeCount} متاجر) تلقائياً بـ Gemini! أضف روابط العمولة واضغط نشر.`
          : `Gemini AI auto-filled ${filledCount} fields and ${storeCount} store prices! Add your affiliate URLs and click Publish.`
        : lang === 'ar'
          ? `تمت التعبئة التلقائية بنجاح (${filledCount} حقول و ${storeCount} متاجر)! لم يتبقَّ سوى وضع روابط العمولة الخاصة بك والضغط على نشر.`
          : `Auto-filled ${filledCount} product fields and ${storeCount} store prices! Now simply add your affiliate URLs and click Publish.`,
    });
  };

  const handleAutoFillFromAi = () => {
    setGeminiSources([]);
    const result = parseAiResearchResponse(aiPasteText);
    if (!result.ok) {
      setAiStatus({
        type: 'err',
        msg:
          result.error === 'empty'
            ? lang === 'ar'
              ? 'يرجى لصق رد الذكاء الاصطناعي (JSON) داخل المربع أولاً.'
              : 'Please paste the AI JSON response into the box first.'
            : lang === 'ar'
              ? 'تعذر قراءة صيغة JSON من النص الملصق. تأكد من نسخ الرد كاملاً من الذكاء الاصطناعي.'
              : 'Could not parse valid JSON from the pasted text. Please paste the full AI response.',
      });
      return;
    }

    applyParsedAiDraft(result.data, result.filledCount, result.storeCount, false);
  };

  const handleSaveGeminiKey = () => {
    const trimmed = geminiApiKey.trim();
    saveLocalGeminiApiKey(trimmed);
    setGeminiApiKey(trimmed);
    setGeminiKeySavedMsg(
      trimmed
        ? lang === 'ar'
          ? '✓ تم حفظ مفتاح Gemini API في ذاكرة المتصفح.'
          : '✓ Gemini API key saved in browser localStorage.'
        : lang === 'ar'
          ? 'تم مسح مفتاح Gemini API من المتصفح.'
          : 'Gemini API key cleared from browser storage.'
    );
    setTimeout(() => setGeminiKeySavedMsg(null), 3000);
  };

  const handleFetchWithGemini = async () => {
    const queryToUse = aiQuery.trim() || form.nameEn.trim() || form.nameAr.trim();
    if (!queryToUse) {
      setAiStatus({
        type: 'err',
        msg:
          lang === 'ar'
            ? 'يرجى كتابة اسم المنتج في خانة البحث أولاً قبل الضغط على جلب البيانات.'
            : 'Please enter a product name or model in the search input first.',
      });
      return;
    }

    const activeKey = (geminiApiKey || loadLocalGeminiApiKey()).trim();
    if (!activeKey) {
      setAiStatus({
        type: 'err',
        msg:
          lang === 'ar'
            ? 'يرجى إدخال وحفظ مفتاح Google Gemini API السري أولاً في الخانة المخصصة أعلاه.'
            : 'Please enter and save your secret Google Gemini API key first.',
      });
      return;
    }

    // Persist key if entered directly without clicking Save first
    if (loadLocalGeminiApiKey() !== activeKey) {
      saveLocalGeminiApiKey(activeKey);
    }

    setGeminiFetching(true);
    setAiStatus(null);
    setGeminiSources([]);

    try {
      const ai = new GoogleGenAI({ apiKey: activeKey });
      const promptText = buildAiResearchPrompt(queryToUse);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: promptText,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        setAiStatus({
          type: 'err',
          msg:
            lang === 'ar'
              ? 'لم يرجع Gemini أي نص لهذا المنتج. حاول مرة أخرى أو اكتب اسم الموديل بدقة أكبر.'
              : 'Gemini returned an empty response. Try again with a more specific model name.',
        });
        return;
      }

      setAiPasteText(rawText);
      const parsed = parseAiResearchResponse(rawText);
      if (!parsed.ok) {
        setAiStatus({
          type: 'err',
          msg:
            lang === 'ar'
              ? 'ردّ Gemini بنص غير مطابق لصيغة JSON المتوقعة؛ تم وضعه في المربع أدناه للمراجعة.'
              : 'Gemini returned text that could not be parsed as JSON; placed in the box below for inspection.',
        });
        return;
      }

      applyParsedAiDraft(parsed.data, parsed.filledCount, parsed.storeCount, true);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err || 'Unknown error');
      const lower = rawMessage.toLowerCase();
      let friendlyMsg = rawMessage;
      if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('400')) {
        friendlyMsg =
          lang === 'ar'
            ? 'مفتاح Gemini API غير صالح. تأكد من نسخ المفتاح الصحيح وحفظه مجدداً.'
            : 'Invalid Gemini API key. Please verify and save a valid key.';
      } else if (lower.includes('permission_denied') || lower.includes('403')) {
        friendlyMsg =
          lang === 'ar'
            ? 'تم رفض الصلاحية (403). تأكد من تفعيل Gemini API لمفتاحك.'
            : 'Permission denied (403). Ensure Generative Language / Gemini API access is enabled for this key.';
      } else if (lower.includes('resource_exhausted') || lower.includes('429')) {
        friendlyMsg =
          lang === 'ar'
            ? 'تم تجاوز حد الطلبات (429). انتظر قليلاً ثم أعد المحاولة.'
            : 'Rate limit / quota exceeded (429). Please wait a moment and try again.';
      }
      setAiStatus({
        type: 'err',
        msg:
          lang === 'ar'
            ? `تعذر جلب البيانات من Gemini: ${friendlyMsg}`
            : `Gemini fetch failed: ${friendlyMsg}`,
      });
    } finally {
      setGeminiFetching(false);
    }
  };

  const handleQuickToggle = async (
    product: Product,
    field: 'isProductOfTheDay' | 'isWeeklyTrend' | 'isEditorsChoice' | 'isTodaysPick'
  ) => {
    if (!token) return;
    try {
      const nextProducts = await updateLocalProduct(product.id, { [field]: !product[field] });
      onCatalogUpdated(nextProducts);
    } catch {
      // ignore
    }
  };

  const handleSetTodaysPickOrder = async (productId: string, order: 1 | 2 | 3 | null) => {
    if (!token) return;
    try {
      const nextProducts = await updateLocalTodaysPickPosition(productId, order);
      onCatalogUpdated(nextProducts);
    } catch {
      // ignore
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!token) return;
    try {
      const nextProducts = await deleteLocalProduct(id);
      onCatalogUpdated(nextProducts);
      setConfirmDeleteId(null);
    } catch {
      // ignore
    }
  };

  const handleClearAllProducts = async () => {
    if (!token) return;
    setClearingAll(true);
    try {
      const nextProducts = await clearAllLocalProducts();
      onCatalogUpdated(nextProducts);
      setConfirmClearAll(false);
      setConfirmDeleteId(null);
      setBackupFeedback({
        type: 'ok',
        msg: lang === 'ar' ? 'تم مسح جميع المنتجات من المتجر.' : 'All catalog products cleared.',
      });
    } finally {
      setClearingAll(false);
    }
  };

  const handleExportBackup = () => {
    if (!token) return;
    try {
      const payload = {
        app: 'NovaPicks',
        version: 1,
        exportedAt: new Date().toISOString(),
        count: products.length,
        products,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `novapicks-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setBackupFeedback({
        type: 'ok',
        msg:
          lang === 'ar'
            ? `✓ تم تصدير ${products.length} منتجاً وصورهم بنجاح في ملف JSON احتياطي.`
            : `✓ Exported ${products.length} products and images to JSON backup.`,
      });
    } catch {
      setBackupFeedback({
        type: 'err',
        msg: lang === 'ar' ? 'تعذر تصدير النسخة الاحتياطية.' : 'Failed to export backup file.',
      });
    }
  };

  const handleExportPublishedSeedCatalog = () => {
    if (!token) return;
    try {
      const exportedAt = new Date().toISOString();
      const tsContent = generatePublishedSeedCatalogTsContent(products, settings, exportedAt);
      const blob = new Blob([tsContent], {
        type: 'text/typescript;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'seedCatalog.ts';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      const picksSummary = ([1, 2, 3] as const)
        .map((slot) => {
          const item = products.find((p) => p.todaysPickOrder === slot);
          return item
            ? `#${slot} ${item.code ? `[${item.code}] ` : ''}${item.nameEn.slice(0, 24)}`
            : `#${slot} —`;
        })
        .join(', ');
      setBackupFeedback({
        type: 'ok',
        msg:
          lang === 'ar'
            ? `✓ تم تصدير seedCatalog.ts (${products.length} منتجاً) مع INITIAL_PRODUCTS وأكواد البحث ومواضع مختارات اليوم. ارفعه إلى src/utils/seedCatalog.ts على GitHub. (${picksSummary})`
            : `✓ Exported seedCatalog.ts (${products.length} products) exporting INITIAL_PRODUCTS with codes and Today's Picks. Upload directly to src/utils/seedCatalog.ts on GitHub. (${picksSummary})`,
      });
    } catch {
      setBackupFeedback({
        type: 'err',
        msg:
          lang === 'ar'
            ? 'تعذر إنشاء ملف seedCatalog.ts المنشور.'
            : 'Failed to generate published seedCatalog.ts file.',
      });
    }
  };

  const handleImportBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token) return;

    setImportingBackup(true);
    setBackupFeedback(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const items = Array.isArray(parsed)
        ? parsed
        : parsed &&
            typeof parsed === 'object' &&
            Array.isArray((parsed as { products?: unknown }).products)
          ? (parsed as { products: unknown[] }).products
          : null;

      if (!items || items.some((item) => !item || typeof item !== 'object')) {
        throw new Error(
          lang === 'ar'
            ? 'ملف النسخة الاحتياطية غير صالح. يرجى اختيار ملف JSON صحيح خاص بمتجر NovaPicks.'
            : 'Invalid backup file. Please select a valid NovaPicks JSON backup file.'
        );
      }

      const restored = await importLocalCatalogBackup(items as Partial<Product>[]);
      onCatalogUpdated(restored);
      setBackupFeedback({
        type: 'ok',
        msg:
          lang === 'ar'
            ? `✓ تمت استعادة ${restored.length} منتجاً وصورهم بنجاح وحفظهم في IndexedDB.`
            : `✓ Restored ${restored.length} products & images into IndexedDB.`,
      });
    } catch (err) {
      setBackupFeedback({
        type: 'err',
        msg:
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'فشل استيراد ملف النسخة الاحتياطية.'
              : 'Failed to import backup file.',
      });
    } finally {
      setImportingBackup(false);
    }
  };

  const startEditing = (product: Product) => {
    const drafts = createEmptyStoreDrafts();
    const offers =
      Array.isArray(product.storeOffers) && product.storeOffers.length > 0
        ? product.storeOffers
        : [
            {
              storeName: product.storeName,
              priceUsd: product.priceUsd,
              affiliateUrl: product.affiliateUrl,
            },
          ];

    for (const offer of offers) {
      if (drafts[offer.storeName]) {
        drafts[offer.storeName] = {
          priceUsd: offer.priceUsd > 0 ? String(offer.priceUsd) : '',
          affiliateUrl: offer.affiliateUrl,
        };
      }
    }

    setForm({
      id: product.id,
      nameEn: product.nameEn,
      nameAr: product.nameAr,
      category: product.category,
      originalPriceUsd: product.originalPriceUsd ? String(product.originalPriceUsd) : '',
      hideFixedPrice: Boolean(product.hideFixedPrice) || !product.priceUsd || product.priceUsd <= 0,
      rating: String(product.rating),
      reviewCount: String(product.reviewCount ?? 0),
      code: product.code || '',
      searchKeywords: product.searchKeywords || '',
      lastPriceChecked: getLastPriceChecked(product),
      imageUrl: product.imageUrl,
      videoUrl: product.videoUrl || '',
      descriptionEn: product.descriptionEn,
      descriptionAr: product.descriptionAr,
      whyPickedEn: product.whyPickedEn || '',
      whyPickedAr: product.whyPickedAr || '',
      prosEnText: (product.prosEn || product.highlightsEn || []).join('\n'),
      prosArText: (product.prosAr || product.highlightsAr || []).join('\n'),
      consEnText: (product.consEn || []).join('\n'),
      consArText: (product.consAr || []).join('\n'),
      setupGuideEn: product.setupGuideEn || '',
      setupGuideAr: product.setupGuideAr || '',
      storeDrafts: drafts,
      cheaperAlternativeUrl: product.cheaperAlternativeUrl || '',
      premiumVersionUrl: product.premiumVersionUrl || '',
      expertSource: product.expertSource || '',
      expertSummaryEn: product.expertSummaryEn || '',
      expertSummaryAr: product.expertSummaryAr || '',
      expertUrl: product.expertUrl || '',
      isProductOfTheDay: product.isProductOfTheDay,
      isWeeklyTrend: product.isWeeklyTrend,
      isEditorsChoice: product.isEditorsChoice,
      isTodaysPick: Boolean(product.isTodaysPick) || Boolean(product.todaysPickOrder),
      todaysPickOrder:
        product.todaysPickOrder === 1 ||
        product.todaysPickOrder === 2 ||
        product.todaysPickOrder === 3
          ? (String(product.todaysPickOrder) as '1' | '2' | '3')
          : '',
    });
    setFormFeedback(null);
    setTab('form');
  };

  const handleFulfillRequest = (e: FormEvent, requestId: string) => {
    e.preventDefault();
    if (!token) return;
    setFulfillError('');

    const priceNum = Number(fulfillPrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0 || !fulfillUrl.trim()) {
      setFulfillError(
        lang === 'ar'
          ? 'أدخل السعر المتوفر ورابط العمولة الصحيح (https://...).'
          : 'Enter a valid found price and https:// affiliate link.'
      );
      return;
    }

    setFulfillingSaving(true);
    try {
      const data = fulfillLocalCustomerRequest(
        requestId,
        priceNum,
        fulfillStore,
        fulfillUrl.trim()
      );
      setCustomerRequests(data.requests);
      onFulfilledUpdated(data.fulfilledRequests);
      setActiveFulfillId(null);
      setFulfillPrice('');
      setFulfillUrl('');
    } catch (err) {
      setFulfillError(err instanceof Error ? err.message : 'Could not update request.');
    } finally {
      setFulfillingSaving(false);
    }
  };

  const handleDeleteRequest = (requestId: string) => {
    if (!token) return;
    const data = deleteLocalCustomerRequest(requestId);
    setCustomerRequests(data.requests);
    onFulfilledUpdated(data.fulfilledRequests);
  };

  const handleDeleteSubscriber = (subId: string) => {
    if (!token) return;
    setSubscribers(deleteLocalSubscriber(subId));
  };

  const handleCopyAllEmails = async () => {
    if (subscribers.length === 0) return;
    try {
      await navigator.clipboard.writeText(subscribers.map((s) => s.email).join(', '));
      setCopiedEmails(true);
      setTimeout(() => setCopiedEmails(false), 2000);
    } catch {
      setCopiedEmails(false);
    }
  };

  const handleExportSubscribersCsv = () => {
    if (subscribers.length === 0) return;
    const sanitizeCsvCell = (raw: string) => {
      const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = [
      'Email,Language,SubscribedAt',
      ...subscribers.map((s) =>
        [sanitizeCsvCell(s.email), sanitizeCsvCell(s.lang), sanitizeCsvCell(s.createdAt)].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'novapicks-newsletter-subscribers.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyBroadcastMessage = async () => {
    const fullMessage = `${broadcastSubject}\n\n${broadcastBody}`.trim();
    if (!fullMessage) return;
    try {
      await navigator.clipboard.writeText(fullMessage);
      setCopiedBroadcast(true);
      setTimeout(() => setCopiedBroadcast(false), 2000);
    } catch {
      setCopiedBroadcast(false);
    }
  };

  const handleSaveSeoSettings = (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSeoSavedMsg('');
    try {
      const saved = saveLocalSettings({
        gscVerificationCode: gscCode,
        siteUrl,
      });
      onSettingsUpdated(saved);
      setSeoSavedMsg(
        lang === 'ar'
          ? 'تم حفظ كود Google Search Console بنجاح.'
          : 'Google Search Console settings saved.'
      );
    } catch {
      setSeoSavedMsg('Failed to save settings.');
    }
  };

  const handleGenerateAndCopySitemap = async () => {
    const base = siteUrl || (typeof window !== 'undefined' ? window.location.origin : '');
    const xml = buildSitemapXml(base, products);
    setSitemapText(xml);
    try {
      await navigator.clipboard.writeText(xml);
      setSitemapCopied(true);
      setTimeout(() => setSitemapCopied(false), 2000);
    } catch {
      setSitemapCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/80 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t.adminTitle}
    >
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#0F1938] text-white rounded-2xl shadow-[0_24px_70px_rgba(2,6,23,0.85)] border border-[#D4AF37]/35 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#070E22] border-b border-[#D4AF37]/25 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#FACC15]" />
            <h2 className="font-display text-base sm:text-lg font-bold text-[#E5C158]">
              {t.adminTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {token && (
              <>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#10B981] hover:bg-[#059669] text-[#050A18] rounded-lg transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Backup (JSON)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    lockLocalAdminSession();
                    setToken(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0F1938] hover:bg-slate-800 border border-[#D4AF37]/25 text-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.logout}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="p-1.5 text-slate-300 hover:text-[#FACC15] rounded-lg hover:bg-[#0F1938] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {!token ? (
            <form onSubmit={handleAuthSubmit} className="max-w-md mx-auto py-8 space-y-4">
              <div className="text-center space-y-2 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-[#070E22] border border-[#D4AF37]/30 flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-6 h-6 text-[#FACC15]" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#E5C158]">
                  {authStatus.configured ? t.adminLoginTitle : t.adminSetupTitle}
                </h3>
                <p className="text-sm text-slate-300">
                  {authStatus.configured ? t.adminLoginSubtitle : t.adminSetupSubtitle}
                </p>
              </div>

              <div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  className="w-full h-11 px-3.5 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                />
              </div>

              {!authStatus.configured && (
                <div>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t.confirmPasswordPlaceholder}
                    className="w-full h-11 px-3.5 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                  />
                </div>
              )}

              {authError && (
                <p className="text-xs font-medium text-red-300 bg-red-950/60 border border-red-500/40 rounded-lg px-3 py-2">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white text-sm font-bold rounded-lg transition-colors cursor-pointer"
              >
                {authStatus.configured ? t.unlockBtn : t.setupBtn}
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              {/* Tabs */}
              <div className="flex flex-wrap items-center gap-2 border-b border-[#D4AF37]/20 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setTab('form');
                    setFormFeedback(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    tab === 'form'
                      ? 'bg-[#FACC15] text-[#070E22]'
                      : 'bg-[#070E22] border border-[#D4AF37]/25 text-slate-200 hover:border-[#D4AF37]/60'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {form.id ? (lang === 'ar' ? 'تعديل المنتج' : 'Edit Product') : t.addProductTab}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('manage')}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    tab === 'manage'
                      ? 'bg-[#FACC15] text-[#070E22]'
                      : 'bg-[#070E22] border border-[#D4AF37]/25 text-slate-200 hover:border-[#D4AF37]/60'
                  }`}
                >
                  {t.manageProductsTab} ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('requests');
                    fetchAdminRequests();
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    tab === 'requests'
                      ? 'bg-[#FACC15] text-[#070E22]'
                      : 'bg-[#070E22] border border-[#D4AF37]/25 text-slate-200 hover:border-[#D4AF37]/60'
                  }`}
                >
                  <Inbox className="w-3.5 h-3.5" />
                  <span>
                    {t.requestsTab} ({customerRequests.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('newsletter');
                    fetchAdminSubscribers();
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    tab === 'newsletter'
                      ? 'bg-[#FACC15] text-[#070E22]'
                      : 'bg-[#070E22] border border-[#D4AF37]/25 text-slate-200 hover:border-[#D4AF37]/60'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>
                    {t.newsletterTab} ({subscribers.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('seo')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    tab === 'seo'
                      ? 'bg-[#FACC15] text-[#070E22]'
                      : 'bg-[#070E22] border border-[#D4AF37]/25 text-slate-200 hover:border-[#D4AF37]/60'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{t.seoTab}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('analytics');
                    setConfirmResetAnalytics(false);
                    setAnalyticsData(loadLocalAnalytics());
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    tab === 'analytics'
                      ? 'bg-[#FACC15] text-[#070E22]'
                      : 'bg-[#070E22] border border-[#D4AF37]/25 text-slate-200 hover:border-[#D4AF37]/60'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>{t.analyticsTab}</span>
                </button>
              </div>

              {/* TAB 1: Add / Edit Product with 6 Global Store Prices */}
              {tab === 'form' && (
                <form onSubmit={handleSaveProduct} className="space-y-5">
                  {/* AI Product Research & 1-Click Auto-Fill Toolkit */}
                  <div className="bg-[#070E22]/90 border border-[#D4AF37]/40 rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#FACC15]">
                        <Sparkles className="w-4 h-4 text-[#10B981] shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'مساعد البحث والاستيراد الآلي بالذكاء الاصطناعي (تعبئة بضغطة زر)'
                            : 'AI Product Research & 1-Click Smart Auto-Fill'}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-slate-300">
                        {lang === 'ar'
                          ? 'اتصال مباشر بـ Gemini المجاني (gemini-2.5-flash) + تعبئة JSON'
                          : 'Direct Gemini API (gemini-2.5-flash) + JSON Auto-Fill'}
                      </span>
                    </div>

                    {/* Secret Google Gemini API Key (Stored in browser localStorage) */}
                    <div className="bg-[#0F1938]/90 border border-[#D4AF37]/25 rounded-xl p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="novapicks-gemini-key"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5C158]"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#FACC15]" />
                          <span>
                            {lang === 'ar'
                              ? 'مفتاح Google Gemini API السري (يُحفظ في ذاكرة المتصفح)'
                              : 'Secret Google Gemini API Key (Browser localStorage)'}
                          </span>
                        </label>
                        {geminiApiKey.trim() && (
                          <span className="text-[11px] font-semibold text-[#10B981]">
                            {lang === 'ar' ? '● المفتاح مهيّأ' : '● Key configured'}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                          <input
                            id="novapicks-gemini-key"
                            type={showGeminiKey ? 'text' : 'password'}
                            value={geminiApiKey}
                            onChange={(e) => setGeminiApiKey(e.target.value)}
                            autoComplete="off"
                            spellCheck={false}
                            dir="ltr"
                            placeholder="AIzaSy..."
                            className="w-full h-9 pl-3 pr-9 text-xs font-mono bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowGeminiKey((prev) => !prev)}
                            aria-label={showGeminiKey ? 'Hide API key' : 'Show API key'}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#FACC15] cursor-pointer"
                          >
                            {showGeminiKey ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleSaveGeminiKey}
                          className="h-9 px-3.5 inline-flex items-center justify-center gap-1.5 bg-[#070E22] hover:bg-[#16244F] text-[#FACC15] border border-[#D4AF37]/40 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'حفظ المفتاح' : 'Save Key'}</span>
                        </button>
                      </div>

                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {lang === 'ar'
                          ? 'يُحفظ المفتاح سرياً داخل ذاكرة متصفحك فقط (localStorage) للاتصال بـ Gemini مباشرة من جهازك. أغلق لوحة الإدارة عند استخدام جهاز مشترك.'
                          : 'Stored privately in your browser localStorage for direct owner requests. Lock the console when sharing a device.'}
                      </p>
                      {geminiKeySavedMsg && (
                        <p className="text-[11px] font-semibold text-[#10B981]">
                          {geminiKeySavedMsg}
                        </p>
                      )}
                    </div>

                    {/* Step 1: Product Query + Auto-Fetch with Gemini + Copy AI Research Prompt */}
                    <div className="flex flex-col lg:flex-row gap-2.5">
                      <input
                        type="text"
                        value={aiQuery}
                        onChange={(e) => setAiQuery(e.target.value)}
                        placeholder={
                          lang === 'ar'
                            ? 'اكتب اسم المنتج للبحث عنه (مثال: Dreame L10s Ultra أو AeroGarden)...'
                            : 'Enter product name or model to research (e.g. Dreame L10s Ultra)...'
                        }
                        className="flex-1 h-10 px-3 text-xs sm:text-sm bg-[#0F1938] text-white border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                      />
                      <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleFetchWithGemini}
                          disabled={geminiFetching}
                          className="h-10 px-4 inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-[#059669] disabled:opacity-65 text-[#070E22] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {geminiFetching ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Sparkles className="w-4 h-4" />
                          )}
                          <span>
                            {geminiFetching
                              ? lang === 'ar'
                                ? 'جاري البحث والتعبئة...'
                                : 'Searching & Filling...'
                              : lang === 'ar'
                                ? 'جلب البيانات تلقائياً بـ Gemini'
                                : 'Auto-Fetch with Gemini'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleCopyAiPrompt}
                          className="h-10 px-4 inline-flex items-center justify-center gap-2 bg-[#E5C158] hover:bg-[#FACC15] text-[#070E22] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {aiPromptCopied ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                          <span>
                            {aiPromptCopied
                              ? lang === 'ar'
                                ? '✓ تم نسخ قالب البحث!'
                                : '✓ AI Prompt Copied!'
                              : lang === 'ar'
                                ? '📋 نسخ قالب أمر البحث للذكاء الاصطناعي'
                                : '📋 Copy AI Research Prompt'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Step 2: 1-Click Smart Paste & Auto-Fill */}
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-[#10B981]">
                        {lang === 'ar'
                          ? '⚡ ألصق نتيجة الذكاء الاصطناعي هنا للتعبئة التلقائية'
                          : '⚡ Paste AI JSON Output Here for 1-Click Auto-Fill'}
                      </label>
                      <textarea
                        rows={3}
                        value={aiPasteText}
                        onChange={(e) => setAiPasteText(e.target.value)}
                        placeholder={
                          lang === 'ar'
                            ? '{"nameEn": "...", "nameAr": "...", "prices": {"Amazon": 119, ...}}'
                            : '{"nameEn": "...", "nameAr": "...", "prices": {"Amazon": 119, ...}}'
                        }
                        dir="ltr"
                        className="w-full p-2.5 text-xs font-mono bg-[#0F1938] text-slate-100 border border-[#10B981]/35 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                      />
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleAutoFillFromAi}
                          className="h-9 px-4 inline-flex items-center gap-2 bg-[#10B981] hover:bg-[#059669] text-[#070E22] text-xs font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'ar'
                              ? 'تعبئة الحقول تلقائياً (Auto-Fill Form)'
                              : 'Auto-Fill Form'}
                          </span>
                        </button>
                        {aiPasteText && (
                          <button
                            type="button"
                            onClick={() => {
                              setAiPasteText('');
                              setAiStatus(null);
                              setGeminiSources([]);
                            }}
                            className="h-9 px-3 text-xs font-semibold text-slate-300 hover:text-white bg-[#0F1938] border border-slate-700 rounded-lg cursor-pointer"
                          >
                            {lang === 'ar' ? 'مسح المربع' : 'Clear'}
                          </button>
                        )}
                      </div>
                    </div>

                    {aiStatus && (
                      <div
                        className={`text-xs font-medium rounded-lg px-3 py-2 border space-y-2 ${
                          aiStatus.type === 'ok'
                            ? 'bg-emerald-950/60 text-[#10B981] border-[#10B981]/40'
                            : 'bg-red-950/60 text-[#EF4444] border-[#EF4444]/40'
                        }`}
                      >
                        <p>{aiStatus.msg}</p>
                        {geminiSources.length > 0 && (
                          <div className="pt-1 border-t border-[#10B981]/25 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                            <span className="font-semibold text-[#FACC15]">
                              {lang === 'ar' ? 'مصادر البحث:' : 'Web sources:'}
                            </span>
                            {geminiSources.map((src) => (
                              <a
                                key={src.uri}
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 underline hover:text-[#FACC15] max-w-[220px] truncate"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                <span className="truncate">{src.title}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        Product Name (English) *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.nameEn}
                        onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                        placeholder="e.g. Aether Smart Matter Hub"
                        className="w-full h-10 px-3 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        اسم المنتج (بالعربية)
                      </label>
                      <input
                        type="text"
                        value={form.nameAr}
                        onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                        placeholder="مثال: مركز المنزل الذكي إيثير"
                        className="w-full h-10 px-3 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        Category *
                      </label>
                      <select
                        value={form.category}
                        onChange={(e) =>
                          setForm({ ...form, category: e.target.value as CategoryId })
                        }
                        className="w-full h-10 px-2.5 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {lang === 'ar' ? c.labelAr : c.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        Original MSRP ($ USD)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        value={form.originalPriceUsd}
                        onChange={(e) => setForm({ ...form, originalPriceUsd: e.target.value })}
                        placeholder="199.00"
                        className="w-full h-10 px-3 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        Rating (1.0 - 5.0)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="1"
                        max="5"
                        value={form.rating}
                        onChange={(e) => setForm({ ...form, rating: e.target.value })}
                        className="w-full h-10 px-3 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Review Count, Last Price Checked, Exact Code & Extra Keywords */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        {lang === 'ar'
                          ? 'عدد التقييمات (0 لإخفاء النجوم)'
                          : 'Review Count (0 hides rating)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.reviewCount}
                        onChange={(e) => setForm({ ...form, reviewCount: e.target.value })}
                        placeholder="0"
                        className="w-full h-10 px-3 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        {lang === 'ar' ? 'تاريخ آخر فحص للسعر' : 'Last Price Checked'}
                      </label>
                      <input
                        type="text"
                        value={form.lastPriceChecked}
                        onChange={(e) => setForm({ ...form, lastPriceChecked: e.target.value })}
                        placeholder="Dec 16, 2026"
                        className="w-full h-10 px-3 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#FACC15] mb-1">
                        {lang === 'ar' ? 'كود البحث المباشر (Code)' : 'Exact Search Code (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={form.code}
                        onChange={(e) =>
                          setForm({ ...form, code: e.target.value.toUpperCase() })
                        }
                        placeholder="e.g. VACUUM01, NECK01, SCALE01"
                        dir="ltr"
                        className="w-full h-10 px-3 text-sm font-mono bg-[#070E22] text-[#FACC15] border border-[#FACC15]/40 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        {lang === 'ar'
                          ? 'كلمات مفتاحية إضافية (اختياري)'
                          : 'Extra Keywords (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={form.searchKeywords}
                        onChange={(e) => setForm({ ...form, searchKeywords: e.target.value })}
                        placeholder="cordless stick vacuum, cordless..."
                        className="w-full h-10 px-3 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* 6 Global Stores Price & Affiliate Link Grid */}
                  <div className="bg-[#070E22]/80 border border-[#D4AF37]/30 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#FACC15]">
                        {lang === 'ar'
                          ? 'روابط المتاجر والأسعار (السعر اختياري — يمكنك تركه فارغاً أو إدخال 0)'
                          : 'Merchant Offers & Prices (Price is optional — leave empty or enter 0 for live price)'}
                      </h3>
                      <span className="text-[11px] font-medium text-slate-300">
                        {t.lastCheckedPrefix} {form.lastPriceChecked || DEFAULT_LAST_PRICE_CHECKED}
                      </span>
                    </div>

                    <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#0F1938] border border-emerald-500/35 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.hideFixedPrice}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, hideFixedPrice: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#10B981] rounded cursor-pointer shrink-0"
                      />
                      <span className="text-xs font-semibold text-emerald-300">
                        Show &apos;Check live price&apos; instead of fixed number
                      </span>
                    </label>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {GLOBAL_STORES.map((storeName) => {
                        const draft = form.storeDrafts[storeName];
                        return (
                          <div
                            key={storeName}
                            className="p-2.5 rounded-lg bg-[#0F1938] border border-[#D4AF37]/20 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">{storeName}</span>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={draft.priceUsd}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    storeDrafts: {
                                      ...prev.storeDrafts,
                                      [storeName]: {
                                        ...prev.storeDrafts[storeName],
                                        priceUsd: e.target.value,
                                      },
                                    },
                                  }))
                                }
                                placeholder="Optional ($ USD)"
                                className="w-32 h-8 px-2.5 text-xs bg-[#070E22] text-[#FACC15] border border-[#D4AF37]/30 rounded tabular-nums"
                              />
                            </div>
                            <input
                              type="url"
                              value={draft.affiliateUrl}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  storeDrafts: {
                                    ...prev.storeDrafts,
                                    [storeName]: {
                                      ...prev.storeDrafts[storeName],
                                      affiliateUrl: e.target.value,
                                    },
                                  },
                                }))
                              }
                              placeholder={`${storeName} Affiliate URL (https://...)`}
                              className="w-full h-8 px-2.5 text-xs bg-[#070E22] text-white border border-slate-700 rounded"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Image URL or Upload + Optional Video URL */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        Image URL or Upload Photo
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={form.imageUrl}
                          onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                          placeholder="https://... or upload file"
                          className="flex-1 h-10 px-3 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                        />
                        <label className="h-10 px-3 inline-flex items-center gap-1.5 bg-[#E5C158] hover:bg-[#FACC15] text-[#070E22] text-xs font-bold rounded-lg cursor-pointer shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingImage ? '...' : lang === 'ar' ? 'رفع' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={handleImageFileUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        Short Video URL (Optional MP4/WebM)
                      </label>
                      <input
                        type="text"
                        value={form.videoUrl}
                        onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                        placeholder="https://.../demo.mp4"
                        className="w-full h-10 px-3 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Optional Price-Tier Alternatives */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#10B981] mb-1">
                        {lang === 'ar'
                          ? 'رابط بدائل أرخص مشابهة (اختياري)'
                          : 'Cheaper Alternatives URL (Optional)'}
                      </label>
                      <input
                        type="url"
                        value={form.cheaperAlternativeUrl}
                        onChange={(e) =>
                          setForm({ ...form, cheaperAlternativeUrl: e.target.value })
                        }
                        placeholder="https://..."
                        className="w-full h-10 px-3 text-sm bg-[#070E22] text-white border border-[#10B981]/35 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        {lang === 'ar'
                          ? 'رابط نسخ احترافية أعلى Pro (اختياري)'
                          : 'Premium / Pro Versions URL (Optional)'}
                      </label>
                      <input
                        type="url"
                        value={form.premiumVersionUrl}
                        onChange={(e) => setForm({ ...form, premiumVersionUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full h-10 px-3 text-sm bg-[#070E22] text-white border border-[#D4AF37]/35 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Descriptions & Why We Picked It */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        Marketing Description (English)
                      </label>
                      <textarea
                        rows={2}
                        value={form.descriptionEn}
                        onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                        placeholder="Focus on the problem solved..."
                        className="w-full p-2.5 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        الوصف التسويقي (بالعربية)
                      </label>
                      <textarea
                        rows={2}
                        value={form.descriptionAr}
                        onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })}
                        placeholder="اشرح المشكلة التي يحلها المنتج..."
                        className="w-full p-2.5 text-sm bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        Why We Picked It (English)
                      </label>
                      <textarea
                        rows={2}
                        value={form.whyPickedEn}
                        onChange={(e) => setForm({ ...form, whyPickedEn: e.target.value })}
                        placeholder="Why this stands above alternatives..."
                        className="w-full p-2.5 text-xs bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        لماذا اخترناه؟ (بالعربية)
                      </label>
                      <textarea
                        rows={2}
                        value={form.whyPickedAr}
                        onChange={(e) => setForm({ ...form, whyPickedAr: e.target.value })}
                        placeholder="سبب تفوق هذا المنتج على المنافسين..."
                        className="w-full p-2.5 text-xs bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Pros & Hidden Cons / Manufacturer Omissions */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#10B981] mb-1">
                        Pros & Highlights (EN — one per line)
                      </label>
                      <textarea
                        rows={2}
                        value={form.prosEnText}
                        onChange={(e) => setForm({ ...form, prosEnText: e.target.value })}
                        placeholder="Pro 1&#10;Pro 2"
                        className="w-full p-2.5 text-xs bg-[#070E22] text-white border border-[#10B981]/35 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#EF4444] mb-1">
                        Hidden Cons & Manufacturer Omissions (EN — one per line)
                      </label>
                      <textarea
                        rows={2}
                        value={form.consEnText}
                        onChange={(e) => setForm({ ...form, consEnText: e.target.value })}
                        placeholder="e.g. No wall plug included / High filter cost..."
                        className="w-full p-2.5 text-xs bg-[#070E22] text-white border border-[#EF4444]/35 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#10B981] mb-1">
                        المميزات بالعربية (سطر لكل ميزة)
                      </label>
                      <textarea
                        rows={2}
                        value={form.prosArText}
                        onChange={(e) => setForm({ ...form, prosArText: e.target.value })}
                        placeholder="ميزة 1&#10;ميزة 2"
                        className="w-full p-2.5 text-xs bg-[#070E22] text-white border border-[#10B981]/35 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#EF4444] mb-1">
                        العيوب والتنبيهات المخفية (بالعربية — سطر لكل تنبيه)
                      </label>
                      <textarea
                        rows={2}
                        value={form.consArText}
                        onChange={(e) => setForm({ ...form, consArText: e.target.value })}
                        placeholder="مثال: يتطلب محول طاقة منفصل / لا يدعم بطارية داخلية..."
                        className="w-full p-2.5 text-xs bg-[#070E22] text-white border border-[#EF4444]/35 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Quick Setup & Operation Guide (EN / AR) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#FACC15] mb-1">
                        How It Works & Quick Setup Guide (EN)
                      </label>
                      <textarea
                        rows={3}
                        value={form.setupGuideEn}
                        onChange={(e) => setForm({ ...form, setupGuideEn: e.target.value })}
                        placeholder="1. Remove protective film...&#10;2. Plug into 5V/2A adapter..."
                        className="w-full p-2.5 text-xs bg-[#070E22] text-white border border-[#D4AF37]/35 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#FACC15] mb-1">
                        طريقة التشغيل المختصرة والاستخدام الصحيح (بالعربية)
                      </label>
                      <textarea
                        rows={3}
                        value={form.setupGuideAr}
                        onChange={(e) => setForm({ ...form, setupGuideAr: e.target.value })}
                        placeholder="1. انزع الغلاف الواقي قبل التشغيل...&#10;2. استخدم شاحن 5V/2A..."
                        className="w-full p-2.5 text-xs bg-[#070E22] text-white border border-[#D4AF37]/35 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Optional Buyer & Product Highlights Summary */}
                  <div className="bg-[#070E22]/75 border border-[#D4AF37]/30 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#E5C158] inline-flex items-center gap-1.5">
                        <span aria-hidden="true">🏅</span>
                        <span>
                          {lang === 'ar'
                            ? 'ملخص التقييمات ومزايا المنتج (اختياري — يظهر تلقائياً عند تعبئته)'
                            : 'Buyer & Product Highlights Summary (Optional — Auto-displays when filled)'}
                        </span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                          {lang === 'ar'
                            ? 'ملاحظة مرجعية داخلية (لا تُعرض للزوار)'
                            : 'Internal Reference Note (Not shown publicly)'}
                        </label>
                        <input
                          type="text"
                          value={form.expertSource}
                          onChange={(e) => setForm({ ...form, expertSource: e.target.value })}
                          placeholder="NYT Wirecutter / RTINGS Lab"
                          className="w-full h-9 px-3 text-xs bg-[#0F1938] text-[#FACC15] border border-[#D4AF37]/30 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#10B981] mb-1">
                          {lang === 'ar'
                            ? 'رابط المصدر أو التقرير المرجعي (اختياري)'
                            : 'Reference Source Article URL (Optional)'}
                        </label>
                        <input
                          type="url"
                          value={form.expertUrl}
                          onChange={(e) => setForm({ ...form, expertUrl: e.target.value })}
                          placeholder="https://www.nytimes.com/wirecutter/..."
                          className="w-full h-9 px-3 text-xs bg-[#0F1938] text-white border border-[#10B981]/30 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                          {lang === 'ar'
                            ? 'ملخص التقييم العلمي بالإنجليزية'
                            : 'Lab Verdict Summary (English)'}
                        </label>
                        <textarea
                          rows={2}
                          value={form.expertSummaryEn}
                          onChange={(e) => setForm({ ...form, expertSummaryEn: e.target.value })}
                          placeholder="Strengths & lab-discovered drawbacks..."
                          className="w-full p-2.5 text-xs bg-[#0F1938] text-white border border-[#D4AF37]/30 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                          {lang === 'ar'
                            ? 'ملخص التقييم العلمي بالعربية'
                            : 'Lab Verdict Summary (Arabic)'}
                        </label>
                        <textarea
                          rows={2}
                          value={form.expertSummaryAr}
                          onChange={(e) => setForm({ ...form, expertSummaryAr: e.target.value })}
                          placeholder="نقاط القوة والعيوب المكتشفة في اختبارات المختبر..."
                          className="w-full p-2.5 text-xs bg-[#0F1938] text-white border border-[#D4AF37]/30 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quick Flags */}
                  <div className="flex flex-wrap items-center gap-5 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isProductOfTheDay}
                        onChange={(e) =>
                          setForm({ ...form, isProductOfTheDay: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#EF4444]"
                      />
                      <Flame className="w-3.5 h-3.5 text-[#EF4444]" />
                      <span>{t.productOfDayTitle}</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isWeeklyTrend}
                        onChange={(e) => setForm({ ...form, isWeeklyTrend: e.target.checked })}
                        className="w-4 h-4 accent-[#EF4444]"
                      />
                      <Zap className="w-3.5 h-3.5 text-[#EF4444]" />
                      <span>{t.showInTrendingLabel}</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#FACC15]">
                      <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
                      <span>
                        {lang === 'ar' ? 'ترتيب مختارات اليوم:' : "Today's Picks Position:"}
                      </span>
                      <select
                        value={form.todaysPickOrder}
                        onChange={(e) => {
                          const val = e.target.value as '' | '1' | '2' | '3';
                          setForm({
                            ...form,
                            todaysPickOrder: val,
                            isTodaysPick: val !== '',
                          });
                        }}
                        className="h-8 px-2 text-xs font-bold bg-[#070E22] text-[#FACC15] border border-[#D4AF37]/40 rounded-lg cursor-pointer"
                      >
                        <option value="">{lang === 'ar' ? 'غير مثبت' : 'Not Pinned'}</option>
                        <option value="1">{lang === 'ar' ? 'المركز #1' : 'Position #1'}</option>
                        <option value="2">{lang === 'ar' ? 'المركز #2' : 'Position #2'}</option>
                        <option value="3">{lang === 'ar' ? 'المركز #3' : 'Position #3'}</option>
                      </select>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isEditorsChoice}
                        onChange={(e) => setForm({ ...form, isEditorsChoice: e.target.checked })}
                        className="w-4 h-4 accent-[#10B981]"
                      />
                      <Star className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>{t.editorsChoice}</span>
                    </label>
                  </div>

                  {formFeedback && (
                    <p
                      className={`text-xs font-medium rounded-lg px-3 py-2 border ${
                        formFeedback.type === 'ok'
                          ? 'bg-emerald-950/60 text-[#10B981] border-[#10B981]/40'
                          : 'bg-red-950/60 text-red-300 border-red-500/40'
                      }`}
                    >
                      {formFeedback.msg}
                    </p>
                  )}

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="h-10 px-6 bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white text-sm font-bold rounded-lg transition-colors cursor-pointer"
                    >
                      {savingProduct
                        ? '...'
                        : form.id
                          ? lang === 'ar'
                            ? 'حفظ التعديلات'
                            : 'Save Changes'
                          : lang === 'ar'
                            ? 'نشر المنتج'
                            : 'Publish Product'}
                    </button>
                    {form.id && (
                      <button
                        type="button"
                        onClick={() => setForm(createEmptyForm())}
                        className="h-10 px-4 bg-[#070E22] hover:bg-slate-900 border border-[#D4AF37]/30 text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        {lang === 'ar' ? 'إلغاء التعديل' : 'Cancel Edit'}
                      </button>
                    )}
                  </div>
                </form>
              )}

              {/* TAB 2: Manage Catalog */}
              {tab === 'manage' && (
                <div className="space-y-4">
                  <div className="space-y-3 pb-3 border-b border-[#D4AF37]/20">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-300">
                        {lang === 'ar'
                          ? 'أدر المنتجات الحالية، صدّر/استورد نسخة احتياطية JSON، أو امسح المنتجات التجريبية دفعة واحدة.'
                          : 'Manage existing items, export/import JSON backups, or clear all demo products in one click.'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleExportBackup}
                          className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#050A18] text-xs font-bold cursor-pointer transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export Backup (JSON)</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleExportPublishedSeedCatalog}
                          className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#050A18] text-xs font-extrabold shadow-lg shadow-amber-500/20 cursor-pointer transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export seedCatalog.ts</span>
                        </button>

                        <label className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{importingBackup ? '...' : 'Import Backup'}</span>
                          <input
                            type="file"
                            accept="application/json,.json"
                            onChange={handleImportBackup}
                            disabled={importingBackup}
                            className="hidden"
                          />
                        </label>

                        {products.length > 0 &&
                          (confirmClearAll ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={clearingAll}
                                onClick={handleClearAllProducts}
                                className="h-8 px-3 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                              >
                                {clearingAll
                                  ? '...'
                                  : lang === 'ar'
                                    ? 'تأكيد مسح الكل'
                                    : 'Confirm Clear All'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmClearAll(false)}
                                className="h-8 px-3 rounded-lg bg-[#070E22] border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                              >
                                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmClearAll(true)}
                              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-red-950/50 hover:bg-red-950/80 text-red-300 text-xs font-bold cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>
                                {lang === 'ar' ? 'مسح الكل (Clear All)' : 'Clear All Demo Products'}
                              </span>
                            </button>
                          ))}
                      </div>
                    </div>

                    {backupFeedback && (
                      <p
                        className={`text-xs font-medium rounded-lg px-3 py-2 border ${
                          backupFeedback.type === 'ok'
                            ? 'bg-emerald-950/60 text-[#10B981] border-[#10B981]/40'
                            : 'bg-red-950/60 text-red-300 border-red-500/40'
                        }`}
                      >
                        {backupFeedback.msg}
                      </p>
                    )}
                  </div>

                  {products.length > 0 && (
                    <div className="p-4 rounded-xl border border-[#FACC15]/35 bg-[#070E22]/85 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#FACC15] inline-flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'ar'
                              ? 'ترتيب عرض «مختارات اليوم» يدوياً (#1، #2، #3)'
                              : "Manual Today's Picks Order (Positions #1, #2, #3)"}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={handleExportPublishedSeedCatalog}
                          className="h-7 px-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15]/15 hover:bg-[#FACC15]/25 border border-[#FACC15]/45 text-[#FACC15] text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          <Download className="w-3 h-3" />
                          <span>Export seedCatalog.ts</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {([1, 2, 3] as const).map((slot) => {
                          const assigned = products.find((p) => p.todaysPickOrder === slot);
                          return (
                            <div
                              key={slot}
                              className="p-2.5 rounded-lg bg-[#0F1938] border border-[#D4AF37]/25 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                                <span className="text-[#FACC15]">#{slot}</span>
                                {assigned && (
                                  <button
                                    type="button"
                                    onClick={() => void handleSetTodaysPickOrder(assigned.id, null)}
                                    className="text-slate-400 hover:text-[#EF4444] cursor-pointer"
                                  >
                                    {lang === 'ar' ? 'إزالة' : 'Clear'}
                                  </button>
                                )}
                              </div>
                              <select
                                aria-label={`Today's Pick Position #${slot}`}
                                value={assigned?.id || ''}
                                onChange={(e) => {
                                  const selectedId = e.target.value;
                                  if (selectedId) {
                                    void handleSetTodaysPickOrder(selectedId, slot);
                                  } else if (assigned) {
                                    void handleSetTodaysPickOrder(assigned.id, null);
                                  }
                                }}
                                className="w-full h-9 px-2 text-xs bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg cursor-pointer"
                              >
                                <option value="">
                                  {lang === 'ar' ? '— تلقائي / غير محدد —' : '— Auto / Unassigned —'}
                                </option>
                                {products.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.code ? `[${p.code}] ` : ''}
                                    {lang === 'ar' ? p.nameAr : p.nameEn}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {products.length === 0 ? (
                    <div className="py-10 text-center border border-dashed border-[#D4AF37]/30 rounded-xl bg-[#070E22]/50">
                      <p className="text-sm font-semibold text-[#E5C158]">
                        {lang === 'ar'
                          ? 'الكتالوج فارغ الآن وجاهز لمنتجاتك الحقيقية'
                          : 'Catalog is empty and ready for your real products'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setForm(createEmptyForm());
                          setTab('form');
                        }}
                        className="mt-4 h-9 px-4 inline-flex items-center gap-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t.addProductTab}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {products.map((product) => (
                        <div
                          key={product.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-[#D4AF37]/20 bg-[#070E22]/70"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                              <span className="font-semibold text-[#10B981]">
                                {product.storeName}
                              </span>
                              <span>·</span>
                              <span className="tabular-nums text-[#FACC15] font-bold">
                                {shouldShowLivePrice(product)
                                  ? `${t.livePriceDealsLabel} ${product.storeName}`
                                  : `$${product.priceUsd}`}
                              </span>
                              <span>·</span>
                              <span>
                                {(product.storeOffers?.length || 1)}{' '}
                                {lang === 'ar' ? 'متاجر' : 'stores'}
                              </span>
                              {product.code && (
                                <>
                                  <span>·</span>
                                  <span className="text-[11px] font-mono font-bold text-[#FACC15]">
                                    {product.code}
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-sm font-semibold text-white truncate">
                              {lang === 'ar' ? product.nameAr : product.nameEn}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <div className="inline-flex items-center rounded-lg border border-slate-700 overflow-hidden bg-[#0F1938]">
                              {([1, 2, 3] as const).map((slot) => {
                                const isActiveSlot = product.todaysPickOrder === slot;
                                return (
                                  <button
                                    key={slot}
                                    type="button"
                                    onClick={() =>
                                      void handleSetTodaysPickOrder(
                                        product.id,
                                        isActiveSlot ? null : slot
                                      )
                                    }
                                    title={
                                      lang === 'ar'
                                        ? `تعيين في مختارات اليوم #${slot}`
                                        : `Assign to Today's Picks #${slot}`
                                    }
                                    className={`px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                                      isActiveSlot
                                        ? 'bg-[#FACC15] text-[#070E22]'
                                        : 'text-slate-300 hover:text-[#FACC15]'
                                    }`}
                                  >
                                    #{slot}
                                  </button>
                                );
                              })}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleQuickToggle(product, 'isProductOfTheDay')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                product.isProductOfTheDay
                                  ? 'bg-[#EF4444] text-white'
                                  : 'bg-[#0F1938] border border-slate-700 text-slate-300 hover:border-[#D4AF37]/40'
                              }`}
                            >
                              {lang === 'ar' ? 'منتج اليوم' : 'Day Pick'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickToggle(product, 'isWeeklyTrend')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                product.isWeeklyTrend
                                  ? 'bg-[#FACC15] text-[#070E22]'
                                  : 'bg-[#0F1938] border border-slate-700 text-slate-300 hover:border-[#D4AF37]/40'
                              }`}
                            >
                              {lang === 'ar' ? 'تريند' : 'Trend'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickToggle(product, 'isEditorsChoice')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                product.isEditorsChoice
                                  ? 'bg-[#10B981] text-[#070E22]'
                                  : 'bg-[#0F1938] border border-slate-700 text-slate-300 hover:border-[#D4AF37]/40'
                              }`}
                            >
                              {lang === 'ar' ? 'اختيارنا' : 'Editor'}
                            </button>

                            <button
                              type="button"
                              onClick={() => startEditing(product)}
                              className="p-2 rounded-lg bg-[#0F1938] border border-slate-700 text-[#E5C158] hover:border-[#D4AF37]/60 cursor-pointer"
                              aria-label="Edit"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            {confirmDeleteId === product.id ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#EF4444] text-white text-[11px] font-bold cursor-pointer"
                              >
                                {lang === 'ar' ? 'تأكيد الحذف' : 'Confirm'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(product.id)}
                                className="p-2 rounded-lg bg-[#0F1938] border border-slate-700 text-[#EF4444] hover:border-[#EF4444]/60 cursor-pointer"
                                aria-label="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Customer Requests (Deal Concierge) */}
              {tab === 'requests' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D4AF37]/20">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#FACC15]">
                        {t.requestsTab}
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {lang === 'ar'
                          ? 'طلبات الزوار المسجلين مجاناً مع بريدهم الإلكتروني. اضغط "✅ تم جلب العرض" لنشره في قسم عروض الزوار بالصفحة الرئيسية.'
                          : 'Registered visitor product requests with emails. Mark "✅ Offer Found" with the winning deal to showcase it on the homepage.'}
                      </p>
                    </div>
                  </div>

                  {loadingRequests ? (
                    <p className="text-xs text-slate-300 py-6 text-center">...</p>
                  ) : customerRequests.length === 0 ? (
                    <div className="py-10 text-center border border-dashed border-[#D4AF37]/30 rounded-xl bg-[#070E22]/50">
                      <p className="text-sm font-semibold text-[#E5C158]">
                        {lang === 'ar'
                          ? 'لا توجد طلبات من الزوار حتى الآن'
                          : 'No visitor product requests yet'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {customerRequests.map((reqItem) => {
                        const isExpanding = activeFulfillId === reqItem.id;
                        return (
                          <div
                            key={reqItem.id}
                            className="p-4 rounded-xl border border-[#D4AF37]/25 bg-[#070E22]/75 space-y-3"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span
                                    className={`font-bold ${
                                      reqItem.status === 'fulfilled'
                                        ? 'text-[#10B981]'
                                        : 'text-[#FACC15]'
                                    }`}
                                  >
                                    {reqItem.status === 'fulfilled'
                                      ? t.fulfilledStatus
                                      : t.pendingStatus}
                                  </span>
                                  <span className="text-slate-500">·</span>
                                  <span className="text-white font-semibold">{reqItem.name}</span>
                                  <span className="text-slate-500">·</span>
                                  <span className="text-[#E5C158] font-mono">{reqItem.email}</span>
                                  <span className="text-slate-500">·</span>
                                  <span className="text-[#10B981] font-bold tabular-nums">
                                    {t.targetBudget}: ${reqItem.budgetUsd}
                                  </span>
                                </div>
                                <p className="text-sm font-bold text-white">{reqItem.productQuery}</p>
                                {reqItem.status === 'fulfilled' && reqItem.foundPriceUsd && (
                                  <p className="text-xs text-[#10B981] font-semibold">
                                    {t.foundBestPrice}: ${reqItem.foundPriceUsd} ·{' '}
                                    {reqItem.foundStoreName}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isExpanding) {
                                      setActiveFulfillId(null);
                                      setFulfillError('');
                                    } else {
                                      setActiveFulfillId(reqItem.id);
                                      setFulfillPrice(
                                        reqItem.foundPriceUsd
                                          ? String(reqItem.foundPriceUsd)
                                          : String(reqItem.budgetUsd)
                                      );
                                      setFulfillStore(reqItem.foundStoreName || 'Amazon');
                                      setFulfillUrl(reqItem.foundAffiliateUrl || '');
                                      setFulfillError('');
                                    }
                                  }}
                                  className="h-8 px-3 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-[#070E22] text-xs font-bold cursor-pointer transition-colors"
                                >
                                  {t.markFulfilledBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRequest(reqItem.id)}
                                  className="p-2 rounded-lg bg-[#0F1938] border border-slate-700 text-[#EF4444] hover:border-[#EF4444]/60 cursor-pointer"
                                  aria-label="Delete request"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {isExpanding && (
                              <form
                                onSubmit={(e) => handleFulfillRequest(e, reqItem.id)}
                                className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                              >
                                <div className="sm:col-span-3">
                                  <label className="block text-[11px] font-semibold text-[#E5C158] mb-1">
                                    {lang === 'ar' ? 'السعر الذي وجدته ($)' : 'Found Price ($ USD)'}
                                  </label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0.5"
                                    required
                                    value={fulfillPrice}
                                    onChange={(e) => setFulfillPrice(e.target.value)}
                                    className="w-full h-9 px-2.5 text-xs bg-[#0F1938] text-[#FACC15] border border-[#D4AF37]/30 rounded-lg tabular-nums"
                                  />
                                </div>
                                <div className="sm:col-span-3">
                                  <label className="block text-[11px] font-semibold text-[#E5C158] mb-1">
                                    {lang === 'ar' ? 'المتجر' : 'Store'}
                                  </label>
                                  <select
                                    value={fulfillStore}
                                    onChange={(e) => setFulfillStore(e.target.value as StoreName)}
                                    className="w-full h-9 px-2 text-xs bg-[#0F1938] text-white border border-[#D4AF37]/30 rounded-lg"
                                  >
                                    {GLOBAL_STORES.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="sm:col-span-4">
                                  <label className="block text-[11px] font-semibold text-[#E5C158] mb-1">
                                    {lang === 'ar' ? 'رابط العمولة (Affiliate URL)' : 'Affiliate URL'}
                                  </label>
                                  <input
                                    type="url"
                                    required
                                    value={fulfillUrl}
                                    onChange={(e) => setFulfillUrl(e.target.value)}
                                    placeholder="https://..."
                                    className="w-full h-9 px-2.5 text-xs bg-[#0F1938] text-white border border-[#D4AF37]/30 rounded-lg"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <button
                                    type="submit"
                                    disabled={fulfillingSaving}
                                    className="w-full h-9 bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white text-xs font-bold rounded-lg cursor-pointer"
                                  >
                                    {fulfillingSaving
                                      ? '...'
                                      : lang === 'ar'
                                        ? 'نشر العرض'
                                        : 'Publish Deal'}
                                  </button>
                                </div>
                                {fulfillError && (
                                  <p className="sm:col-span-12 text-xs text-red-300">{fulfillError}</p>
                                )}
                              </form>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: Newsletter Subscribers & Email Broadcaster */}
              {tab === 'newsletter' && (
                <div className="space-y-6">
                  {/* Registered Emails List */}
                  <div className="bg-[#070E22]/75 border border-[#D4AF37]/25 rounded-xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/20 pb-3">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#FACC15]">
                          {t.newsletterTab} ({subscribers.length})
                        </h3>
                        <p className="text-xs text-slate-300 mt-0.5">
                          {lang === 'ar'
                            ? 'قائمة جميع الإيميلات المسجلة مجاناً في النشرة البريدية للمتجر.'
                            : 'All free-tier subscriber email addresses registered on NovaPicks.'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={subscribers.length === 0}
                          onClick={handleCopyAllEmails}
                          className="h-9 px-3.5 inline-flex items-center gap-1.5 bg-[#E5C158] hover:bg-[#FACC15] disabled:opacity-50 text-[#070E22] text-xs font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          {copiedEmails ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{t.newsletterCopiedAll}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{t.newsletterCopyAll}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={subscribers.length === 0}
                          onClick={handleExportSubscribersCsv}
                          className="h-9 px-3.5 inline-flex items-center gap-1.5 bg-[#0F1938] hover:bg-[#132149] disabled:opacity-50 border border-[#D4AF37]/35 text-[#E5C158] text-xs font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{t.newsletterExportCsv}</span>
                        </button>
                      </div>
                    </div>

                    {loadingSubscribers ? (
                      <p className="text-xs text-slate-300 py-4 text-center">...</p>
                    ) : subscribers.length === 0 ? (
                      <p className="text-xs text-slate-300 py-6 text-center">{t.newsletterEmpty}</p>
                    ) : (
                      <div className="max-h-56 overflow-y-auto divide-y divide-slate-800/80">
                        {subscribers.map((sub) => (
                          <div
                            key={sub.id}
                            className="py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className="font-mono text-white font-semibold truncate">
                                {sub.email}
                              </span>
                              <span className="text-slate-500">·</span>
                              <span className="text-[#10B981] uppercase font-bold">{sub.lang}</span>
                              <span className="text-slate-500">·</span>
                              <span className="text-slate-400 tabular-nums">
                                {sub.createdAt.split('T')[0]}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubscriber(sub.id)}
                              className="p-1.5 rounded-lg bg-[#0F1938] border border-slate-700 text-[#EF4444] hover:border-[#EF4444]/60 cursor-pointer shrink-0"
                              aria-label="Delete subscriber"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Product Broadcast Email Generator */}
                  <div className="bg-[#070E22]/75 border border-[#D4AF37]/25 rounded-xl p-4 sm:p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-9">
                        <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                          {t.newsletterSelectProduct}
                        </label>
                        <select
                          value={broadcastProductId}
                          onChange={(e) => setBroadcastProductId(e.target.value)}
                          className="w-full h-10 px-3 text-xs sm:text-sm bg-[#0F1938] text-white border border-[#D4AF37]/30 rounded-lg"
                        >
                          {products.length === 0 ? (
                            <option value="">
                              {lang === 'ar' ? 'لا توجد منتجات بعد' : 'No products in catalog'}
                            </option>
                          ) : (
                            products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {broadcastLang === 'ar' ? p.nameAr : p.nameEn}{' '}
                                {shouldShowLivePrice(p) ? `(${p.storeName})` : `($${p.priceUsd})`}
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                          {lang === 'ar' ? 'لغة الرسالة' : 'Message Language'}
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setBroadcastLang('en')}
                            className={`h-10 text-xs font-bold rounded-lg cursor-pointer ${
                              broadcastLang === 'en'
                                ? 'bg-[#FACC15] text-[#070E22]'
                                : 'bg-[#0F1938] border border-[#D4AF37]/30 text-slate-200'
                            }`}
                          >
                            EN
                          </button>
                          <button
                            type="button"
                            onClick={() => setBroadcastLang('ar')}
                            className={`h-10 text-xs font-bold rounded-lg cursor-pointer ${
                              broadcastLang === 'ar'
                                ? 'bg-[#FACC15] text-[#070E22]'
                                : 'bg-[#0F1938] border border-[#D4AF37]/30 text-slate-200'
                            }`}
                          >
                            عربي
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        {t.newsletterSubjectLabel}
                      </label>
                      <input
                        type="text"
                        value={broadcastSubject}
                        onChange={(e) => setBroadcastSubject(e.target.value)}
                        dir={broadcastLang === 'ar' ? 'rtl' : 'ltr'}
                        className="w-full h-10 px-3 text-xs sm:text-sm bg-[#0F1938] text-[#FACC15] font-semibold border border-[#D4AF37]/30 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        {t.newsletterMessageLabel}
                      </label>
                      <textarea
                        rows={8}
                        value={broadcastBody}
                        onChange={(e) => setBroadcastBody(e.target.value)}
                        dir={broadcastLang === 'ar' ? 'rtl' : 'ltr'}
                        className="w-full p-3 text-xs sm:text-sm bg-[#0F1938] text-white border border-[#D4AF37]/30 rounded-lg leading-relaxed"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={!broadcastBody}
                        onClick={handleCopyBroadcastMessage}
                        className="h-10 px-4 inline-flex items-center gap-1.5 bg-[#E5C158] hover:bg-[#FACC15] disabled:opacity-50 text-[#070E22] text-xs font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        {copiedBroadcast ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.newsletterCopiedMessage}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{t.newsletterCopyMessage}</span>
                          </>
                        )}
                      </button>

                      <a
                        href={`mailto:?bcc=${encodeURIComponent(
                          subscribers.map((s) => s.email).join(',')
                        )}&subject=${encodeURIComponent(broadcastSubject)}&body=${encodeURIComponent(
                          broadcastBody
                        )}`}
                        className="h-10 px-4 inline-flex items-center gap-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{t.newsletterOpenMailto}</span>
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: Google Search Console & Sitemap Generator */}
              {tab === 'seo' && (
                <div className="space-y-6">
                  <form onSubmit={handleSaveSeoSettings} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        Google Search Console Verification Code (content attribute)
                      </label>
                      <input
                        type="text"
                        value={gscCode}
                        onChange={(e) => setGscCode(e.target.value)}
                        placeholder="e.g. abc123XYZ_google_verification_token"
                        className="w-full h-10 px-3 text-sm font-mono bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        Canonical Domain URL
                      </label>
                      <input
                        type="url"
                        value={siteUrl}
                        onChange={(e) => setSiteUrl(e.target.value)}
                        placeholder={
                          typeof window !== 'undefined'
                            ? window.location.origin
                            : 'https://novapicks.store'
                        }
                        className="w-full h-10 px-3 text-sm font-mono bg-[#070E22] text-white border border-[#D4AF37]/30 rounded-lg"
                      />
                    </div>

                    {seoSavedMsg && (
                      <p className="text-xs font-medium text-[#10B981] bg-emerald-950/60 border border-[#10B981]/40 rounded-lg px-3 py-2">
                        {seoSavedMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="h-10 px-5 bg-[#E5C158] hover:bg-[#FACC15] text-[#070E22] text-xs font-bold rounded-lg transition-colors cursor-pointer"
                    >
                      {lang === 'ar'
                        ? 'حفظ إعدادات Google Search Console'
                        : 'Save Search Console Settings'}
                    </button>
                  </form>

                  <div className="pt-5 border-t border-[#D4AF37]/20 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-semibold text-[#E5C158]">
                          {lang === 'ar'
                            ? 'توليد ونسخ ملف خريطة الموقع (sitemap.xml)'
                            : 'Generate & Copy sitemap.xml'}
                        </h4>
                        <p className="text-xs text-slate-300">
                          {lang === 'ar'
                            ? 'خريطة الموقع متاحة مباشرة أيضاً على الرابط /sitemap.xml لربطها بـ Google Search Console.'
                            : 'Live XML sitemap is also served dynamically at /sitemap.xml.'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleGenerateAndCopySitemap}
                          className="h-9 px-4 inline-flex items-center gap-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          {sitemapCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'تم النسخ!' : 'Copied XML!'}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>
                                {lang === 'ar'
                                  ? 'توليد ونسخ sitemap.xml'
                                  : 'Generate & Copy sitemap.xml'}
                              </span>
                            </>
                          )}
                        </button>
                        <a
                          href="/sitemap.xml"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 px-3 inline-flex items-center gap-1 border border-[#D4AF37]/30 text-[#E5C158] hover:bg-[#070E22] text-xs font-semibold rounded-lg"
                        >
                          <span>/sitemap.xml</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    {sitemapText && (
                      <pre className="p-3.5 bg-[#070E22] border border-[#D4AF37]/25 text-slate-100 rounded-xl text-[11px] font-mono overflow-x-auto max-h-56">
                        {sitemapText}
                      </pre>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: Privacy-Friendly Click & UTM Analytics (Local Browser Storage Only) */}
              {tab === 'analytics' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#070E22]/85 border border-[#D4AF37]/30 rounded-xl p-4">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#FACC15] flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-[#10B981]" />
                        <span>{t.analyticsTab}</span>
                      </h3>
                      <p className="text-xs text-slate-300 mt-1">
                        {lang === 'ar'
                          ? 'يتم تتبع نقرات المتاجر وفتح تفاصيل المنتجات ومصادر الزيارات (UTM) محلياً في المتصفح فقط لحماية خصوصية الزوار.'
                          : 'Outbound store clicks, product detail opens, and incoming UTM sources (?utm_source=...) are stored locally in this browser only — zero third-party trackers.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAnalyticsData(loadLocalAnalytics());
                          setConfirmResetAnalytics(false);
                        }}
                        className="h-9 px-3 inline-flex items-center gap-1.5 bg-[#0F1938] hover:bg-slate-800 border border-[#D4AF37]/30 text-[#E5C158] text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'تحديث' : 'Refresh'}</span>
                      </button>

                      {confirmResetAnalytics ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAnalyticsData(resetLocalAnalytics());
                              setConfirmResetAnalytics(false);
                            }}
                            className="h-9 px-3 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg cursor-pointer"
                          >
                            {lang === 'ar' ? 'تأكيد المسح' : 'Confirm Reset'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmResetAnalytics(false)}
                            className="h-9 px-3 bg-[#0F1938] border border-slate-600 text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
                          >
                            {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmResetAnalytics(true)}
                          className="h-9 px-3 inline-flex items-center gap-1.5 bg-[#070E22] hover:bg-red-950/60 border border-red-500/35 text-red-300 text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'تصفير الإحصائيات' : 'Reset Stats'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Summary KPI Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-[#070E22]/85 border border-[#D4AF37]/30 rounded-xl p-4">
                      <p className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <MousePointerClick className="w-4 h-4 text-[#EF4444]" />
                        <span>
                          {lang === 'ar' ? 'إجمالي نقرات المتاجر' : 'Total Outbound Store Clicks'}
                        </span>
                      </p>
                      <p className="mt-2 font-display text-3xl font-bold text-[#FACC15] tabular-nums">
                        {analyticsData.totalOutboundClicks.toLocaleString()}
                      </p>
                    </div>

                    <div className="bg-[#070E22]/85 border border-[#D4AF37]/30 rounded-xl p-4">
                      <p className="text-xs font-medium text-slate-300">
                        {lang === 'ar' ? 'مرات فتح تفاصيل المنتجات' : 'Product Detail Opens'}
                      </p>
                      <p className="mt-2 font-display text-3xl font-bold text-[#10B981] tabular-nums">
                        {analyticsData.totalProductOpens.toLocaleString()}
                      </p>
                    </div>

                    <div className="bg-[#070E22]/85 border border-[#D4AF37]/30 rounded-xl p-4">
                      <p className="text-xs font-medium text-slate-300">
                        {lang === 'ar' ? 'إجمالي زيارات UTM المسجلة' : 'Tracked UTM Visits'}
                      </p>
                      <p className="mt-2 font-display text-3xl font-bold text-[#E5C158] tabular-nums">
                        {Object.values(analyticsData.utmSources)
                          .reduce((acc, val) => acc + val, 0)
                          .toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Incoming UTM Sources & Store Breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-[#070E22]/85 border border-[#D4AF37]/25 rounded-xl p-4 space-y-3">
                      <h4 className="text-sm font-bold text-[#E5C158]">
                        {lang === 'ar' ? 'مصادر الزيارات (UTM Sources)' : 'Incoming UTM Sources'}
                      </h4>
                      {Object.keys(analyticsData.utmSources).length === 0 ? (
                        <p className="text-xs text-slate-400">
                          {lang === 'ar'
                            ? 'لم يتم رصد روابط UTM بعد (مثال: ?utm_source=instagram أو tiktok).'
                            : 'No UTM source visits recorded yet (e.g. ?utm_source=instagram, tiktok, youtube, facebook).'}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {Object.entries(analyticsData.utmSources)
                            .sort((a, b) => b[1] - a[1])
                            .map(([source, count]) => (
                              <div
                                key={source}
                                className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#0F1938]/80 border border-[#D4AF37]/15 text-xs"
                              >
                                <span className="font-mono font-semibold text-white">{source}</span>
                                <span className="font-bold text-[#FACC15] tabular-nums">
                                  {count.toLocaleString()}
                                </span>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-[#070E22]/85 border border-[#D4AF37]/25 rounded-xl p-4 space-y-3">
                      <h4 className="text-sm font-bold text-[#E5C158]">
                        {lang === 'ar' ? 'نقرات المتاجر حسب المنصة' : 'Outbound Clicks by Store'}
                      </h4>
                      {Object.keys(analyticsData.storeClicks).length === 0 ? (
                        <p className="text-xs text-slate-400">
                          {lang === 'ar'
                            ? 'لم يتم تسجيل نقرات على أزرار المتاجر حتى الآن.'
                            : 'No outbound store clicks recorded yet.'}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {Object.entries(analyticsData.storeClicks)
                            .sort((a, b) => b[1] - a[1])
                            .map(([storeName, count]) => (
                              <div
                                key={storeName}
                                className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#0F1938]/80 border border-[#D4AF37]/15 text-xs"
                              >
                                <span className="font-semibold text-[#10B981]">{storeName}</span>
                                <span className="font-bold text-[#FACC15] tabular-nums">
                                  {count.toLocaleString()}
                                </span>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Top-Clicked Products Table */}
                  <div className="bg-[#070E22]/85 border border-[#D4AF37]/25 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#E5C158]">
                        {lang === 'ar' ? 'المنتجات الأكثر تفاعلاً ونقراً' : 'Top-Clicked Products'}
                      </h4>
                      <span className="text-[11px] text-slate-400">
                        {lang === 'ar' ? 'آخر تحديث:' : 'Last updated:'}{' '}
                        {new Date(analyticsData.updatedAt).toLocaleString()}
                      </span>
                    </div>

                    {Object.keys(analyticsData.products).length === 0 ? (
                      <p className="text-xs text-slate-400">
                        {lang === 'ar'
                          ? 'ستظهر هنا المنتجات الأكثر نقراً فور تفاعل الزوار مع بطاقات المنتجات.'
                          : 'Top-clicked products will appear here as visitors open details or click store buttons.'}
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start border-collapse">
                          <thead>
                            <tr className="border-b border-[#D4AF37]/20 text-slate-300">
                              <th className="py-2 px-2 text-start font-semibold">
                                {lang === 'ar' ? 'المنتج' : 'Product'}
                              </th>
                              <th className="py-2 px-2 text-end font-semibold">
                                {lang === 'ar' ? 'نقرات الشراء' : 'Store Clicks'}
                              </th>
                              <th className="py-2 px-2 text-end font-semibold">
                                {lang === 'ar' ? 'فتح التفاصيل' : 'Detail Opens'}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {Object.values(analyticsData.products)
                              .sort(
                                (a, b) =>
                                  b.outboundClicks - a.outboundClicks ||
                                  b.detailOpens - a.detailOpens
                              )
                              .slice(0, 15)
                              .map((entry) => (
                                <tr key={entry.productId} className="hover:bg-[#0F1938]/60">
                                  <td className="py-2.5 px-2 font-medium text-white">
                                    {lang === 'ar' ? entry.nameAr || entry.nameEn : entry.nameEn}
                                  </td>
                                  <td className="py-2.5 px-2 text-end font-bold text-[#FACC15] tabular-nums">
                                    {entry.outboundClicks.toLocaleString()}
                                  </td>
                                  <td className="py-2.5 px-2 text-end font-semibold text-[#10B981] tabular-nums">
                                    {entry.detailOpens.toLocaleString()}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 10. MAIN STOREFRONT APPLICATION (App)
 * ============================================================================ */

type SortMode = 'featured' | 'rating' | 'price-asc' | 'price-desc';
type LegalTopic = 'about' | 'contact' | 'disclosure' | 'privacy' | 'shipping' | null;

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [products, setProducts] = useState<Product[]>(() => {
    const published = getPublishedSeedCatalog();
    return published.length > 0 ? published : SEED_PRODUCTS;
  });
  const [fulfilledRequests, setFulfilledRequests] = useState<PublicFulfilledRequest[]>(() =>
    toPublicFulfilledRequests(loadLocalRequests())
  );
  const [settings, setSettings] = useState<SiteSettings>(() => loadLocalSettings());
  const [loading] = useState(false);

  const [activeCategory, setActiveCategory] = useState<CategoryId | 'all'>('all');
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('featured');
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LS_WISHLIST_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);
  const [copiedDirectCardKey, setCopiedDirectCardKey] = useState<string | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [legalModal, setLegalModal] = useState<LegalTopic>(null);
  const [showAdminTools, setShowAdminTools] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('admin') === 'true'
  );
  const [adminOpen, setAdminOpen] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('admin') === 'true'
  );

  const openAdminConsole = () => {
    setShowAdminTools(true);
    setAdminOpen(true);
  };

  const handleCopyCardDirectLink = async (product: Product, key: string) => {
    const ok = await copyTextToClipboard(getDirectProductUrl(product, settings.siteUrl));
    if (ok) {
      setCopiedDirectCardKey(key);
      setTimeout(() => {
        setCopiedDirectCardKey((prev) => (prev === key ? null : prev));
      }, 2000);
    }
  };

  const t = COPY[lang];

  useEffect(() => {
    let active = true;

    const initializeCatalog = async () => {
      // 1. Check IndexedDB FIRST (and migrate any legacy localStorage items)
      let storedProducts: Product[] | null = null;
      let idbAvailable = true;
      let clearedByOwner = false;

      try {
        const storedState = await readCurrentStoredCatalog();
        storedProducts = storedState.products;
        idbAvailable = storedState.idbAvailable;
        clearedByOwner = storedState.clearedByOwner;
      } catch (e) {
        idbAvailable = false;
        console.warn(e);
      }

      if (!active) return;

      const publishedSeed = getPublishedSeedCatalog();
      const activeVersion = getActivePublishedCatalogVersion();
      if (publishedSeed.length > 0) {
        const storedVersion = readStoredPublishedVersion();
        const isNewPublishedVersion = Boolean(activeVersion) && storedVersion !== activeVersion;

        // Fresh device or empty IndexedDB: load directly from published seedCatalog.ts / store.ts catalog
        if (storedProducts === null || storedProducts.length === 0) {
          if (clearedByOwner && storedProducts !== null && !isNewPublishedVersion) {
            setProducts([]);
            return;
          }
          setProducts(publishedSeed);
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
          return;
        }

        // Returning device after a newer seedCatalog.ts was published: sync published catalog while preserving local-only items
        if (isNewPublishedVersion) {
          const { merged } = syncCatalogWithPublishedSeed(storedProducts, publishedSeed);
          setProducts(merged);
          if (idbAvailable) {
            try {
              await saveLocalCatalog(merged);
            } catch (e) {
              console.warn(e);
            }
          }
          writeStoredPublishedVersion(activeVersion);
          return;
        }

        setProducts(storedProducts);
        return;
      }

      if (clearedByOwner && storedProducts !== null && storedProducts.length === 0) {
        setProducts([]);
        return;
      }

      // Immediately render ALL products already saved in IndexedDB (never lose user additions on refresh)
      if (storedProducts !== null && storedProducts.length > 0) {
        setProducts(storedProducts);
      }

      // 2. Load remote seed catalog (/novapicks-backup-2026-12-10.json) to either seed empty IndexedDB
      //    or merge ONLY missing seed products by ID without overwriting/deleting user-added items.
      const remote = await fetchPublicBackupPayload(AUTO_BACKUP_URL);
      if (!active) return;

      const seedPool: Product[] =
        remote && remote.products.length > 0 ? remote.products : SEED_PRODUCTS;

      if (storedProducts !== null && storedProducts.length > 0) {
        const { merged, addedCount } = mergeCatalogWithMissingSeeds(storedProducts, seedPool);
        if (addedCount > 0) {
          setProducts(merged);
          if (idbAvailable) {
            try {
              await saveLocalCatalog(merged);
            } catch (e) {
              console.warn(e);
            }
          }
        }
        return;
      }

      // Empty IndexedDB (first visit): display initial catalog immediately and persist to IndexedDB
      const initialCatalog =
        remote && remote.products.length > 0 ? remote.products : SEED_PRODUCTS;
      setProducts(initialCatalog);

      if (idbAvailable) {
        try {
          await saveLocalCatalog(initialCatalog);
        } catch (e) {
          console.warn(e);
        }
      }
    };

    void initializeCatalog();

    return () => {
      active = false;
    };
  }, []);

  const syncCatalogState = (nextProducts: Product[]) => {
    setProducts(nextProducts);
  };

  const syncSettingsState = (nextSettings: SiteSettings) => {
    const saved = saveLocalSettings(nextSettings);
    setSettings(saved);
  };

  const toggleWishlist = (id: string) => {
    setWishlistIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(LS_WISHLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Keep detail modal synchronized if product edited in Admin
  useEffect(() => {
    if (!detailProduct) return;
    const fresh = products.find((p) => p.id === detailProduct.id);
    if (fresh) {
      setDetailProduct(fresh);
    } else {
      setDetailProduct(null);
    }
  }, [products, detailProduct?.id]);

  // Sync HTML lang/dir & dynamic SEO tags
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title =
      lang === 'ar'
        ? 'نوفا بيكس NovaPicks — منتجات مختارة وشروحات صادقة'
        : 'NovaPicks — Curated Smart Picks & Honest Product Guides';

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        lang === 'ar'
          ? 'ننتقي المنتجات ونشرح مزاياها وعيوبها لتقرر بسرعة. الأسعار والخصومات تتغير باستمرار، فتحقق من السعر الحالي في صفحة التاجر قبل الشراء.'
          : "We pick and explain products so you can decide faster. Prices and discounts change often, so please check the current price on the merchant's page before you buy."
      );
    }
  }, [lang]);

  // Inject / update Google Search Console verification meta tag dynamically
  useEffect(() => {
    if (!settings.gscVerificationCode) return;
    let tag = document.querySelector('meta[name="google-site-verification"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'google-site-verification');
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', settings.gscVerificationCode);
  }, [settings.gscVerificationCode]);

  useEffect(() => {
    captureIncomingUtmSource();
  }, []);

  const handledDeepLinkRef = useRef<string | null>(null);

  const findProductByParam = (list: Product[], rawParam: string): Product | undefined => {
    const trimmed = rawParam.trim();
    if (!trimmed) return undefined;
    const lower = trimmed.toLowerCase();
    return (
      list.find((p) => p.id === trimmed || p.slug === trimmed) ||
      list.find((p) => p.id.toLowerCase() === lower || p.slug.toLowerCase() === lower)
    );
  };

  const openProductDetail = (product: Product) => {
    recordLocalProductOpen(product);
    setDetailProduct(product);
    setHighlightedSlug(product.slug);
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('product', product.id);
        handledDeepLinkRef.current = product.id;
        window.history.pushState({ productId: product.id }, '', url.toString());
      } catch {
        // ignore URL update failures
      }
    }
  };

  const closeProductDetail = () => {
    setDetailProduct(null);
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('product')) {
          url.searchParams.delete('product');
          window.history.replaceState(null, '', url.toString());
        }
        handledDeepLinkRef.current = null;
      } catch {
        // ignore URL update failures
      }
    }
  };

  // Handle deep-linked ?product=<id_or_slug> and automatically open its details view immediately
  useEffect(() => {
    if (typeof window === 'undefined' || products.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const param = params.get('product');
    if (!param) return;
    if (handledDeepLinkRef.current === param) return;

    const matched = findProductByParam(products, param);
    if (matched) {
      handledDeepLinkRef.current = param;
      recordLocalProductOpen(matched);
      setHighlightedSlug(matched.slug);
      setDetailProduct(matched);
      setTimeout(() => {
        const el = document.getElementById(`product-${matched.slug}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 250);
    }
  }, [products]);

  // Keep modal synchronized with browser Back/Forward navigation on ?product=...
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const param = params.get('product');
      if (!param) {
        handledDeepLinkRef.current = null;
        setDetailProduct(null);
        return;
      }
      const matched = findProductByParam(products, param);
      if (matched) {
        handledDeepLinkRef.current = param;
        recordLocalProductOpen(matched);
        setHighlightedSlug(matched.slug);
        setDetailProduct(matched);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [products]);

  const searchEvaluation = useMemo(
    () => searchCatalogProducts(products, searchQuery),
    [products, searchQuery]
  );

  const todaysPicksProducts = useMemo(() => {
    const pool =
      activeCategory === 'all'
        ? products
        : products.filter((p) => p.category === activeCategory);

    // Strictly lock manual positions #1, #2, #3 in exact order with zero rotation or shuffling
    const slot1 = pool.find((p) => p.todaysPickOrder === 1);
    const slot2 = pool.find((p) => p.todaysPickOrder === 2);
    const slot3 = pool.find((p) => p.todaysPickOrder === 3);
    const orderedSlots = [slot1, slot2, slot3].filter((p): p is Product => Boolean(p));

    if (orderedSlots.length === 3) {
      return orderedSlots;
    }

    const orderedIds = new Set(orderedSlots.map((p) => p.id));

    const sortByFeatured = (list: Product[]) =>
      list
        .map((item, idx) => ({
          item,
          idx,
          score:
            (item.isProductOfTheDay ? 4 : 0) +
            (item.isEditorsChoice ? 2 : 0) +
            (item.isWeeklyTrend ? 1 : 0),
          rating: item.rating || 0,
        }))
        .sort((a, b) => b.score - a.score || b.rating - a.rating || a.idx - b.idx)
        .map((entry) => entry.item);

    const legacyPinned = sortByFeatured(
      pool.filter((p) => Boolean(p.isTodaysPick) && !p.todaysPickOrder && !orderedIds.has(p.id))
    );

    const nonExcludedFallback = sortByFeatured(
      pool.filter(
        (p) =>
          !p.isTodaysPick &&
          !p.todaysPickOrder &&
          !orderedIds.has(p.id) &&
          !isExcludedFromDefaultTodaysPicks(p)
      )
    );

    const selected = [...orderedSlots, ...legacyPinned, ...nonExcludedFallback];
    if (selected.length < 3) {
      const seen = new Set(selected.map((p) => p.id));
      selected.push(...pool.filter((p) => !seen.has(p.id)));
    }
    return selected.slice(0, 3);
  }, [products, activeCategory]);

  const activeCatalogStores = useMemo(() => getActiveCatalogStores(products), [products]);

  const todaysPickIds = useMemo(
    () => new Set(todaysPicksProducts.map((p) => p.id)),
    [todaysPicksProducts]
  );

  const productOfDay = useMemo(
    () =>
      products.find((p) => p.isProductOfTheDay && !todaysPickIds.has(p.id)) ||
      products.find((p) => !todaysPickIds.has(p.id)) ||
      products[0],
    [products, todaysPickIds]
  );

  const weeklyTrends = useMemo(
    () =>
      products.filter(
        (p) => p.isWeeklyTrend && !todaysPickIds.has(p.id) && p.id !== productOfDay?.id
      ),
    [products, todaysPickIds, productOfDay]
  );

  const trendingTopPicks = useMemo(() => {
    const excludedIds = new Set<string>(todaysPickIds);
    if (productOfDay?.id) excludedIds.add(productOfDay.id);
    for (const wt of weeklyTrends.slice(0, 4)) {
      excludedIds.add(wt.id);
    }

    const availablePool = products.filter((p) => !excludedIds.has(p.id));
    const sortByFeaturedScore = (a: Product, b: Product) =>
      (b.isProductOfTheDay ? 2 : 0) +
      (b.isEditorsChoice ? 1 : 0) -
      ((a.isProductOfTheDay ? 2 : 0) + (a.isEditorsChoice ? 1 : 0)) ||
      b.rating - a.rating;

    const trendingItems = [...availablePool.filter((p) => p.isWeeklyTrend)].sort(
      sortByFeaturedScore
    );
    const featuredFallback = [...availablePool.filter((p) => !p.isWeeklyTrend)].sort(
      sortByFeaturedScore
    );
    return [...trendingItems, ...featuredFallback].slice(0, 4);
  }, [products, todaysPickIds, productOfDay, weeklyTrends]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryId, number> = {
      'smart-home': 0,
      kitchen: 0,
      travel: 0,
      smartphone: 0,
      gardening: 0,
      pets: 0,
    };
    for (const p of products) {
      if (p.category in counts) {
        counts[p.category] += 1;
      }
    }
    return counts;
  }, [products]);

  const visibleCategories = useMemo(
    () => CATEGORIES.filter((cat) => (categoryCounts[cat.id] ?? 0) >= 3),
    [categoryCounts]
  );

  useEffect(() => {
    if (activeCategory !== 'all' && (categoryCounts[activeCategory] ?? 0) < 3) {
      setActiveCategory('all');
    }
  }, [activeCategory, categoryCounts]);

  const filteredProducts = useMemo(() => {
    const baseList = searchQuery.trim() ? searchEvaluation.matches : products;
    const list = baseList.filter((p) => {
      if (wishlistOnly && !wishlistIds.includes(p.id)) return false;
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'price-asc' || sortBy === 'price-desc') {
        const bestA = getBestStoreOffer(a);
        const bestB = getBestStoreOffer(b);
        const liveA = shouldShowLivePrice(a, bestA);
        const liveB = shouldShowLivePrice(b, bestB);
        if (liveA && liveB) return 0;
        if (liveA) return 1;
        if (liveB) return -1;
        return sortBy === 'price-asc'
          ? bestA.priceUsd - bestB.priceUsd
          : bestB.priceUsd - bestA.priceUsd;
      }
      const scoreA =
        (a.isProductOfTheDay ? 4 : 0) + (a.isWeeklyTrend ? 2 : 0) + (a.isEditorsChoice ? 1 : 0);
      const scoreB =
        (b.isProductOfTheDay ? 4 : 0) + (b.isWeeklyTrend ? 2 : 0) + (b.isEditorsChoice ? 1 : 0);
      return scoreB - scoreA;
    });
  }, [products, searchEvaluation, activeCategory, searchQuery, sortBy, wishlistOnly, wishlistIds]);

  const jsonLd = useMemo(() => {
    const origin =
      settings.siteUrl || (typeof window !== 'undefined' ? window.location.origin : '');
    return JSON.stringify(buildJsonLdSchema(products, lang, origin)).replace(/</g, '\\u003c');
  }, [products, lang, settings.siteUrl]);

  useEffect(() => {
    let script = document.getElementById('novapicks-jsonld') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'novapicks-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = jsonLd;
  }, [jsonLd]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#070E22] text-white">
      <Navbar
        lang={lang}
        currency={currency}
        wishlistCount={wishlistIds.length}
        wishlistOnly={wishlistOnly}
        visibleCategories={visibleCategories}
        onToggleWishlistOnly={() => setWishlistOnly((prev) => !prev)}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
        onChangeCurrency={setCurrency}
        onTriggerAdmin={openAdminConsole}
        onSelectCategory={(cat) => {
          setWishlistOnly(false);
          setShowAllProducts(false);
          setActiveCategory(cat);
        }}
      />

      <main className="flex-1">
        {/* Top Smart Search Bar (Immediately visible on mobile & desktop under Navbar) */}
        <section
          aria-label={t.searchPlaceholder}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-[#E5C158] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-11 sm:h-12 ps-10 pe-10 text-sm bg-[#0F1938] text-white placeholder:text-slate-400 border border-[#D4AF37]/35 rounded-xl shadow-[0_6px_20px_rgba(2,6,23,0.4)] focus:outline-none focus:ring-2 focus:ring-[#FACC15] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 -translate-y-1/2 end-3 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        {/* Concise Affiliate Disclosure Banner (Right above first product card) */}
        {products.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3">
            <div className="bg-[#0F1938]/80 border border-[#D4AF37]/25 rounded-xl px-4 py-2.5 text-xs text-slate-200 flex items-start sm:items-center gap-2">
              <Info className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <p className="leading-relaxed">{t.affiliateDisclosureBanner}</p>
            </div>
          </div>
        )}

        {/* Instant Smart Search Results (Shown above the fold whenever user types in top search bar) */}
        {searchQuery.trim().length > 0 && (
          <section
            id="search-results"
            aria-label="Search results"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2"
          >
            <div className="bg-[#0F1938]/90 backdrop-blur-md rounded-2xl border border-[#D4AF37]/35 shadow-[0_12px_36px_rgba(2,6,23,0.5)] p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#FACC15]">
                  {searchEvaluation.usedFallback
                    ? t.noExactClosestTitle
                    : `${searchEvaluation.matches.length} ${t.resultsCount}`}
                </h2>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-[#E5C158] hover:text-[#FACC15] underline underline-offset-4 cursor-pointer"
                >
                  {t.clearFilters}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(searchEvaluation.usedFallback
                  ? searchEvaluation.closestPicks
                  : searchEvaluation.matches
                ).map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    lang={lang}
                    currency={currency}
                    isWishlisted={wishlistIds.includes(product.id)}
                    onToggleWishlist={toggleWishlist}
                    onOpenDetail={openProductDetail}
                    highlighted={highlightedSlug === product.slug}
                    siteUrl={settings.siteUrl}
                    showAdminTools={showAdminTools}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Section 0: Today's Picks (3 Featured Picks Above the Fold + Category Filter Pills) */}
        {products.length > 0 && (
          <section
            id="todays-picks"
            aria-label={t.todaysPicksTitle}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-1"
          >
            <div className="bg-[#0F1938]/90 backdrop-blur-md rounded-2xl border border-[#D4AF37]/30 shadow-[0_12px_36px_rgba(2,6,23,0.5)] p-4 sm:p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#070E22] border border-[#FACC15]/45 flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4 text-[#FACC15]" />
                    </div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-[#FACC15]">
                      {t.todaysPicksTitle}
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200/95 leading-relaxed">
                    {t.todaysPicksSubtitle}
                  </p>
                </div>

                {/* Quick Category Filter Pills */}
                <div
                  role="tablist"
                  aria-label={t.allCategories}
                  className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === 'all' && !wishlistOnly}
                    onClick={() => {
                      setWishlistOnly(false);
                      setShowAllProducts(false);
                      setActiveCategory('all');
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === 'all' && !wishlistOnly
                        ? 'bg-[#FACC15] border-[#FACC15] text-[#070E22]'
                        : 'bg-[#070E22] border-[#D4AF37]/30 text-slate-200 hover:border-[#FACC15]/70'
                    }`}
                  >
                    {t.allFilterShort}
                  </button>
                  {visibleCategories.map((cat) => {
                    const active = activeCategory === cat.id && !wishlistOnly;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setWishlistOnly(false);
                          setShowAllProducts(false);
                          setActiveCategory(cat.id);
                        }}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#FACC15] border-[#FACC15] text-[#070E22]'
                            : 'bg-[#070E22] border-[#D4AF37]/30 text-slate-200 hover:border-[#FACC15]/70'
                        }`}
                      >
                        {lang === 'ar' ? cat.shortAr : cat.shortEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {todaysPicksProducts.map((item) => {
                  const title = lang === 'ar' ? item.nameAr : item.nameEn;
                  const sortedOffers = getSortedStoreOffers(item);
                  const best = sortedOffers[0] || getBestStoreOffer(item);
                  const cat = CATEGORIES.find((c) => c.id === item.category);
                  const isWishlisted = wishlistIds.includes(item.id);
                  const lastChecked = getLastPriceChecked(item);

                  return (
                    <article
                      key={item.id}
                      className="group bg-[#070E22]/90 rounded-xl border border-[#D4AF37]/25 hover:border-[#FACC15]/70 transition-all duration-200 hover:-translate-y-0.5 flex flex-col overflow-hidden"
                    >
                      <div className="relative h-40 bg-[#050A18] overflow-hidden shrink-0">
                        {item.imageUrl ? (
                          <button
                            type="button"
                            onClick={() => openProductDetail(item)}
                            className="w-full h-full block cursor-pointer"
                            aria-label={title}
                          >
                            <SmoothProductImage
                              src={item.imageUrl}
                              alt={title}
                              loading="eager"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openProductDetail(item)}
                            className="w-full h-full block cursor-pointer"
                            aria-label={title}
                          >
                            <ProductIllustration
                              illustrationKey={item.illustrationKey}
                              category={item.category}
                              title={title}
                            />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleWishlist(item.id)}
                          aria-pressed={isWishlisted}
                          aria-label={t.wishlistFilter}
                          className="absolute top-2.5 end-2.5 w-8 h-8 rounded-full bg-[#070E22]/85 hover:bg-[#070E22] border border-[#D4AF37]/35 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              isWishlisted ? 'fill-[#EF4444] text-[#EF4444]' : 'text-white'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                            <span className="text-slate-300 truncate">
                              {cat ? (lang === 'ar' ? cat.shortAr : cat.shortEn) : ''}
                            </span>
                            {item.reviewCount > 0 && (
                              <span className="text-[#10B981] font-bold tabular-nums shrink-0">
                                {item.rating.toFixed(1)} ★ ({item.reviewCount.toLocaleString()})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => openProductDetail(item)}
                            className="mt-1 text-start cursor-pointer w-full"
                          >
                            <h3 className="font-display text-sm sm:text-base font-bold text-[#E5C158] group-hover:text-[#FACC15] transition-colors line-clamp-2 leading-snug">
                              {title}
                            </h3>
                          </button>
                        </div>

                        <div className="pt-2.5 border-t border-[#D4AF37]/15 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {shouldShowLivePrice(item, best) ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10B981]/12 border border-[#10B981]/35 text-[11px] font-semibold text-[#10B981]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
                                <span>
                                  {t.livePriceDealsLabel} {best.storeName}
                                </span>
                              </span>
                            ) : (
                              <>
                                <div className="flex items-baseline gap-1.5 flex-wrap">
                                  <span className="font-display text-base sm:text-lg font-bold text-[#FACC15] tabular-nums">
                                    {formatPrice(best.priceUsd, currency)}
                                  </span>
                                  <span className="text-[10px] text-slate-300">
                                    {t.lastCheckedPrefix} {lastChecked}
                                  </span>
                                </div>
                                <span className="text-[11px] font-semibold text-[#10B981]">
                                  {sortedOffers.length === 1
                                    ? `${t.availableAtStore} ${best.storeName}`
                                    : best.storeName}
                                </span>
                              </>
                            )}
                          </div>

                          <a
                            href={best.affiliateUrl}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            onClick={() => recordLocalOutboundClick(item, best.storeName)}
                            className="w-full h-9 px-3 inline-flex items-center justify-center gap-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
                          >
                            <span className="truncate">
                              {t.checkPriceCta} {best.storeName}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                          </a>

                          <div className="flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => openProductDetail(item)}
                              className="text-xs font-semibold text-[#E5C158] hover:text-[#FACC15] hover:underline underline-offset-4 cursor-pointer"
                            >
                              {t.viewDetails}
                            </button>
                          </div>

                          {showAdminTools && (
                            <button
                              type="button"
                              onClick={() => void handleCopyCardDirectLink(item, `tn-${item.id}`)}
                              className={`w-full h-8 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                                copiedDirectCardKey === `tn-${item.id}`
                                  ? 'bg-[#10B981]/15 border-[#10B981]/60 text-[#10B981]'
                                  : 'bg-[#0F1938]/80 hover:bg-[#0F1938] border-[#D4AF37]/30 hover:border-[#FACC15]/70 text-[#E5C158]'
                              }`}
                            >
                              {copiedDirectCardKey === `tn-${item.id}` ? (
                                <>
                                  <Check className="w-3 h-3 shrink-0" />
                                  <span>{t.directLinkCopied}</span>
                                </>
                              ) : (
                                <>
                                  <Link2 className="w-3 h-3 shrink-0" />
                                  <span>{t.copyDirectLink}</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Section 1: Interactive Category Filter Cards + Sort + Catalog Grid (Right below Today's Picks) */}
        <section
          id="catalog-section"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
        >
          {/* Category Filter Header + Sort Bar */}
          <div className="bg-[#0F1938]/90 backdrop-blur-md rounded-2xl border border-[#D4AF37]/25 shadow-[0_10px_30px_rgba(2,6,23,0.45)] p-4 sm:p-5 mb-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#FACC15]">
                {t.allCategories}
              </h2>

              {/* Sort Control */}
              <div className="flex items-center gap-2 shrink-0">
                <SlidersHorizontal className="w-4 h-4 text-[#E5C158] hidden sm:block" />
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortMode)}
                  className="h-10 px-3.5 text-sm font-medium bg-[#070E22] border border-[#D4AF37]/30 rounded-xl text-[#FACC15] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                >
                  <option value="featured">{t.sortFeatured}</option>
                  <option value="rating">{t.sortRating}</option>
                  <option value="price-asc">{t.sortPriceAsc}</option>
                  <option value="price-desc">{t.sortPriceDesc}</option>
                </select>
              </div>
            </div>

            {/* Interactive Category Filter Cards (Show All Products, Smart Home, Kitchen, Travel, Smartphones, Pets + Wishlist) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setWishlistOnly(false);
                  setActiveCategory('all');
                  setShowAllProducts(true);
                }}
                className={`p-2.5 sm:p-3 rounded-xl border text-start transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  activeCategory === 'all' && showAllProducts && !wishlistOnly
                    ? 'bg-[#FACC15] border-[#FACC15] text-[#070E22] shadow-md shadow-amber-500/15'
                    : 'bg-[#070E22] border-[#D4AF37]/25 text-slate-100 hover:border-[#FACC15]/70'
                }`}
              >
                <span className="text-xs sm:text-sm font-bold truncate">{t.showAllProducts}</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                    activeCategory === 'all' && showAllProducts && !wishlistOnly
                      ? 'bg-[#070E22] text-[#FACC15]'
                      : 'bg-[#0F1938] text-[#E5C158]'
                  }`}
                >
                  {products.length}
                </span>
              </button>

              {visibleCategories.map((cat) => {
                const active = activeCategory === cat.id && !wishlistOnly;
                const count = categoryCounts[cat.id] ?? 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setWishlistOnly(false);
                      setShowAllProducts(false);
                      setActiveCategory(cat.id);
                    }}
                    className={`p-2.5 sm:p-3 rounded-xl border text-start transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-[#FACC15] border-[#FACC15] text-[#070E22] shadow-md shadow-amber-500/15'
                        : 'bg-[#070E22] border-[#D4AF37]/25 text-slate-100 hover:border-[#FACC15]/70'
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-bold truncate">
                      {lang === 'ar' ? cat.shortAr : cat.shortEn}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                        active
                          ? 'bg-[#070E22] text-[#FACC15]'
                          : 'bg-[#0F1938] text-[#E5C158]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setWishlistOnly((prev) => !prev)}
                className={`p-2.5 sm:p-3 rounded-xl border text-start transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  wishlistOnly
                    ? 'bg-[#EF4444] border-[#EF4444] text-white shadow-md'
                    : 'bg-[#070E22] border-[#D4AF37]/25 text-slate-100 hover:border-[#EF4444]/70'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold truncate">
                  <Heart
                    className={`w-3.5 h-3.5 shrink-0 ${
                      wishlistOnly ? 'fill-white text-white' : 'text-[#EF4444] fill-[#EF4444]'
                    }`}
                  />
                  <span className="truncate">{t.wishlistFilter}</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                    wishlistOnly
                      ? 'bg-[#070E22]/30 text-white'
                      : 'bg-[#0F1938] text-[#E5C158]'
                  }`}
                >
                  {wishlistIds.length}
                </span>
              </button>
            </div>
          </div>

          {(() => {
            const shouldShowCatalogGrid =
              activeCategory !== 'all' || wishlistOnly || showAllProducts;

            if (!shouldShowCatalogGrid && !loading && products.length > 0) {
              return (
                <div className="bg-[#0F1938]/85 rounded-2xl border border-[#D4AF37]/25 p-8 sm:p-10 text-center space-y-4">
                  <p className="text-sm sm:text-base text-slate-200 max-w-2xl mx-auto leading-relaxed">
                    {t.selectCategoryPrompt}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setWishlistOnly(false);
                      setActiveCategory('all');
                      setShowAllProducts(true);
                    }}
                    className="h-11 px-6 inline-flex items-center justify-center gap-2 bg-[#FACC15] hover:bg-[#E5C158] text-[#070E22] text-sm font-bold rounded-xl transition-colors cursor-pointer shadow-md"
                  >
                    <span>
                      {t.showAllProducts} ({products.length})
                    </span>
                  </button>
                </div>
              );
            }

            const usingFallbackPicks =
              searchQuery.trim().length > 0 &&
              !wishlistOnly &&
              filteredProducts.length === 0 &&
              searchEvaluation.usedFallback;

            const displayedCatalogProducts = usingFallbackPicks
              ? activeCategory === 'all'
                ? searchEvaluation.closestPicks
                : products.filter((p) => p.category === activeCategory).slice(0, 3)
              : filteredProducts;

            return (
              <>
                {/* Results Count Header */}
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#E5C158]">
                    {usingFallbackPicks
                      ? t.noExactClosestTitle
                      : wishlistOnly
                        ? `${t.wishlistFilter}`
                        : activeCategory === 'all'
                          ? t.allCategories
                          : lang === 'ar'
                            ? CATEGORIES.find((c) => c.id === activeCategory)?.labelAr
                            : CATEGORIES.find((c) => c.id === activeCategory)?.labelEn}
                  </h2>
                  <span className="text-xs sm:text-sm text-slate-300 font-medium tabular-nums">
                    {displayedCatalogProducts.length} {t.resultsCount}
                  </span>
                </div>

                {/* Product Grid */}
                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="bg-[#0F1938]/80 rounded-2xl border border-[#D4AF37]/20 h-96 animate-pulse"
                      />
                    ))}
                  </div>
                ) : products.length === 0 ? (
                  <div className="bg-[#0F1938]/90 rounded-2xl border border-[#D4AF37]/25 p-12 text-center">
                    <h3 className="font-display text-lg font-bold text-[#E5C158]">
                      {lang === 'ar'
                        ? 'المتجر جاهز لإضافة منتجاتك الحقيقية'
                        : 'Your store catalog is ready for your products'}
                    </h3>
                    <p className="mt-2 text-sm text-white/90">
                      {lang === 'ar'
                        ? 'تم مسح المنتجات التجريبية. يمكن لمالك المتجر إضافة منتجات جديدة.'
                        : 'All demo products have been cleared. The store owner can add new picks anytime.'}
                    </p>
                    {showAdminTools && (
                      <button
                        type="button"
                        onClick={openAdminConsole}
                        className="mt-5 h-10 px-5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg cursor-pointer transition-colors"
                      >
                        {lang === 'ar' ? 'فتح لوحة التحكم لإضافة منتج' : 'Open Owner Console'}
                      </button>
                    )}
                  </div>
                ) : displayedCatalogProducts.length === 0 ? (
                  <div className="bg-[#0F1938]/90 rounded-2xl border border-[#D4AF37]/25 p-12 text-center">
                    <h3 className="font-display text-lg font-bold text-[#E5C158]">
                      {t.noResultsTitle}
                    </h3>
                    <p className="mt-2 text-sm text-white/90">{t.noResultsDesc}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setWishlistOnly(false);
                        setActiveCategory('all');
                        setShowAllProducts(false);
                        setSearchQuery('');
                      }}
                      className="mt-5 h-10 px-5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      {t.clearFilters}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                    {displayedCatalogProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        lang={lang}
                        currency={currency}
                        isWishlisted={wishlistIds.includes(product.id)}
                        onToggleWishlist={toggleWishlist}
                        onOpenDetail={openProductDetail}
                        highlighted={highlightedSlug === product.slug}
                        siteUrl={settings.siteUrl}
                        showAdminTools={showAdminTools}
                      />
                    ))}
                  </div>
                )}
              </>
            );
          })()}
        </section>

        {/* Section 2: Royal Value Proposition + Product of the Day & Trending */}
        <HeroSpotlight
          productOfDay={productOfDay}
          weeklyTrends={weeklyTrends}
          lang={lang}
          currency={currency}
          wishlistIds={wishlistIds}
          onToggleWishlist={toggleWishlist}
          onOpenProductDetail={openProductDetail}
          siteUrl={settings.siteUrl}
          showAdminTools={showAdminTools}
        />

        {/* Section 2.5: Standalone 🔥 Trending & Top Picks */}
        {trendingTopPicks.length > 0 && (
          <section
            id="trending-top-picks"
            aria-label={t.trendingTopPicksTitle}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-6"
          >
            <div className="bg-gradient-to-br from-[#0F1938]/95 via-[#0B1430]/95 to-[#070E22]/95 rounded-2xl border border-[#D4AF37]/35 shadow-[0_14px_40px_rgba(2,6,23,0.55)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#D4AF37]/20">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FACC15] flex items-center gap-2">
                  <span>{t.trendingTopPicksTitle}</span>
                </h2>
                <span className="text-xs font-semibold text-[#10B981]">
                  {lang === 'ar'
                    ? 'أبرز 4 منتجات رائجة ومختارة خارج الأقسام'
                    : 'Top 4 Featured & Trending Picks'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {trendingTopPicks.map((item) => {
                  const title = lang === 'ar' ? item.nameAr : item.nameEn;
                  const sortedOffers = getSortedStoreOffers(item);
                  const best = sortedOffers[0] || getBestStoreOffer(item);
                  const cat = CATEGORIES.find((c) => c.id === item.category);
                  const isWishlisted = wishlistIds.includes(item.id);
                  const lastChecked = getLastPriceChecked(item);

                  return (
                    <article
                      key={item.id}
                      className="group bg-[#070E22]/90 rounded-2xl border border-[#D4AF37]/30 hover:border-[#FACC15]/70 shadow-lg transition-all duration-300 hover:-translate-y-1 flex flex-col overflow-hidden"
                    >
                      <div className="relative h-44 bg-[#050A18] overflow-hidden shrink-0">
                        {item.imageUrl ? (
                          <button
                            type="button"
                            onClick={() => openProductDetail(item)}
                            className="w-full h-full block cursor-pointer"
                            aria-label={title}
                          >
                            <SmoothProductImage
                              src={item.imageUrl}
                              alt={title}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openProductDetail(item)}
                            className="w-full h-full block cursor-pointer"
                            aria-label={title}
                          >
                            <ProductIllustration
                              illustrationKey={item.illustrationKey}
                              category={item.category}
                              title={title}
                            />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleWishlist(item.id)}
                          aria-pressed={isWishlisted}
                          aria-label={t.wishlistFilter}
                          className="absolute top-3 end-3 w-8 h-8 rounded-full bg-[#070E22]/85 hover:bg-[#070E22] border border-[#D4AF37]/35 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isWishlisted ? 'fill-[#EF4444] text-[#EF4444]' : 'text-white'
                            }`}
                          />
                        </button>

                        <span
                          title={!item.isWeeklyTrend ? t.editorsChoiceFootnote : undefined}
                          className={`absolute top-3 start-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EF4444] text-white text-[11px] font-bold shadow ${
                            !item.isWeeklyTrend ? 'cursor-help' : ''
                          }`}
                        >
                          <span>🔥 {item.isWeeklyTrend ? t.trendingTag : t.editorsChoice}</span>
                          {!item.isWeeklyTrend && (
                            <Info className="w-3 h-3 shrink-0" aria-hidden="true" />
                          )}
                        </span>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                            <span className="text-slate-300 truncate">
                              {cat ? (lang === 'ar' ? cat.shortAr : cat.shortEn) : ''}
                            </span>
                            {item.reviewCount > 0 && (
                              <span className="text-[#10B981] font-bold tabular-nums shrink-0">
                                {item.rating.toFixed(1)} ★ ({item.reviewCount.toLocaleString()})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => openProductDetail(item)}
                            className="mt-1.5 text-start cursor-pointer"
                          >
                            <h3 className="font-display text-base font-bold text-[#E5C158] group-hover:text-[#FACC15] transition-colors line-clamp-2 leading-snug">
                              {title}
                            </h3>
                          </button>
                        </div>

                        <div className="pt-3 border-t border-[#D4AF37]/15 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {shouldShowLivePrice(item, best) ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10B981]/12 border border-[#10B981]/35 text-[11px] font-semibold text-[#10B981]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
                                <span>
                                  {t.livePriceDealsLabel} {best.storeName}
                                </span>
                              </span>
                            ) : (
                              <>
                                <div className="flex items-baseline gap-1.5 flex-wrap">
                                  <span className="font-display text-lg font-bold text-[#FACC15] tabular-nums">
                                    {formatPrice(best.priceUsd, currency)}
                                  </span>
                                  <span className="text-[10px] text-slate-300">
                                    {t.lastCheckedPrefix} {lastChecked}
                                  </span>
                                </div>
                                <span className="text-[11px] font-bold text-[#10B981]">
                                  {sortedOffers.length === 1
                                    ? `${t.availableAtStore} ${best.storeName}`
                                    : best.storeName}
                                </span>
                              </>
                            )}
                          </div>

                          <a
                            href={best.affiliateUrl}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            onClick={() => recordLocalOutboundClick(item, best.storeName)}
                            className="w-full h-9 px-3 inline-flex items-center justify-center gap-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
                          >
                            <span className="truncate">
                              {t.checkPriceCta} {best.storeName}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                          </a>

                          <div className="flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => openProductDetail(item)}
                              className="text-xs font-semibold text-[#E5C158] hover:text-[#FACC15] hover:underline underline-offset-4 cursor-pointer"
                            >
                              {t.viewDetails}
                            </button>
                          </div>

                          {showAdminTools && (
                            <button
                              type="button"
                              onClick={() => void handleCopyCardDirectLink(item, `tp-${item.id}`)}
                              className={`w-full h-8 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                                copiedDirectCardKey === `tp-${item.id}`
                                  ? 'bg-[#10B981]/15 border-[#10B981]/60 text-[#10B981]'
                                  : 'bg-[#0F1938]/80 hover:bg-[#0F1938] border-[#D4AF37]/30 hover:border-[#FACC15]/70 text-[#E5C158]'
                              }`}
                            >
                              {copiedDirectCardKey === `tp-${item.id}` ? (
                                <>
                                  <Check className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t.directLinkCopied}</span>
                                </>
                              ) : (
                                <>
                                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t.copyDirectLink}</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Section 3: Editorial Trust Banner */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8">
          <div className="bg-[#0F1938]/90 rounded-2xl border border-[#D4AF37]/25 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div
                title={t.editorsChoiceFootnote}
                className="inline-flex items-center gap-2 text-xs font-bold text-[#10B981] cursor-help"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{t.editorsChoice}</span>
                <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </div>
              <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#E5C158]">
                {t.editorialTitle}
              </h2>
              <p className="mt-2 text-sm text-white/95 leading-relaxed">{t.editorialBody}</p>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                * {t.editorsChoiceFootnote}
              </p>
            </div>
            {activeCatalogStores.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#FACC15] shrink-0">
                {activeCatalogStores.map((storeName, idx) => (
                  <Fragment key={storeName}>
                    {idx > 0 && (
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span>{storeName}</span>
                  </Fragment>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Section 4: Request Any Product (Bottom of Homepage right above Newsletter & Footer) */}
        <DealConciergeSection
          lang={lang}
          currency={currency}
          fulfilledRequests={fulfilledRequests}
          activeStores={activeCatalogStores}
        />

        {/* Section 5: VIP Smart Finds Newsletter Signup (Bottom of Homepage right above Footer) */}
        <NewsletterSection lang={lang} />
      </main>

      {/* Section 4: Footer with Legal Pages, Bilingual Disclosure & Secret Admin Icon */}
      <footer className="bg-[#050A18] text-slate-300 border-t border-[#D4AF37]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          {/* Bilingual Affiliate Disclosure */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-800/80 text-xs leading-relaxed text-slate-300">
            <div>
              <p className="font-bold text-[#E5C158] mb-1">{COPY.en.disclosureTitle}</p>
              <p>{COPY.en.disclosureBody}</p>
            </div>
            <div dir="rtl">
              <p className="font-bold text-[#E5C158] mb-1">{COPY.ar.disclosureTitle}</p>
              <p>{COPY.ar.disclosureBody}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
            <p>{t.copyright}</p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setLegalModal('about')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.aboutUs}
              </button>
              <span aria-hidden="true" className="text-slate-600">
                |
              </span>
              <button
                type="button"
                onClick={() => setLegalModal('contact')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.contactUs}
              </button>
              <span aria-hidden="true" className="text-slate-600">
                |
              </span>
              <button
                type="button"
                onClick={() => setLegalModal('disclosure')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.disclosureTitle}
              </button>
              <span aria-hidden="true" className="text-slate-600">
                |
              </span>
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.privacyPolicy}
              </button>
              <span aria-hidden="true" className="text-slate-600">
                |
              </span>
              <button
                type="button"
                onClick={() => setLegalModal('shipping')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.shippingPolicy}
              </button>
              <span aria-hidden="true" className="text-slate-600">
                |
              </span>
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FACC15] transition-colors"
              >
                Sitemap
              </a>

              {showAdminTools && (
                <button
                  type="button"
                  onClick={openAdminConsole}
                  aria-label={t.adminTitle}
                  title={t.adminTitle}
                  className="p-1.5 text-slate-400 hover:text-[#FACC15] rounded-md transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Product Detail & Merchant Offers Review Modal */}
      <ProductDetailModal
        product={detailProduct}
        onClose={closeProductDetail}
        lang={lang}
        currency={currency}
        isWishlisted={detailProduct ? wishlistIds.includes(detailProduct.id) : false}
        onToggleWishlist={toggleWishlist}
        siteUrl={settings.siteUrl}
        showAdminTools={showAdminTools}
      />

      {/* Footer Policy & Info Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLegalModal(null);
          }}
        >
          <div className="w-full max-w-lg bg-[#0F1938] text-white rounded-2xl border border-[#D4AF37]/35 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
              <h3 className="font-display text-lg font-bold text-[#FACC15]">
                {legalModal === 'about'
                  ? t.aboutUs
                  : legalModal === 'contact'
                    ? t.contactUs
                    : legalModal === 'disclosure'
                      ? t.disclosureTitle
                      : legalModal === 'privacy'
                        ? t.privacyPolicy
                        : t.shippingPolicy}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label={t.close}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-white/95 leading-relaxed whitespace-pre-line">
              {legalModal === 'about'
                ? t.aboutBody
                : legalModal === 'contact'
                  ? t.contactBody
                  : legalModal === 'disclosure'
                    ? t.disclosureBody
                    : legalModal === 'privacy'
                      ? t.privacyBody
                      : t.shippingPolicyBody}
            </p>
            <div className="pt-2 text-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="h-9 px-4 bg-[#E5C158] hover:bg-[#FACC15] text-[#070E22] text-xs font-bold rounded-lg cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Secret Owner Admin Modal */}
      <AdminModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        lang={lang}
        products={products}
        settings={settings}
        onCatalogUpdated={syncCatalogState}
        onSettingsUpdated={syncSettingsState}
        onFulfilledUpdated={setFulfilledRequests}
      />
    </div>
  );
}
