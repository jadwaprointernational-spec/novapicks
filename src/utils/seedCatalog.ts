import { PUBLISHED_SEED_PRODUCTS as STORE_PUBLISHED_SEED_PRODUCTS, type Product, type SiteSettings } from '../types/store.ts';

// Set automatically when you click "Export Published Catalog (seedCatalog.ts)" in the Owner Store Console.
export const PUBLISHED_CATALOG_VERSION = '';

export const DEFAULT_SETTINGS: SiteSettings = {
  gscVerificationCode: '',
  siteUrl: '',
  dealEndsAt: new Date(Date.now() + 18 * 60 * 60 * 1000).toISOString(),
};

const FALLBACK_SEED_PRODUCTS: Product[] = [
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

export const SEED_PRODUCTS: Product[] =
  STORE_PUBLISHED_SEED_PRODUCTS.length > 0 ? STORE_PUBLISHED_SEED_PRODUCTS : FALLBACK_SEED_PRODUCTS;

export const PUBLISHED_SEED_PRODUCTS: Product[] = SEED_PRODUCTS;

