/**
 * Whether this site shows its prices. The live site hides them while the blueprint prices are reviewed and the
 * development site keeps them (meeting 17.12.26, point 16): set NEXT_PUBLIC_PRICING_PAGE=hidden where they
 * must not show. Prices then also leave the home page, the menus and the sitemap; /pricing answers 404.
 */
export const pricingVisible = process.env.NEXT_PUBLIC_PRICING_PAGE !== 'hidden';
