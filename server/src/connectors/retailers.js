// Retailer registry. To add a supermarket: add an entry here (and its brand
// colours in shared/src/pricing.js RETAILERS). Nothing else changes.
//
// Origins/paths are CANDIDATES: `probe()` verifies them against the live site
// and records which one works. Override with env vars, e.g.
//   CARREFOUR_ORIGIN=https://www.carrefour.tn
//   MG_SEARCH_PATH=/recherche?s={q}

import { CatalogueConnector } from './connector.js';

const COMMON_SEARCH_PATHS = [
  '/catalogsearch/result/?q={q}',            // Magento 2
  '/recherche?controller=search&s={q}',     // PrestaShop
  '/?s={q}&post_type=product',              // WooCommerce
  '/search?q={q}',                          // Shopify & custom
];

export const RETAILER_CONFIGS = [
  {
    id: 'carrefour',
    name: 'Carrefour Tunisie',
    origins: ['https://www.carrefour.tn'],
    strategies: ['magento-graphql', 'html-search'],
    searchPaths: ['/default/catalogsearch/result/?q={q}', ...COMMON_SEARCH_PATHS],
    looseCategories: /fruits|l[ée]gumes|boucherie|poissonnerie|volaille/i,
    notes: { fr: 'Carrefour Tunisie propose une boutique en ligne avec prix sur carrefour.tn.', ar: 'كارفور تونس عندها متجر إلكتروني بالأسوام في carrefour.tn.' },
  },
  {
    id: 'mg',
    name: 'MG (Magasin Général)',
    origins: ['https://www.mg.tn', 'https://mg.tn'],
    strategies: ['woo-store-api', 'magento-graphql', 'html-search'],
    searchPaths: COMMON_SEARCH_PATHS,
    looseCategories: /fruits|l[ée]gumes|boucherie|poissonnerie/i,
    notes: { fr: 'MG publie ses promotions sur son site et l\'app « My MG » ; un catalogue public avec prix n\'a pas pu être confirmé.', ar: 'MG تنشر البروموهات في السيت وفي تطبيقة «My MG»؛ ما نجمناش نتأكدو من كاتالوڨ عمومي بالأسوام.' },
  },
  {
    id: 'aziza',
    name: 'Aziza',
    origins: ['https://www.aziza.tn', 'https://aziza.tn'],
    strategies: ['woo-store-api', 'magento-graphql', 'html-search'],
    searchPaths: COMMON_SEARCH_PATHS,
    looseCategories: /fruits|l[ée]gumes/i,
    notes: { fr: 'Aziza (hard-discount) : aucun catalogue officiel en ligne avec prix confirmé. Les dépliants promo peuvent être importés.', ar: 'عزيزة: ما فماش كاتالوڨ رسمي بالأسوام على الإنترنت متأكدين منو. البروموهات المطبوعة تنجم تتزاد يدويًا.' },
  },
];

export const connectors = Object.fromEntries(RETAILER_CONFIGS.map((c) => [c.id, new CatalogueConnector(c)]));
