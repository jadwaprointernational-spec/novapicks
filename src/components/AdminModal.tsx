import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Flame,
  Globe,
  Inbox,
  Lock,
  LogOut,
  Mail,
  MousePointerClick,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import {
  CATEGORIES,
  GLOBAL_STORES,
  type CategoryId,
  type CustomerRequest,
  type Language,
  type LocalAnalyticsData,
  type NewsletterSubscriber,
  type Product,
  type PublicFulfilledRequest,
  type SiteSettings,
  type StoreName,
  type StoreOffer,
} from '../types/store.ts';
import { COPY } from '../i18n/copy.ts';
import { buildSitemapXml, DEFAULT_LAST_PRICE_CHECKED, getBestStoreOffer, shouldShowLivePrice } from '../utils/seo.ts';
import { buildAiResearchPrompt, parseAiResearchResponse } from '../utils/aiResearch.ts';
import {
  clearAllLocalProducts,
  compressImageToDataUrl,
  createLocalProduct,
  deleteLocalCustomerRequest,
  deleteLocalProduct,
  deleteLocalSubscriber,
  fulfillLocalCustomerRequest,
  generatePublishedSeedCatalogTsContent,
  importLocalCatalogBackup,
  isLocalAdminConfigured,
  isLocalAdminUnlocked,
  loadLocalAnalytics,
  loadLocalRequests,
  loadLocalSubscribers,
  lockLocalAdminSession,
  resetLocalAnalytics,
  saveLocalSettings,
  setupLocalAdminPassword,
  updateLocalProduct,
  updateLocalTodaysPickPosition,
  verifyLocalAdminPassword,
} from '../utils/localStore.ts';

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

    const useLivePrice = shouldShowLivePrice(selected, best);
    const livePriceLabel = useLivePrice
      ? `${lang === 'ar' && broadcastLang === 'ar' ? 'السعر المباشر والعروض على' : 'Live price & deals on'} ${best.storeName}`
      : '';

    if (broadcastLang === 'ar') {
      const bullets = (
        selected.prosAr.length > 0 ? selected.prosAr : selected.highlightsAr
      )
        .slice(0, 3)
        .map((b) => `• ${b}`)
        .join('\n');
      setBroadcastSubject(
        useLivePrice
          ? `✨ ترشيح نوفا بيكس الذكي: ${selected.nameAr}`
          : `✨ ترشيح نوفا بيكس الذكي: ${selected.nameAr} ($${best.priceUsd})`
      );
      setBroadcastBody(
        `مرحباً،\n\nاخترنا لك اليوم منتجاً عملياً مميزاً لحياتك اليومية من منصة نوفا بيكس (NovaPicks):\n\n` +
          `📌 المنتج: ${selected.nameAr}\n` +
          (useLivePrice
            ? `💰 السعر المباشر والعروض على ${best.storeName}\n`
            : `💰 آخر فحص للسعر (${selected.lastPriceChecked || DEFAULT_LAST_PRICE_CHECKED}): $${best.priceUsd} عبر ${best.storeName}\n`) +
          (imageLink ? `🖼️ رابط صورة المنتج: ${imageLink}\n` : '') +
          `\nأهم الفوائد لحياتك اليومية:\n${bullets || `• ${selected.descriptionAr}`}\n\n` +
          `🔎 اطلع على المراجعة الكاملة والعيوب الصريحة وطريقة التشغيل وتحقق من السعر الحالي في صفحة التاجر:\n${productLink}\n\n` +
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
          : `✨ NovaPicks Smart Find: ${selected.nameEn} ($${best.priceUsd})`
      );
      setBroadcastBody(
        `Hi there,\n\nHere is today's handpicked daily-life gadget from NovaPicks:\n\n` +
          `📌 Product: ${selected.nameEn}\n` +
          (useLivePrice
            ? `💰 ${livePriceLabel}\n`
            : `💰 Last checked (${selected.lastPriceChecked || DEFAULT_LAST_PRICE_CHECKED}): $${best.priceUsd} on ${best.storeName} (subject to change)\n`) +
          (imageLink ? `🖼️ Product Image: ${imageLink}\n` : '') +
          `\nWhy it helps your daily routine:\n${bullets || `• ${selected.descriptionEn}`}\n\n` +
          `🔎 Read our full honest breakdown (including cons, setup guide & current merchant link):\n${productLink}\n\n` +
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
      searchKeywords: form.searchKeywords.trim(),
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

  const handleAutoFillFromAi = () => {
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

    const { data, filledCount, storeCount } = result;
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
      msg:
        lang === 'ar'
          ? `تمت التعبئة التلقائية بنجاح (${filledCount} حقول و ${storeCount} متاجر)! لم يتبقَّ سوى وضع روابط العمولة الخاصة بك والضغط على نشر.`
          : `Auto-filled ${filledCount} product fields and ${storeCount} store prices! Now simply add your affiliate URLs and click Publish.`,
    });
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
          return item ? `#${slot} ${item.code ? `[${item.code}] ` : ''}${item.nameEn.slice(0, 24)}` : `#${slot} —`;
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
      reviewCount: String(product.reviewCount || 0),
      code: product.code || '',
      searchKeywords: product.searchKeywords || '',
      lastPriceChecked: product.lastPriceChecked || DEFAULT_LAST_PRICE_CHECKED,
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
                          ? 'متوافق مع Gemini و ChatGPT و Perplexity'
                          : 'Works with Gemini, ChatGPT & Perplexity'}
                      </span>
                    </div>

                    {/* Step 1: Product Query + Copy AI Research Prompt */}
                    <div className="flex flex-col sm:flex-row gap-2.5">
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
                            }}
                            className="h-9 px-3 text-xs font-semibold text-slate-300 hover:text-white bg-[#0F1938] border border-slate-700 rounded-lg cursor-pointer"
                          >
                            {lang === 'ar' ? 'مسح المربع' : 'Clear'}
                          </button>
                        )}
                      </div>
                    </div>

                    {aiStatus && (
                      <p
                        className={`text-xs font-medium rounded-lg px-3 py-2 border ${
                          aiStatus.type === 'ok'
                            ? 'bg-emerald-950/60 text-[#10B981] border-[#10B981]/40'
                            : 'bg-red-950/60 text-[#EF4444] border-[#EF4444]/40'
                        }`}
                      >
                        {aiStatus.msg}
                      </p>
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

                  {/* Trust & Smart Search Metadata: Review Count, Last Price Checked, Exact Code & Keywords */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#E5C158] mb-1">
                        {lang === 'ar' ? 'عدد المراجعات (0 يخفي التقييم)' : 'Review Count (0 hides rating)'}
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

              {/* TAB 5: Privacy-Friendly Click & UTM Analytics (Local Browser Storage Only) */}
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
                        {analyticsData.totalDetailOpens.toLocaleString()}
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
                      {Object.keys(analyticsData.storeBreakdown).length === 0 ? (
                        <p className="text-xs text-slate-400">
                          {lang === 'ar'
                            ? 'لم يتم تسجيل نقرات على أزرار المتاجر حتى الآن.'
                            : 'No outbound store clicks recorded yet.'}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {Object.entries(analyticsData.storeBreakdown)
                            .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))
                            .map(([storeName, count]) => (
                              <div
                                key={storeName}
                                className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#0F1938]/80 border border-[#D4AF37]/15 text-xs"
                              >
                                <span className="font-semibold text-[#10B981]">{storeName}</span>
                                <span className="font-bold text-[#FACC15] tabular-nums">
                                  {Number(count || 0).toLocaleString()}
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

              {/* TAB 6: Google Search Console & Sitemap Generator */}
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
