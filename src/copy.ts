import type { Language } from '../types/store.ts';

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
    trendingTopPicksTitle: string;
    showInTrendingLabel: string;
    allFilterShort: string;
    dealEndsIn: string;
    hours: string;
    mins: string;
    secs: string;
    editorsChoice: string;
    trendingTag: string;
    bestPriceBadge: string;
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
    wishlistFilter: string;
    searchPlaceholder: string;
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
    privacyPolicy: string;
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
      'Transparency & Honesty First — We Search, Analyze, Compare & Expose Hidden Flaws So You Buy the Best.',
    heroTransparencyNote:
      "Transparency & Honesty First — We do all the research and price comparison for you; you just choose what suits you best. We may not be the only ones, but we stand out through complete transparency, simplifying choices, and delivering smart solutions effortlessly. Unlike stores that only hype the positives, we honestly reveal hidden drawbacks, explain how to operate each product, and clarify details the manufacturer didn't mention.",
    heroKicker: 'Global Price Comparison & Independent Curation',
    heroCards: {
      compareTitle: 'Full Comparison & Time Savings',
      compareBody:
        'We do all the research and price comparison across top global stores for you—you simply pick the best deal.',
      exposeTitle: 'Exposing Flaws & Subtle Details',
      exposePrefix:
        'Unlike stores that only hype the positives, we honestly reveal potential flaws, explain how to operate each product, and clarify ',
      exposeHighlight: 'subtle details the average person might overlook',
      exposeSuffix: '.',
      smartTitle: 'Simplified Smart Solutions',
      smartBody:
        'We may not be the only ones, but we stand out through complete transparency, simplifying choices, and delivering smart solutions effortlessly.',
    },
    productOfDayTitle: 'Product of the Day',
    trendingTitle: 'Hot Trending This Week',
    trendingTopPicksTitle: '🔥 Trending & Top Picks',
    showInTrendingLabel: 'Show in Trending (عرض في قسم الترند)',
    allFilterShort: 'All',
    dealEndsIn: 'Deal ends in',
    hours: 'h',
    mins: 'm',
    secs: 's',
    editorsChoice: "Editor's Choice",
    trendingTag: 'Hot Trend',
    bestPriceBadge: '🏆 Best Price',
    comparePrices: 'Global Price Comparison',
    priceDisclaimer:
      'Prices are approximate and may vary slightly based on daily store offers and shipping — Click to check the live final price',
    fullReview: 'Full Review & All Stores',
    buyBestNow: 'Buy Best Price',
    buyAtStore: 'Buy Now',
    pinShare: 'Pin / Share',
    copied: 'Link Copied',
    sharePinterest: 'Pin on Pinterest',
    shareWhatsapp: 'Share on WhatsApp',
    copyLink: 'Copy Product Link',
    allCategories: 'All Picks',
    wishlistFilter: 'Wishlist',
    searchPlaceholder: 'Search smart home, kitchen, garden, travel gear or store...',
    sortFeatured: 'Featured First',
    sortRating: 'Top Rated',
    sortPriceAsc: 'Best Price: Low to High',
    sortPriceDesc: 'Best Price: High to Low',
    resultsCount: 'curated picks',
    noResultsTitle: 'No matching products found',
    noResultsDesc: 'Try a different keyword, clear your wishlist filter, or reset categories.',
    clearFilters: 'Reset Filters',
    watchVideo: 'Watch Demo',
    viewPhoto: 'View Photo',
    reviews: 'reviews',
    savePercent: 'Save',
    whyWePicked: 'Why We Picked It',
    prosLabel: 'Pros & Highlights',
    consLabel: 'Honest Cons & Manufacturer Omissions',
    setupGuideLabel: 'How It Works & Setup Guide',
    globalStoreComparison: 'Live Store Price Comparison',
    lowestVerified: 'Lowest price verified across global marketplaces',
    editorialTitle: 'Independently vetted quality, transparently compared worldwide',
    editorialBody:
      'Every NovaPicks recommendation compares live pricing across Amazon, eBay, AliExpress, Temu, and Walmart—automatically highlighting the lowest verified retail offer so you never overpay.',
    aboutUs: 'About Us',
    privacyPolicy: 'Privacy Policy',
    disclosureTitle: 'Affiliate Disclosure',
    disclosureBody:
      'NovaPicks is reader-supported. When you buy through links on our site, we may earn an affiliate commission at no extra cost to you. Store prices and availability are updated regularly.',
    aboutBody:
      'NovaPicks is an independent global product research and price-comparison hub dedicated to saving shoppers hours of research. Our editorial team vets smart home hardware, kitchen innovations, indoor gardening tools, outdoor travel gear, and mobile tech—then matches each pick against major international retail marketplaces to highlight the lowest verified price.',
    privacyBody:
      'NovaPicks respects your privacy. Your Wishlist favorites and language/currency preferences remain stored locally on your device. Outbound store links carry standard affiliate referral parameters to partner retail marketplaces (Amazon, eBay, AliExpress, Temu, Walmart). We do not sell personal data to third parties.',
    copyright: '© 2026 NovaPicks. Global Price Comparison & Curated Smart Picks.',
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
    seoTab: 'SEO & Sitemap',
    logout: 'Lock',
    close: 'Close',
    conciergeTitle: '🎯 Request Any Product — Register for Free & Let Us Find You the Lowest Global Price!',
    conciergeSubtitle:
      'Tell us what gadget or gear you want. Join for free and our price-scouting team will hunt across Amazon, eBay, AliExpress, Temu, and Walmart for the lowest verified deal.',
    conciergeNameLabel: 'Your Name',
    conciergeEmailLabel: 'Email (Free Registration)',
    conciergeProductLabel: 'Product Name or Specs',
    conciergeBudgetLabel: 'Target Budget ($ USD)',
    conciergeSubmitBtn: 'Register Free & Request Deal',
    conciergeSuccessTitle: 'Request Received & Registered!',
    conciergeSuccessBody:
      'Our scouting team is checking all six global marketplaces. Once verified, the winning deal will appear in Deals Sourced by Visitor Request.',
    fulfilledDealsTitle: 'Deals Sourced by Visitor Request',
    fulfilledDealsSubtitle: 'Real global lowest-price deals recently found for registered shoppers',
    requestedBy: 'Requested by',
    targetBudget: 'Budget',
    foundBestPrice: 'Found Price',
    cheaperAltBtn: '💸 Cheaper Alternatives',
    premiumAltBtn: '👑 Premium / Pro Versions',
    priceAlternativesLabel: 'Price-Tier Alternatives',
    markFulfilledBtn: '✅ Offer Found',
    fulfilledStatus: 'Fulfilled',
    pendingStatus: 'Pending',
    newsletterTitle:
      '📬 Never Miss a Genius Find — Subscribe for Free to Get Handpicked Daily-Life Gadgets, Honest Reviews & Best Deals Sent Straight to Your Inbox!',
    newsletterSubtitle:
      'One concise digest whenever we uncover a standout daily-life gadget—complete with honest drawbacks, setup notes, and the lowest verified price.',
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
    expertConsensusTitle: 'Expert Review Consensus',
    expertConsensusShort: 'Expert Review Consensus',
    expertSourceLink: 'Read Lab Source',
  },
  ar: {
    brand: 'نوفا بيكس',
    heroValueProp:
      'شعارنا الشفافية والصدق... نبحث، نحلل، نقارن، ونكشف العيوب لتقرر وتشتري الأفضل.',
    heroTransparencyNote:
      'شعارنا الشفافية والصدق — نقوم بكل البحث والمقارنة نيابةً عنك، وعليك فقط اختيار ما يناسبك. نحن لسنا الوحيدين، ولكننا نتميز عن غيرنا بالتعامل بشفافية مطلقة، وتبسيط الأمور، وتقديم الحلول الذكية بأسهل طريقة؛ وعلى عكس المواقع التي تعرض الإيجابيات فقط، نكشف لك هنا بصدق أي عيوب محتملة، ونشرح طريقة التشغيل، ونوضح لك التفاصيل المهمة التي لم تنبهك إليها الشركة المصنعة.',
    heroKicker: 'مقارنة الأسعار العالمية والترشيح الذكي',
    heroCards: {
      compareTitle: 'مقارنة شاملة وتوفير الوقت',
      compareBody:
        'نقوم بكل البحث والمقارنة بين أشهر المتاجر العالمية نيابةً عنك، وعليك فقط اختيار ما يناسبك بأفضل سعر.',
      exposeTitle: 'كشف العيوب والتفاصيل الدقيقة',
      exposePrefix:
        'على عكس المواقع التي تعرض الإيجابيات فقط، نكشف بصدق أي عيوب محتملة، ونشرح طريقة التشغيل، ونوضح ',
      exposeHighlight: 'التفاصيل الدقيقة التي قد لا ينتبه لها الشخص العادي',
      exposeSuffix: '.',
      smartTitle: 'حلول ذكية مبسطة',
      smartBody:
        'نحن لسنا الوحيدين، ولكننا نتميز بالشفافية المطلقة، وتبسيط الأمور، وتقديم الحلول الذكية التي يتمناها أي شخص بأسهل طريقة.',
    },
    productOfDayTitle: 'منتج اليوم',
    trendingTitle: 'تريند الأسبوع الساخن',
    trendingTopPicksTitle: '🔥 المنتجات الرائجة والمختارة',
    showInTrendingLabel: 'عرض في قسم الترند (Show in Trending)',
    allFilterShort: 'الكل',
    dealEndsIn: 'ينتهي العرض خلال',
    hours: 'س',
    mins: 'د',
    secs: 'ث',
    editorsChoice: 'اختيار المحررين',
    trendingTag: 'تريند ساخن',
    bestPriceBadge: '🏆 أفضل سعر',
    comparePrices: 'مقارنة الأسعار العالمية',
    priceDisclaimer:
      'الأسعار تقريبية وقد تختلف حسب العروض اليومية للمتجر — اضغط للتحقق من السعر النهائي',
    fullReview: 'المراجعة الكاملة ومقارنة المتاجر',
    buyBestNow: 'اشترِ بأفضل سعر',
    buyAtStore: 'شراء الآن',
    pinShare: 'حفظ / مشاركة',
    copied: 'تم نسخ الرابط',
    sharePinterest: 'حفظ على Pinterest',
    shareWhatsapp: 'مشاركة عبر واتساب',
    copyLink: 'نسخ رابط المنتج',
    allCategories: 'كل الترشيحات',
    wishlistFilter: 'المفضلة',
    searchPlaceholder: 'ابحث في المنزل الذكي، المطبخ، الحدائق، السفر أو المتجر...',
    sortFeatured: 'الأكثر تميزاً',
    sortRating: 'الأعلى تقييماً',
    sortPriceAsc: 'أفضل سعر: من الأقل',
    sortPriceDesc: 'أفضل سعر: من الأعلى',
    resultsCount: 'منتجات مختارة',
    noResultsTitle: 'لم يتم العثور على منتجات مطابقة',
    noResultsDesc: 'جرّب كلمة بحث أخرى أو قم بإلغاء تصفية المفضلة والأقسام.',
    clearFilters: 'إعادة ضبط البحث',
    watchVideo: 'فيديو المعاينة',
    viewPhoto: 'عرض الصورة',
    reviews: 'تقييم',
    savePercent: 'وفر',
    whyWePicked: 'لماذا اخترناه؟',
    prosLabel: 'المميزات',
    consLabel: 'عيوب وتنبيهات غير موضحة من المصدر',
    setupGuideLabel: 'طريقة التشغيل والاستخدام الصحيح',
    globalStoreComparison: 'جدول مقارنة الأسعار بين المتاجر العالمية',
    lowestVerified: 'أقل سعر موثوق بين المتاجر العالمية',
    editorialTitle: 'جودة مختبرة بعناية مع مقارنة شفافة للأسعار عالمياً',
    editorialBody:
      'كل منتج في نوفا بيكس يخضع لمراجعة دقيقة مع مقارنة مباشرة لأسعاره عبر متاجر البيع الفردي العالمية Amazon و eBay و AliExpress و Temu و Walmart لتمييز أقل سعر تلقائياً.',
    aboutUs: 'من نحن',
    privacyPolicy: 'سياسة الخصوصية',
    disclosureTitle: 'إفصاح التسويق بالعمولة',
    disclosureBody:
      'منصة نوفا بيكس مدعومة من القرّاء. عند شرائك عبر الروابط الموجودة في موقعنا، قد نحصل على عمولة تسويق بالعمولة دون أي تكلفة إضافية عليك.',
    aboutBody:
      'نوفا بيكس منصة عالمية مستقلة للترشيح الذكي ومقارنة الأسعار بشفافية كاملة، تهدف إلى توفير وقت وجهد المتسوقين عبر فحص جودة المنتجات ومقارنة أسعار البيع الفردي الحقيقية بين أشهر 5 متاجر عالمية في مكان واحد.',
    privacyBody:
      'تحترم منصة نوفا بيكس خصوصيتك؛ يتم حفظ قائمة المفضلة وتفضيلات اللغة والعملة محلياً على جهازك فقط. روابط الشراء توجهك لمتاجر البيع الفردي العالمية الشريكة مع معرف الإحالة دون بيع أو مشاركة أي بيانات شخصية.',
    copyright: '© 2026 نوفا بيكس — NovaPicks. منصة مقارنة الأسعار والترشيح الذكي.',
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
    seoTab: 'الـ SEO وخريطة الموقع',
    logout: 'قفل',
    close: 'إغلاق',
    conciergeTitle:
      '🎯 اطلب أي منتج تريده — سجّل مجاناً وسنقوم نيابة عنك بالبحث في جميع المتاجر العالمية وجلب أرخص سعر وأفضل عرض لك!',
    conciergeSubtitle:
      'سجّل مجاناً واكتب اسم المنتج وميزانيتك، وسيبحث فريقنا في Amazon و eBay و AliExpress و Temu و Walmart ليوفر لك أقل سعر موثوق.',
    conciergeNameLabel: 'الاسم الكامل',
    conciergeEmailLabel: 'البريد الإلكتروني (تسجيل مجاني)',
    conciergeProductLabel: 'اسم المنتج أو مواصفاته',
    conciergeBudgetLabel: 'الميزانية التقريبية ($ دولار)',
    conciergeSubmitBtn: 'سجّل مجاناً واطلب العرض',
    conciergeSuccessTitle: 'تم استلام طلبك وتسجيلك مجاناً!',
    conciergeSuccessBody:
      'سيقوم فريقنا بمقارنة الأسعار عبر المتاجر العالمية، وعند العثور على أفضل عرض سيظهر فوراً في قسم عروض تم توفيرها بطلب الزوار.',
    fulfilledDealsTitle: 'عروض تم توفيرها بطلب الزوار',
    fulfilledDealsSubtitle: 'أحدث المنتجات التي جلبنا لها أرخص سعر عالمي بناءً على طلبات المتسوقين',
    requestedBy: 'بطلب من',
    targetBudget: 'الميزانية',
    foundBestPrice: 'أفضل سعر تم جلبه',
    cheaperAltBtn: '💸 بدائل أرخص مشابهة',
    premiumAltBtn: '👑 نسخ احترافية أعلى',
    priceAlternativesLabel: 'بدائل الفئة السعرية',
    markFulfilledBtn: '✅ تم جلب العرض',
    fulfilledStatus: 'تم الجلب',
    pendingStatus: 'قيد البحث',
    newsletterTitle:
      '📬 لا تفوّت أي منتج ذكي يستحق الاقتناء — سجّل بريدك الإلكتروني مجاناً ليصلك كل جديد ومفيد لحياتك اليومية مع ملخص المميزات وأفضل الأسعار!',
    newsletterSubtitle:
      'رسالة مختصرة ومفيدة فقط عند ترشيح منتج عملي مميز لحياتك اليومية — مع العيوب الصريحة وطريقة التشغيل وأفضل سعر موثوق.',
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
    expertConsensusTitle: 'تقييم الخبراء ومختبرات الفحص العالمية',
    expertConsensusShort: 'تقييم الخبراء ومختبرات الفحص العالمية',
    expertSourceLink: 'عرض تقرير المختبر',
  },
};
