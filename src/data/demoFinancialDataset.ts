import type { RawRow } from '../types/data';

/**
 * Deterministic seeded PRNG (Mulberry32) so the optional demonstration dataset
 * is completely reproducible across sessions and mathematically self-consistent.
 *
 * IMPORTANT: This is an OPTIONAL DEMONSTRATION DATASET structured to match the
 * exact 16-column schema of the official Microsoft Financial Sample Dataset
 * (https://learn.microsoft.com/en-us/power-bi/create-reports/sample-financial-download).
 * It is always clearly labelled as an illustrative demonstration dataset until the
 * user uploads the official Microsoft Financial Sample (.xlsx or .csv) file.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEGMENTS = [
  { name: 'Government', salePrice: 350, cogsRatio: 0.71, unitScale: 1.15 },
  { name: 'Midmarket', salePrice: 15, cogsRatio: 0.67, unitScale: 1.05 },
  { name: 'Channel Partners', salePrice: 12, cogsRatio: 0.25, unitScale: 0.95 },
  { name: 'Enterprise', salePrice: 125, cogsRatio: 0.96, unitScale: 1.1 },
  { name: 'Small Business', salePrice: 300, cogsRatio: 0.83, unitScale: 0.85 },
];

const COUNTRIES = [
  { name: 'United States of America', weight: 1.18 },
  { name: 'Canada', weight: 1.06 },
  { name: 'France', weight: 1.04 },
  { name: 'Germany', weight: 1.01 },
  { name: 'Mexico', weight: 0.9 },
];

const PRODUCTS = [
  { name: 'Paseo', mfgPrice: 10, weight: 1.38 },
  { name: 'VTT', mfgPrice: 250, weight: 1.04 },
  { name: 'Velo', mfgPrice: 120, weight: 0.98 },
  { name: 'Amarilla', mfgPrice: 260, weight: 0.96 },
  { name: 'Montana', mfgPrice: 5, weight: 0.88 },
  { name: 'Carretera', mfgPrice: 3, weight: 0.82 },
];

const DISCOUNT_BANDS = [
  { name: 'None', minRate: 0, maxRate: 0 },
  { name: 'Low', minRate: 0.01, maxRate: 0.04 },
  { name: 'Medium', minRate: 0.05, maxRate: 0.09 },
  { name: 'High', minRate: 0.1, maxRate: 0.15 },
];

const MONTHS = [
  { num: 9, name: 'September', year: 2013, seasonal: 0.95 },
  { num: 10, name: 'October', year: 2013, seasonal: 1.14 },
  { num: 11, name: 'November', year: 2013, seasonal: 1.04 },
  { num: 12, name: 'December', year: 2013, seasonal: 1.18 },
  { num: 1, name: 'January', year: 2014, seasonal: 0.86 },
  { num: 2, name: 'February', year: 2014, seasonal: 0.92 },
  { num: 3, name: 'March', year: 2014, seasonal: 0.88 },
  { num: 4, name: 'April', year: 2014, seasonal: 0.96 },
  { num: 5, name: 'May', year: 2014, seasonal: 0.94 },
  { num: 6, name: 'June', year: 2014, seasonal: 1.12 },
  { num: 7, name: 'July', year: 2014, seasonal: 1.02 },
  { num: 8, name: 'August', year: 2014, seasonal: 0.89 },
  { num: 9, name: 'September', year: 2014, seasonal: 0.98 },
  { num: 10, name: 'October', year: 2014, seasonal: 1.24 },
  { num: 11, name: 'November', year: 2014, seasonal: 1.08 },
  { num: 12, name: 'December', year: 2014, seasonal: 1.22 },
];

export function generateDemoFinancialRows(): RawRow[] {
  const rand = mulberry32(20260419);
  const rows: RawRow[] = [];
  const totalRows = 700;

  for (let i = 0; i < totalRows; i++) {
    const segment = SEGMENTS[Math.floor(rand() * SEGMENTS.length)];
    const country = COUNTRIES[Math.floor(rand() * COUNTRIES.length)];

    // Slightly favor Paseo as in typical product distributions
    const prodRoll = rand();
    const product =
      prodRoll < 0.27
        ? PRODUCTS[0]
        : PRODUCTS[1 + Math.floor(rand() * (PRODUCTS.length - 1))];

    // Discount band distribution (None ~10%, Low ~24%, Medium ~33%, High ~33%)
    const bandRoll = rand();
    const band =
      bandRoll < 0.1
        ? DISCOUNT_BANDS[0]
        : bandRoll < 0.34
          ? DISCOUNT_BANDS[1]
          : bandRoll < 0.67
            ? DISCOUNT_BANDS[2]
            : DISCOUNT_BANDS[3];

    const month = MONTHS[i % MONTHS.length];

    // Segment price variations (Government also sells at $20 & $7 tiers in the schema)
    let salePrice = segment.salePrice;
    if (segment.name === 'Government') {
      const tier = rand();
      if (tier < 0.32) salePrice = 7;
      else if (tier < 0.62) salePrice = 20;
      else salePrice = 350;
    }

    const baseUnits = 320 + rand() * 2450;
    const unitsSold = Math.round(
      baseUnits * segment.unitScale * country.weight * product.weight * month.seasonal * 0.85
    );

    const grossSales = Number((unitsSold * salePrice).toFixed(2));
    const discountRate =
      band.minRate + rand() * (band.maxRate - band.minRate);
    const discounts = Number((grossSales * discountRate).toFixed(2));
    const sales = Number((grossSales - discounts).toFixed(2));

    // COGS depends on segment tier + slight product variation
    let unitCogs = salePrice * segment.cogsRatio;
    if (segment.name === 'Government' && salePrice === 7) unitCogs = 5;
    if (segment.name === 'Government' && salePrice === 20) unitCogs = 10;
    if (segment.name === 'Government' && salePrice === 350) unitCogs = 260;
    if (segment.name === 'Enterprise') unitCogs = 120;
    if (segment.name === 'Small Business') unitCogs = 250;
    if (segment.name === 'Midmarket') unitCogs = 10;
    if (segment.name === 'Channel Partners') unitCogs = 3;

    const cogs = Number((unitsSold * unitCogs).toFixed(2));
    const profit = Number((sales - cogs).toFixed(2));

    const monthStr = String(month.num).padStart(2, '0');
    const dateIso = `${month.year}-${monthStr}-01`;

    rows.push({
      Segment: segment.name,
      Country: country.name,
      Product: product.name,
      'Discount Band': band.name,
      'Units Sold': unitsSold,
      'Manufacturing Price': product.mfgPrice,
      'Sale Price': salePrice,
      'Gross Sales': grossSales,
      Discounts: discounts,
      Sales: sales,
      COGS: cogs,
      Profit: profit,
      Date: dateIso,
      'Month Number': month.num,
      'Month Name': month.name,
      Year: month.year,
    });
  }

  return rows;
}
