/**
 * Colour swatches for the store's colour variants.
 *
 * Variants are stored as a name only (`product_variants.name`, e.g. «بيج»), so
 * the browser has to know what colour that name refers to. This is a lookup
 * table rather than a database column on purpose: the seller adds colours from
 * the dashboard without touching the schema, and a name that is not listed here
 * simply renders without a dot instead of breaking.
 *
 * To add a colour, add its Arabic name (with or without the leading «ال») and
 * the hex value the swatch should use.
 */

/** Diacritics and the Arabic letter variants that spellings disagree on. */
function normalise(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '') // harakat, dagger alef, tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/^ال/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const SWATCHES: Record<string, string> = {
  // Neutrals
  بيج: '#d9c3a5',
  جملي: '#b98a5e',
  كريمي: '#f0e4d0',
  'اوف وايت': '#f3ede3',
  ابيض: '#fafaf7',
  اسود: '#1c1b19',
  فحمي: '#3a3a3a',
  رمادي: '#8e8b86',
  ترابي: '#a98a6b',
  نيود: '#e0c3b4',

  // Blues
  كحلي: '#1f2a44',
  ازرق: '#2f5d8a',
  سماوي: '#7fb2d9',
  بترولي: '#1f4e5a',
  تيركواز: '#3fa9a0',
  تركواز: '#3fa9a0',
  فيروزي: '#5fb3a8',

  // Greens
  اخضر: '#4f7a46',
  زيتي: '#6b6b3a',
  اوليف: '#7a7a46',

  // Reds and pinks
  احمر: '#a32a2a',
  نبيتي: '#6e1f2e',
  خمري: '#5a1b2a',
  بورجندي: '#6a1f33',
  وردي: '#e3a0ae',
  بمبي: '#e58fa0',
  'روز جولد': '#c08a78',

  // Purples
  موف: '#8e6ba8',
  بنفسجي: '#7a5aa0',
  لافندر: '#c3b4da',

  // Browns and metals
  بني: '#6b4a32',
  شوكولاتي: '#4a2e1e',
  كاراميل: '#c08a46',
  ذهبي: '#c6a15b',
  فضي: '#c7c7c7',
  نحاسي: '#a9714b',

  // Warm accents
  برتقالي: '#d97a34',
  اصفر: '#e3c24a',
  خردلي: '#c9a227',
};

const ENTRIES = Object.entries(SWATCHES).map(([key, value]) => [normalise(key), value] as const);

/**
 * The swatch colour for a variant name, or `null` when the name is unknown.
 *
 * An exact match wins; otherwise the longest listed colour contained in the
 * name is used, so «أحمر غامق» still finds «أحمر» and «بيج فاتح» finds «بيج».
 */
export function colourSwatch(name: string): string | null {
  const key = normalise(name);
  if (!key) {
    return null;
  }

  const exact = ENTRIES.find(([candidate]) => candidate === key);
  if (exact) {
    return exact[1];
  }

  const contained = ENTRIES.filter(([candidate]) => key.includes(candidate)).sort(
    (a, b) => b[0].length - a[0].length,
  );
  return contained[0]?.[1] ?? null;
}
