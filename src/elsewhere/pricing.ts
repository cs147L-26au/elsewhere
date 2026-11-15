
export type BudgetTier = 1 | 2 | 3 | 4;

export type BudgetInterest =
  | 'food'
  | 'activities'
  | 'outdoors'
  | 'arts'
  | 'wellness';

export type BudgetPreferences = Record<BudgetInterest, BudgetTier>;
// THIS SHOULD MAKE IT EASY TO LINK TO GOOGLE MAPS API
export type GooglePriceLevel =
  | 'PRICE_LEVEL_FREE'
  | 'PRICE_LEVEL_INEXPENSIVE'
  | 'PRICE_LEVEL_MODERATE'
  | 'PRICE_LEVEL_EXPENSIVE'
  | 'PRICE_LEVEL_VERY_EXPENSIVE'
  | 'PRICE_LEVEL_UNSPECIFIED';

// Zero means free. Null means Google didn't provide pricing.
export type PlacePriceTier = 0 | BudgetTier | null;

export const DEFAULT_BUDGET_PREFS: BudgetPreferences = {
  food: 2,
  activities: 2,
  outdoors: 1,
  arts: 2,
  wellness: 1,
};

export const PRICE_LABELS = [
  '$',
  '$$',
  '$$$',
  '$$$$',
] as const;

export const PRICE_DESCRIPTIONS = [
    'Up to $10 per person',
    '$11–30 per person',
    '$31–60 per person',
    '$60+ per person',
  ] as const;

export function googlePriceToTier(
  level: GooglePriceLevel | null | undefined
): PlacePriceTier {
  switch (level) {
    case 'PRICE_LEVEL_FREE':
      return 0;
    case 'PRICE_LEVEL_INEXPENSIVE':
      return 1;
    case 'PRICE_LEVEL_MODERATE':
      return 2;
    case 'PRICE_LEVEL_EXPENSIVE':
      return 3;
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
      return 4;
    default:
      return null;
  }
}

// Converts existing demo prices into the same numeric format.
export function demoPriceToTier(
  price: 'Free' | '$' | '$$'
): PlacePriceTier {
  switch (price) {
    case 'Free':
      return 0;
    case '$':
      return 1;
    case '$$':
      return 2;
  }
}

// True = within budget
// False = known to be too expensive
// Null = no price data available
export function priceFitsBudget(
  placePrice: PlacePriceTier,
  userBudget: BudgetTier
): boolean | null {
  if (placePrice === null) return null;
  return placePrice <= userBudget;
}
