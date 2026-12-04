export type SpaceWorkspace =
  | 'KITCHEN'
  | 'CHORES'
  | 'WARDROBE'
  | 'BODY_CARE'
  | 'LIBRARY_GROWTH';

export const SPACE_WORKSPACE_META: Record<
  SpaceWorkspace,
  { title: string; subtitle: string; badge: string }
> = {
  KITCHEN: {
    title: 'Kitchen & Meals',
    subtitle: 'Meals, Recipes & Pantry',
    badge: 'Kitchen',
  },
  CHORES: {
    title: 'Home Chores',
    subtitle: 'Tasks, Supplies & Rewards',
    badge: 'Chores',
  },
  WARDROBE: {
    title: 'Wardrobe',
    subtitle: 'Closet, Outfits & Laundry',
    badge: 'Wardrobe',
  },
  BODY_CARE: {
    title: 'Body Care',
    subtitle: 'Routines, Shelf & Refills',
    badge: 'Body Care',
  },
  LIBRARY_GROWTH: {
    title: 'Library & Growth',
    subtitle: 'Books, Focus & Goals',
    badge: 'Library',
  },
};

export type AppMoodTheme =
  | 'ROYAL_INDIGO_GLASS'
  | 'BOTANICAL_SANCTUARY'
  | 'COASTAL_TIDE'
  | 'WARM_TERRACOTTA'
  | 'SOFT_LAVENDER'
  | 'ROAST_ESPRESSO';

export const APP_MOOD_THEMES: Record<
  AppMoodTheme,
  { title: string; subtitle: string; swatchHex: string; accentHex: string }
> = {
  ROYAL_INDIGO_GLASS: {
    title: 'Royal Indigo Glass',
    subtitle: 'Luminous frosted sky canvas & cobalt sanctuary sidebar',
    swatchHex: '#4A66F5',
    accentHex: '#6077EE',
  },
  BOTANICAL_SANCTUARY: {
    title: 'Botanical Sanctuary',
    subtitle: 'Warm linen canvas, deep evergreen, & golden honey',
    swatchHex: '#1C3531',
    accentHex: '#9C6312',
  },
  COASTAL_TIDE: {
    title: 'Coastal Tide',
    subtitle: 'Seafoam porcelain, deep harbor teal, & coastal driftwood',
    swatchHex: '#1B3A4B',
    accentHex: '#B87E2A',
  },
  WARM_TERRACOTTA: {
    title: 'Warm Terracotta',
    subtitle: 'Alabaster clay, Tuscan terracotta, & roasted ochre',
    swatchHex: '#8E3B2E',
    accentHex: '#B86B1B',
  },
  SOFT_LAVENDER: {
    title: 'Soft Lavender',
    subtitle: 'Twilight silk, deep iris violet, & champagne dusk',
    swatchHex: '#4B3B6B',
    accentHex: '#A67C46',
  },
  ROAST_ESPRESSO: {
    title: 'Roast Espresso',
    subtitle: 'Creamstone parchment, dark cacao bean, & antique brass',
    swatchHex: '#3A2922',
    accentHex: '#9B6B2F',
  },
};

export type ThemeModePreference = 'SYSTEM' | 'LIGHT' | 'DARK';
export type UiDesignEdition = 'PREMIUM_EDITORIAL' | 'MINIMALIST';

export type MeasurementSystem = 'US_IMPERIAL' | 'METRIC';
export type RecipeDisplayUnits =
  | 'SYSTEM_DEFAULT'
  | 'US_CUPS_SPOONS'
  | 'METRIC_WEIGHT'
  | 'BAKERS_GRAMS'
  | 'UK_IMPERIAL';

export type UnitCategory =
  | 'WEIGHT'
  | 'VOLUME'
  | 'TEMPERATURE'
  | 'DISTANCE'
  | 'SMALL_MEASURE';

export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';

export type RecipeCategory =
  | 'BREAKFAST'
  | 'LUNCH'
  | 'DINNER'
  | 'SNACK'
  | 'DESSERT'
  | 'QUICK_EASY';

export type RecipeImportSource =
  | 'MANUAL'
  | 'YOUTUBE'
  | 'WEBSITE'
  | 'SAMSUNG_FOOD'
  | 'QR_CARD'
  | 'PDF_DOCUMENT'
  | 'PASTED_TEXT';

export type InventoryLocation =
  | 'PANTRY'
  | 'FRIDGE'
  | 'FREEZER'
  | 'COUNTER'
  | 'SPICE_RACK';

export type GroceryCategory =
  | 'PRODUCE'
  | 'DAIRY_EGGS'
  | 'MEAT_SEAFOOD'
  | 'PANTRY_DRY'
  | 'FROZEN'
  | 'BAKERY'
  | 'SPICES_CONDIMENTS'
  | 'BEVERAGES'
  | 'HOUSEHOLD_SUPPLIES'
  | 'OTHER';

export type MovementType =
  | 'STOCK_IN'
  | 'STOCK_OUT'
  | 'COOK_DEDUCTION'
  | 'WASTE_LOGGED'
  | 'EXPIRED_REMOVED'
  | 'ADJUSTMENT';

export type WasteReason =
  | 'EXPIRED'
  | 'SPOILED'
  | 'LEFTOVER_DISCARDED'
  | 'BURNT_OR_COOK_ERROR'
  | 'OTHER';

export type CardThemePreset =
  | 'VINTAGE_BOTANICAL'
  | 'SAFFRON_HARVEST'
  | 'GARDEN_SAGE'
  | 'TUSCAN_TERRACOTTA'
  | 'MIDNIGHT_SLATE'
  | 'CUSTOM';

export type CardFontStyle = 'CLASSIC_SERIF' | 'MODERN_SANS' | 'EDITORIAL_MONO';
export type CardPatternStyle = 'SOLID' | 'LINEN_GRID' | 'BOTANICAL_DOTS' | 'SOFT_STRIPE';
export type CardBorderStyle = 'DOUBLE_LINE' | 'DASHED_CUT' | 'MINIMAL_CLEAN' | 'ROUNDED_GOLD';
export type CardLayoutStyle = 'CLASSIC_STACKED' | 'CLEAN_BANDS' | 'BOTANICAL_FRAMED';

export interface MealBoardCardStyle {
  preset: CardThemePreset;
  backgroundHex: string;
  bannerHex: string;
  accentBadgeHex: string;
  notePaperHex: string;
  fontStyle: CardFontStyle;
  patternStyle: CardPatternStyle;
  borderStyle: CardBorderStyle;
  layoutStyle: CardLayoutStyle;
  showWatermarkIcon: boolean;
}

export const DEFAULT_CARD_STYLE: MealBoardCardStyle = {
  preset: 'VINTAGE_BOTANICAL',
  backgroundHex: '#2B5B5E',
  bannerHex: '#2F3B3C',
  accentBadgeHex: '#0EA5E9',
  notePaperHex: '#E8D8B9',
  fontStyle: 'CLASSIC_SERIF',
  patternStyle: 'BOTANICAL_DOTS',
  borderStyle: 'DOUBLE_LINE',
  layoutStyle: 'CLASSIC_STACKED',
  showWatermarkIcon: true,
};

export interface FamilyMember {
  id: string;
  name: string;
  role: string;
  avatarEmoji: string;
  avatarColorHex: string;
  allergies: string[];
  dietaryRestrictions: string[];
  favoriteFoods: string[];
  dislikes: string[];
  dailyCalorieTarget: number;
  dailyProteinGrams: number;
  email: string;
  phoneNumber: string;
  careOutreachHandle: string;
  pointsBalance: number;
}

export interface RecipeIngredient {
  name: string;
  amount: number;
  unit: string;
  notes?: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  category: RecipeCategory;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
  difficulty: string;
  estimatedCostCents: number;
  ingredients: RecipeIngredient[];
  instructions: string[];
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  tags: string[];
  isFavorite: boolean;
  isArchived?: boolean;
  notes: string;
  imageUrl?: string;
  cardStyle: MealBoardCardStyle;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: GroceryCategory;
  location: InventoryLocation;
  quantity: number;
  unit: string;
  minQuantity: number;
  expirationDate: string; // YYYY-MM-DD
  purchaseDate: string;
  priceCents: number;
  isLeftover?: boolean;
  notes?: string;
}

export interface PlannedMeal {
  id: string;
  dateString: string; // YYYY-MM-DD
  mealType: MealType;
  recipeId?: string;
  customTitle: string;
  servingsPlanned: number;
  servingTime: string; // HH:mm
  assignedCookMemberId?: string;
  isCompleted: boolean;
  notes?: string;
  hasAllergyWarning?: boolean;
  allergyWarningText?: string;
}

export interface GroceryItem {
  id: string;
  name: string;
  category: GroceryCategory;
  quantity: number;
  unit: string;
  estimatedCostCents: number;
  isPurchased: boolean;
  sourceLabel?: string;
  notes?: string;
}

export interface InventoryMovementRecord {
  id: string;
  itemId: string;
  itemName: string;
  type: MovementType;
  quantityDelta: number;
  unit: string;
  timestampMillis: number;
  dateString: string;
  note: string;
}

export interface FoodWasteRecord {
  id: string;
  itemName: string;
  quantity: number;
  unit: string;
  estimatedLossCents: number;
  reason: WasteReason;
  dateString: string;
  note?: string;
}

export interface FoodBudget {
  weeklyBudgetCents: number;
  monthlyBudgetCents: number;
  annualGiftBudgetCents: number;
  currencySymbol: string;
}

export interface AppSettings {
  measurementSystem: MeasurementSystem;
  recipeDisplayUnits: RecipeDisplayUnits;
  moodTheme: AppMoodTheme;
  themeMode: ThemeModePreference;
  designEdition: UiDesignEdition;
  defaultCardStyle: MealBoardCardStyle;
  showPricesInLists: boolean;
  enableAllergyShield: boolean;
  showPeacefulCoverOnLaunch: boolean;
}

export type SettingsSubmenuTab =
  | 'APPEARANCE_CARDS'
  | 'UNITS_BUDGET'
  | 'SPACES_RULES'
  | 'ALERTS_PRINT'
  | 'DATABASE_BACKUP'
  | 'PRIVACY_ABOUT';
