import type {
  GroceryCategory,
  GroceryItem,
  InventoryItem,
  PlannedMeal,
  Recipe,
} from '../types';

export function inferGroceryCategory(ingredientName: string): GroceryCategory {
  const lower = ingredientName.toLowerCase();
  if (/(milk|butter|cheese|cream|yogurt|egg|parmesan|cheddar|mozzarella)/.test(lower)) {
    return 'DAIRY_EGGS';
  }
  if (/(chicken|beef|pork|salmon|shrimp|turkey|sausage|bacon|steak|fish|tuna)/.test(lower)) {
    return 'MEAT_SEAFOOD';
  }
  if (/(spinach|tomato|onion|garlic|pepper|lemon|lime|avocado|carrot|broccoli|berry|berries|apple|banana|lettuce|cilantro|basil|parsley|potato)/.test(lower)) {
    return 'PRODUCE';
  }
  if (/(frozen|ice cream|edamame|peas)/.test(lower)) {
    return 'FROZEN';
  }
  if (/(bread|bagel|tortilla|bun|brioche|croissant|roll)/.test(lower)) {
    return 'BAKERY';
  }
  if (/(salt|pepper|oregano|cumin|paprika|cinnamon|sauce|vinegar|oil|mustard|honey|maple|soy)/.test(lower)) {
    return 'SPICES_CONDIMENTS';
  }
  if (/(juice|coffee|tea|water|broth|stock|sparkling|soda)/.test(lower)) {
    return 'BEVERAGES';
  }
  if (/(detergent|pod|spray|liner|bag|paper|cloth|soap|foil|cleaner)/.test(lower)) {
    return 'HOUSEHOLD_SUPPLIES';
  }
  return 'PANTRY_DRY';
}

export function estimateItemPriceCents(name: string, quantity: number): number {
  const lower = name.toLowerCase();
  let unitPrice = 299;
  if (/(beef|steak|salmon|shrimp)/.test(lower)) unitPrice = 899;
  else if (/(chicken|turkey|pork)/.test(lower)) unitPrice = 599;
  else if (/(cheese|butter|olive oil|maple|honey)/.test(lower)) unitPrice = 499;
  else if (/(milk|eggs|yogurt|berries)/.test(lower)) unitPrice = 399;
  else if (/(salt|pepper|spice|garlic|onion|herb)/.test(lower)) unitPrice = 149;
  return Math.max(125, Math.round(unitPrice * Math.min(Math.max(quantity, 0.5), 4)));
}

export function generateAutoGroceryList(
  plannedMeals: PlannedMeal[],
  recipes: Recipe[],
  inventory: InventoryItem[],
  existingGroceries: GroceryItem[]
): GroceryItem[] {
  const recipeMap = new Map(recipes.map((r) => [r.id, r]));
  const aggregated = new Map<
    string,
    { name: string; quantity: number; unit: string; sources: Set<string> }
  >();

  for (const meal of plannedMeals) {
    if (meal.isCompleted) continue;
    const recipe = meal.recipeId ? recipeMap.get(meal.recipeId) : undefined;
    if (!recipe) continue;
    const scale = meal.servingsPlanned / Math.max(recipe.servings, 1);

    for (const ing of recipe.ingredients) {
      const key = ing.name.trim().toLowerCase();
      const prev = aggregated.get(key);
      const scaledAmt = Number((ing.amount * scale).toFixed(2));
      if (prev) {
        prev.quantity = Number((prev.quantity + scaledAmt).toFixed(2));
        prev.sources.add(recipe.title);
      } else {
        aggregated.set(key, {
          name: ing.name,
          quantity: scaledAmt,
          unit: ing.unit,
          sources: new Set([recipe.title]),
        });
      }
    }
  }

  const generated: GroceryItem[] = [];

  for (const [key, entry] of aggregated.entries()) {
    const inStock = inventory.find(
      (inv) =>
        inv.quantity > 0.001 &&
        (inv.name.toLowerCase().includes(key) || key.includes(inv.name.toLowerCase()))
    );
    const neededQty = inStock ? Math.max(0, entry.quantity - inStock.quantity) : entry.quantity;
    if (neededQty <= 0.05) continue;

    const alreadyOnList = existingGroceries.some(
      (g) => !g.isPurchased && g.name.toLowerCase() === key
    );
    if (alreadyOnList) continue;

    generated.push({
      id: `groc_auto_${Math.random().toString(36).slice(2, 9)}`,
      name: entry.name,
      category: inferGroceryCategory(entry.name),
      quantity: Number(neededQty.toFixed(2)),
      unit: entry.unit,
      estimatedCostCents: estimateItemPriceCents(entry.name, neededQty),
      isPurchased: false,
      sourceLabel: `Meal Plan (${Array.from(entry.sources).slice(0, 2).join(', ')})`,
    });
  }

  // Also add low/out-of-stock pantry staples
  for (const inv of inventory) {
    if (inv.quantity <= inv.minQuantity) {
      const key = inv.name.trim().toLowerCase();
      const alreadyExists =
        generated.some((g) => g.name.toLowerCase() === key) ||
        existingGroceries.some((g) => !g.isPurchased && g.name.toLowerCase() === key);
      if (!alreadyExists) {
        const restockQty = Math.max(1, Math.ceil(inv.minQuantity * 2 - inv.quantity));
        generated.push({
          id: `groc_low_${Math.random().toString(36).slice(2, 9)}`,
          name: inv.name,
          category: inv.category,
          quantity: restockQty,
          unit: inv.unit,
          estimatedCostCents: inv.priceCents > 0 ? inv.priceCents : estimateItemPriceCents(inv.name, restockQty),
          isPurchased: false,
          sourceLabel: 'Low Pantry Restock',
        });
      }
    }
  }

  return generated;
}
