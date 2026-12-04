import type { MeasurementSystem, RecipeDisplayUnits, UnitCategory } from '../types';

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentEpochDay(): number {
  return Math.floor(Date.now() / 86_400_000);
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    const dt = new Date(Date.now() + days * 86_400_000);
    return dt.toISOString().slice(0, 10);
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  return dt.toISOString().slice(0, 10);
}

export function daysBetweenDates(startIso: string, endIso: string): number | null {
  if (!startIso || !endIso) return null;
  const s = startIso.trim().split('-').map(Number);
  const e = endIso.trim().split('-').map(Number);
  if (s.length !== 3 || e.length !== 3 || s.some(Number.isNaN) || e.some(Number.isNaN)) {
    return null;
  }
  const startUtc = Date.UTC(s[0], s[1] - 1, s[2]);
  const endUtc = Date.UTC(e[0], e[1] - 1, e[2]);
  return Math.round((endUtc - startUtc) / 86_400_000);
}

export function formatExpiryCallout(todayIso: string, expiryIso: string): string {
  if (!expiryIso) return 'No expiry set';
  const diff = daysBetweenDates(todayIso, expiryIso);
  if (diff === null) return expiryIso;
  if (diff < 0) return `Expired ${Math.abs(diff)}d ago`;
  if (diff === 0) return 'Expires Today';
  if (diff === 1) return 'Expires Tomorrow';
  if (diff <= 3) return `Expires in ${diff}d`;
  return `Exp ${expiryIso}`;
}

export function formatPriceCents(cents: number, currencySymbol = '$'): string {
  const sym = currencySymbol || '$';
  const val = (cents / 100).toFixed(2);
  return cents < 0 ? `-${sym}${Math.abs(cents / 100).toFixed(2)}` : `${sym}${val}`;
}

export function formatQuantity(qty: number): string {
  if (Math.abs(qty - Math.round(qty)) < 0.01) {
    return String(Math.round(qty));
  }
  const whole = Math.floor(qty);
  const frac = qty - whole;
  const fractions: Array<[number, string]> = [
    [0.25, '1/4'],
    [0.33, '1/3'],
    [0.5, '1/2'],
    [0.67, '2/3'],
    [0.75, '3/4'],
  ];
  for (const [val, label] of fractions) {
    if (Math.abs(frac - val) < 0.04) {
      return whole > 0 ? `${whole} ${label}` : label;
    }
  }
  return Number(qty.toFixed(2)).toString();
}

const CULINARY_DENSITIES_G_PER_ML: Array<[string, number]> = [
  ['flour', 0.53],
  ['sugar', 0.85],
  ['butter', 0.96],
  ['honey', 1.42],
  ['milk', 1.03],
  ['cream', 0.99],
  ['oil', 0.92],
  ['rice', 0.85],
  ['oats', 0.42],
  ['cocoa', 0.48],
  ['salt', 1.2],
  ['cheese', 0.48],
];

function densityForIngredient(name: string): number {
  const lower = name.toLowerCase();
  for (const [key, density] of CULINARY_DENSITIES_G_PER_ML) {
    if (lower.includes(key)) return density;
  }
  return 0.95;
}

const VOLUME_TO_ML: Record<string, number> = {
  ml: 1,
  milliliter: 1,
  milliliters: 1,
  l: 1000,
  liter: 1000,
  liters: 1000,
  tsp: 4.929,
  teaspoon: 4.929,
  teaspoons: 4.929,
  tbsp: 14.787,
  tablespoon: 14.787,
  tablespoons: 14.787,
  'fl oz': 29.574,
  cup: 236.588,
  cups: 236.588,
  pt: 473.176,
  pint: 473.176,
  qt: 946.353,
  quart: 946.353,
  gal: 3785.41,
  gallon: 3785.41,
};

const WEIGHT_TO_G: Record<string, number> = {
  g: 1,
  gram: 1,
  grams: 1,
  kg: 1000,
  kilogram: 1000,
  kilograms: 1000,
  oz: 28.3495,
  ounce: 28.3495,
  ounces: 28.3495,
  lb: 453.592,
  lbs: 453.592,
  pound: 453.592,
  pounds: 453.592,
};

export function convertIngredientDisplay(
  amount: number,
  unit: string,
  ingredientName: string,
  measurementSystem: MeasurementSystem,
  recipeDisplayUnits: RecipeDisplayUnits
): { amount: number; unit: string } {
  const lowerUnit = unit.trim().toLowerCase();
  const effectiveMode =
    recipeDisplayUnits === 'SYSTEM_DEFAULT'
      ? measurementSystem === 'METRIC'
        ? 'METRIC_WEIGHT'
        : 'US_CUPS_SPOONS'
      : recipeDisplayUnits;

  if (effectiveMode === 'BAKERS_GRAMS') {
    if (WEIGHT_TO_G[lowerUnit]) {
      const g = amount * WEIGHT_TO_G[lowerUnit];
      return g >= 1000 ? { amount: g / 1000, unit: 'kg' } : { amount: Math.round(g), unit: 'g' };
    }
    if (VOLUME_TO_ML[lowerUnit]) {
      const ml = amount * VOLUME_TO_ML[lowerUnit];
      const grams = Math.round(ml * densityForIngredient(ingredientName));
      return { amount: grams, unit: 'g' };
    }
  }

  if (effectiveMode === 'METRIC_WEIGHT') {
    if (WEIGHT_TO_G[lowerUnit]) {
      const g = amount * WEIGHT_TO_G[lowerUnit];
      return g >= 1000 ? { amount: Number((g / 1000).toFixed(2)), unit: 'kg' } : { amount: Math.round(g), unit: 'g' };
    }
    if (VOLUME_TO_ML[lowerUnit]) {
      const ml = amount * VOLUME_TO_ML[lowerUnit];
      return ml >= 1000 ? { amount: Number((ml / 1000).toFixed(2)), unit: 'L' } : { amount: Math.round(ml), unit: 'ml' };
    }
  }

  if (effectiveMode === 'US_CUPS_SPOONS') {
    if (lowerUnit === 'g' || lowerUnit === 'gram' || lowerUnit === 'grams') {
      const oz = amount / 28.3495;
      return oz >= 16 ? { amount: Number((oz / 16).toFixed(2)), unit: 'lbs' } : { amount: Number(oz.toFixed(1)), unit: 'oz' };
    }
    if (lowerUnit === 'kg') {
      return { amount: Number((amount * 2.20462).toFixed(2)), unit: 'lbs' };
    }
    if (lowerUnit === 'ml') {
      if (amount >= 230) return { amount: Number((amount / 236.588).toFixed(2)), unit: 'cups' };
      if (amount >= 14) return { amount: Number((amount / 14.787).toFixed(1)), unit: 'tbsp' };
      return { amount: Number((amount / 4.929).toFixed(1)), unit: 'tsp' };
    }
  }

  if (effectiveMode === 'UK_IMPERIAL') {
    if (lowerUnit === 'cup' || lowerUnit === 'cups') {
      return { amount: Math.round(amount * 284.131), unit: 'ml' };
    }
    if (lowerUnit === 'lb' || lowerUnit === 'lbs') {
      return { amount: Math.round(amount * 453.592), unit: 'g' };
    }
  }

  return { amount, unit };
}

export const UNIT_DEFINITIONS: Record<
  UnitCategory,
  Array<{ code: string; label: string; toBase: (v: number) => number; fromBase: (v: number) => number }>
> = {
  WEIGHT: [
    { code: 'g', label: 'Grams (g)', toBase: (v) => v, fromBase: (v) => v },
    { code: 'kg', label: 'Kilograms (kg)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
    { code: 'oz', label: 'Ounces (oz)', toBase: (v) => v * 28.3495, fromBase: (v) => v / 28.3495 },
    { code: 'lbs', label: 'Pounds (lbs)', toBase: (v) => v * 453.592, fromBase: (v) => v / 453.592 },
  ],
  VOLUME: [
    { code: 'ml', label: 'Milliliters (ml)', toBase: (v) => v, fromBase: (v) => v },
    { code: 'L', label: 'Liters (L)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
    { code: 'cup', label: 'US Cups', toBase: (v) => v * 236.588, fromBase: (v) => v / 236.588 },
    { code: 'fl oz', label: 'Fluid Ounces (fl oz)', toBase: (v) => v * 29.5735, fromBase: (v) => v / 29.5735 },
    { code: 'gal', label: 'US Gallons', toBase: (v) => v * 3785.41, fromBase: (v) => v / 3785.41 },
  ],
  SMALL_MEASURE: [
    { code: 'tsp', label: 'Teaspoons (tsp)', toBase: (v) => v * 4.92892, fromBase: (v) => v / 4.92892 },
    { code: 'tbsp', label: 'Tablespoons (tbsp)', toBase: (v) => v * 14.7868, fromBase: (v) => v / 14.7868 },
    { code: 'ml', label: 'Milliliters (ml)', toBase: (v) => v, fromBase: (v) => v },
    { code: 'cup', label: 'US Cups', toBase: (v) => v * 236.588, fromBase: (v) => v / 236.588 },
  ],
  TEMPERATURE: [
    { code: 'F', label: 'Fahrenheit (°F)', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (c) => (c * 9) / 5 + 32 },
    { code: 'C', label: 'Celsius (°C)', toBase: (v) => v, fromBase: (c) => c },
    { code: 'Gas', label: 'Gas Mark', toBase: (v) => 135 + (v - 1) * 14, fromBase: (c) => (c - 135) / 14 + 1 },
  ],
  DISTANCE: [
    { code: 'in', label: 'Inches (in)', toBase: (v) => v * 2.54, fromBase: (v) => v / 2.54 },
    { code: 'cm', label: 'Centimeters (cm)', toBase: (v) => v, fromBase: (v) => v },
    { code: 'mm', label: 'Millimeters (mm)', toBase: (v) => v / 10, fromBase: (v) => v * 10 },
  ],
};

export function convertUnitValue(
  value: number,
  category: UnitCategory,
  fromCode: string,
  toCode: string
): number {
  const defs = UNIT_DEFINITIONS[category];
  const from = defs.find((d) => d.code === fromCode);
  const to = defs.find((d) => d.code === toCode);
  if (!from || !to) return value;
  const base = from.toBase(value);
  return to.fromBase(base);
}
