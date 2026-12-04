import type { FamilyMember, InventoryItem, Recipe } from '../types';

export interface AllergyAlertResult {
  hasConflict: boolean;
  affectedMembers: string[];
  matchedAllergens: string[];
  matchedIngredients: string[];
  summaryText: string;
}

const ALLERGEN_SYNONYMS: Record<string, string[]> = {
  peanut: ['peanut', 'peanuts', 'peanut butter', 'groundnut'],
  'tree nut': ['almond', 'almonds', 'walnut', 'walnuts', 'pecan', 'pecans', 'cashew', 'cashews', 'pistachio', 'hazelnut', 'macadamia', 'pine nut'],
  dairy: ['milk', 'cheese', 'butter', 'cream', 'yogurt', 'parmesan', 'cheddar', 'mozzarella', 'ghee', 'whey'],
  milk: ['milk', 'butter', 'cream', 'cheese', 'yogurt', 'parmesan', 'cheddar'],
  egg: ['egg', 'eggs', 'mayo', 'mayonnaise', 'meringue'],
  gluten: ['wheat', 'flour', 'bread', 'pasta', 'spaghetti', 'noodle', 'barley', 'rye', 'tortilla', 'soy sauce'],
  wheat: ['wheat', 'flour', 'bread', 'pasta', 'spaghetti', 'tortilla', 'breadcrumbs'],
  soy: ['soy', 'soybean', 'tofu', 'edamame', 'tempeh', 'miso', 'tamari', 'soy sauce'],
  shellfish: ['shrimp', 'prawn', 'crab', 'lobster', 'clam', 'mussel', 'oyster', 'scallop'],
  fish: ['salmon', 'tuna', 'cod', 'tilapia', 'trout', 'anchovy', 'halibut', 'fish'],
  sesame: ['sesame', 'tahini', 'sesame oil', 'sesame seed'],
};

function expandAllergenTokens(allergen: string): string[] {
  const lower = allergen.trim().toLowerCase();
  if (!lower) return [];
  const tokens = new Set<string>([lower]);
  for (const [key, syns] of Object.entries(ALLERGEN_SYNONYMS)) {
    if (lower.includes(key) || syns.some((s) => s === lower)) {
      syns.forEach((s) => tokens.add(s));
      tokens.add(key);
    }
  }
  return Array.from(tokens);
}

export function checkRecipeAllergies(
  recipe: Recipe,
  members: FamilyMember[]
): AllergyAlertResult {
  const affectedMembers = new Set<string>();
  const matchedAllergens = new Set<string>();
  const matchedIngredients = new Set<string>();

  const searchableItems = [
    ...recipe.ingredients.map((i) => i.name),
    recipe.title,
    ...recipe.tags,
  ];

  for (const member of members) {
    for (const rawAllergen of member.allergies) {
      const tokens = expandAllergenTokens(rawAllergen);
      for (const text of searchableItems) {
        const lowerText = text.toLowerCase();
        const hit = tokens.some((tok) => lowerText.includes(tok));
        if (hit) {
          affectedMembers.add(member.name);
          matchedAllergens.add(rawAllergen);
          matchedIngredients.add(text);
        }
      }
    }
  }

  const hasConflict = affectedMembers.size > 0;
  const summaryText = hasConflict
    ? `Allergy Alert for ${Array.from(affectedMembers).join(', ')}: contains ${Array.from(matchedIngredients).slice(0, 3).join(', ')}`
    : '100% Allergy-Safe for all family members';

  return {
    hasConflict,
    affectedMembers: Array.from(affectedMembers),
    matchedAllergens: Array.from(matchedAllergens),
    matchedIngredients: Array.from(matchedIngredients),
    summaryText,
  };
}

export function checkInventoryItemAllergies(
  item: InventoryItem,
  members: FamilyMember[]
): AllergyAlertResult {
  const affectedMembers = new Set<string>();
  const matchedAllergens = new Set<string>();
  const lowerName = item.name.toLowerCase();

  for (const member of members) {
    for (const rawAllergen of member.allergies) {
      const tokens = expandAllergenTokens(rawAllergen);
      if (tokens.some((tok) => lowerName.includes(tok))) {
        affectedMembers.add(member.name);
        matchedAllergens.add(rawAllergen);
      }
    }
  }

  const hasConflict = affectedMembers.size > 0;
  return {
    hasConflict,
    affectedMembers: Array.from(affectedMembers),
    matchedAllergens: Array.from(matchedAllergens),
    matchedIngredients: hasConflict ? [item.name] : [],
    summaryText: hasConflict
      ? `Contains ${Array.from(matchedAllergens).join(', ')} (${Array.from(affectedMembers).join(', ')})`
      : 'Safe',
  };
}
