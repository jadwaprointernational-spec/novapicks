import {
  CURRENCY_RATES,
  type Currency,
  type Language,
  type Product,
  type StoreOffer,
} from '../types/store.ts';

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
  return [...offers].sort((a, b) => a.priceUsd - b.priceUsd);
}

export function getBestStoreOffer(product: Product): StoreOffer {
  return getSortedStoreOffers(product)[0];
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
            ? 'منصة نوفا بيكس العالمية لمقارنة الأسعار وترشيح أفضل المنتجات الذكية.'
            : 'NovaPicks global price comparison and independent smart product curation.',
      },
      {
        '@type': 'ItemList',
        name: 'NovaPicks Curated Products',
        itemListElement: products.map((product, index) => {
          const offers = getSortedStoreOffers(product);
          const best = offers[0];
          const highest = offers[offers.length - 1];
          return {
            '@type': 'ListItem',
            position: index + 1,
            item: {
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
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: product.rating.toFixed(1),
                reviewCount: product.reviewCount,
              },
              offers: {
                '@type': 'AggregateOffer',
                priceCurrency: 'USD',
                lowPrice: best.priceUsd.toFixed(2),
                highPrice: highest.priceUsd.toFixed(2),
                offerCount: offers.length,
                offers: offers.map((o) => ({
                  '@type': 'Offer',
                  seller: { '@type': 'Organization', name: o.storeName },
                  priceCurrency: 'USD',
                  price: o.priceUsd.toFixed(2),
                  availability: 'https://schema.org/InStock',
                  url: o.affiliateUrl,
                })),
              },
            },
          };
        }),
      },
    ],
  };
}
