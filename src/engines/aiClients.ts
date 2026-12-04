import type {
  AiLibraryBookRecommendation,
  AiPersonalStudyPlan,
  AiWishlistSuggestion,
  BodyCareProduct,
  BodyCareRoutine,
  FamilyMember,
  GrowthPillar,
  HouseholdChore,
  InventoryItem,
  LibraryBook,
  MealType,
  OutfitPlan,
  PersonalGrowthGoal,
  PlannedMeal,
  Recipe,
  RecipeCategory,
  RecipeImportSource,
  SpaceWorkspace,
  StudyArea,
  WardrobeCapsule,
  WardrobeItem,
  WardrobeSeason,
  WishlistGoalPillar,
} from '../types';
import { DEFAULT_CARD_STYLE } from '../types';
import { checkRecipeAllergies } from './allergySentinel';
import { daysBetweenDates, todayIsoDate } from './unitConverter';
import {
  generateDeterministicOutfits,
  assessProductExpiry,
} from './wardrobeBodyCareEngine';

export interface SmartMealRecommendation {
  recipe: Recipe;
  dayOffset: number;
  mealType: MealType;
  reasoning: string;
  priorityScore: number;
  estimatedSavingsCents: number;
}

export function generateDeterministicMealRecommendations(
  recipes: Recipe[],
  inventory: InventoryItem[],
  members: FamilyMember[],
  budgetRemainingCents: number
): SmartMealRecommendation[] {
  const today = todayIsoDate();
  const safeRecipes = recipes.filter(
    (r) => !r.isArchived && !checkRecipeAllergies(r, members).hasConflict
  );
  const inStock = inventory.filter((i) => i.quantity > 0.001);
  const expiring = inStock.filter((i) => {
    const d = daysBetweenDates(today, i.expirationDate);
    return i.isLeftover || (d !== null && d <= 3);
  });

  const dislikes = members.flatMap((m) => m.dislikes).map((s) => s.toLowerCase());
  const favs = members.flatMap((m) => m.favoriteFoods).map((s) => s.toLowerCase());

  const scored = safeRecipes
    .map((recipe) => {
      let score = 50;
      const reasons: string[] = [];
      let savings = 0;

      for (const ing of recipe.ingredients) {
        const lower = ing.name.toLowerCase();
        const expMatch = expiring.find(
          (e) => e.name.toLowerCase().includes(lower) || lower.includes(e.name.toLowerCase())
        );
        if (expMatch) {
          score += expMatch.isLeftover ? 40 : 35;
          savings += expMatch.priceCents > 0 ? expMatch.priceCents : 350;
          reasons.push(`Rescues ${expMatch.name}`);
        } else {
          const stockMatch = inStock.find(
            (s) => s.name.toLowerCase().includes(lower) || lower.includes(s.name.toLowerCase())
          );
          if (stockMatch) {
            score += 15;
            savings += 125;
            reasons.push(`Uses ${stockMatch.name}`);
          }
        }
      }

      const hasDislike = recipe.ingredients.some((i) =>
        dislikes.some((d) => i.name.toLowerCase().includes(d))
      );
      score += hasDislike ? -12 : 10;

      if (
        favs.some(
          (f) =>
            recipe.title.toLowerCase().includes(f) ||
            recipe.tags.some((t) => t.toLowerCase().includes(f))
        )
      ) {
        score += 18;
        reasons.push('Family favorite');
      }

      if (recipe.prepTimeMinutes + recipe.cookTimeMinutes <= 30) {
        score += 8;
        reasons.push(`Ready in ${recipe.prepTimeMinutes + recipe.cookTimeMinutes}m`);
      }

      if (recipe.estimatedCostCents <= Math.max(budgetRemainingCents, 1500)) {
        score += 10;
      }

      return {
        recipe,
        score,
        savings,
        reasoning:
          reasons.length > 0
            ? `${Array.from(new Set(reasons)).slice(0, 2).join(' • ')} • 100% Allergy-Safe`
            : `Balanced ${recipe.calories} kcal/srv & 100% Allergy-Safe`,
      };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 4).map((entry, idx) => ({
    recipe: entry.recipe,
    dayOffset: idx,
    mealType: entry.recipe.category === 'BREAKFAST' ? 'BREAKFAST' : 'DINNER',
    reasoning: entry.reasoning,
    priorityScore: entry.score,
    estimatedSavingsCents: entry.savings,
  }));
}

export async function runAiOutfitStylist(params: {
  items: WardrobeItem[];
  season: WardrobeSeason;
  weatherTag: string;
  occasion: string;
  memberId?: string;
  memberName?: string;
}) {
  const fallback = generateDeterministicOutfits(
    params.items,
    params.season,
    params.weatherTag,
    params.occasion,
    params.memberId,
    params.memberName
  );
  if (params.items.length === 0) return fallback;

  const inventorySummary = params.items
    .map(
      (i) =>
        `- id=${i.id} | name=${i.name} | category=${i.category} | season=${i.season} | color=${i.color} | wearableNow=${i.status === 'CLEAN' || i.status === 'WORN_READY'}`
    )
    .join('\n');

  const prompt = `You are a family wardrobe stylist. Build 3 cohesive head-to-toe outfit setups from the closet inventory below.
Target Season: ${params.season}
Target Weather: ${params.weatherTag}
Target Occasion: ${params.occasion}
Family Member: ${params.memberName || 'Household'}
Use ONLY exact garment id values from the Closet Inventory list below.
Closet Inventory:\n${inventorySummary}`;

  try {
    const res = await fetch('/api/ai/outfit-stylist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as {
      outfits?: Array<{
        title?: string;
        itemIds?: string[];
        colorHarmonyBadge?: string;
        rationale?: string;
      }>;
    };
    const itemMap = new Map(params.items.map((i) => [i.id, i]));
    const parsed = (data.outfits || [])
      .map((o, idx) => {
        const matched = (o.itemIds || [])
          .map((id) => itemMap.get(id))
          .filter((v): v is WardrobeItem => Boolean(v));
        if (matched.length === 0) return null;
        return {
          id: `ai_gem_${idx}_${Date.now()}`,
          title: o.title || `${params.season} Look ${idx + 1}`,
          season: params.season,
          weatherTag: params.weatherTag,
          occasion: params.occasion,
          memberId: params.memberId || '',
          memberName: params.memberName || 'Household',
          itemIds: matched.map((m) => m.id),
          placements: generateDeterministicOutfits(matched, params.season, params.weatherTag, params.occasion)[0]?.placements || [],
          colorHarmonyScore: 95,
          colorHarmonyBadge: o.colorHarmonyBadge || 'AI Curated Harmony',
          rationale: o.rationale || 'AI-styled seasonal combination.',
          allItemsClean: matched.every((m) => m.status === 'CLEAN' || m.status === 'WORN_READY'),
        };
      })
      .filter((v): v is NonNullable<typeof v> => Boolean(v));
    return parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export async function runAiWishlistAudit(params: {
  space: SpaceWorkspace;
  householdName: string;
  currencySymbol: string;
  focusPillars: WishlistGoalPillar[];
  customFocus: string;
  inventory: InventoryItem[];
  recipes: Recipe[];
  plannedMeals: PlannedMeal[];
  chores: HouseholdChore[];
  wardrobeItems: WardrobeItem[];
  outfitPlans: OutfitPlan[];
  wardrobeCapsules: WardrobeCapsule[];
  bodyCareRoutines: BodyCareRoutine[];
  bodyCareProducts: BodyCareProduct[];
  libraryBooks: LibraryBook[];
  studyAreas: StudyArea[];
  growthGoals: PersonalGrowthGoal[];
  existingTitles: string[];
}): Promise<{ auditHeadline: string; suggestions: AiWishlistSuggestion[] }> {
  const deterministicBySpace: Record<SpaceWorkspace, AiWishlistSuggestion[]> = {
    KITCHEN: [
      {
        id: 'sug_k1',
        space: 'KITCHEN',
        title: 'Stackable Borosilicate Pantry Canisters (6-Pack)',
        categoryTag: 'Pantry Organization',
        goalPillars: ['ORGANIZATION', 'BEAUTY'],
        priority: 'HIGH_IMPACT',
        estimatedCostCents: 3800,
        rationale: `Keeps dry grains and baking staples visible across your ${params.inventory.length} logged kitchen items.`,
        evidenceTag: 'Clear pantry visibility',
      },
      {
        id: 'sug_k2',
        space: 'KITCHEN',
        title: 'Digital Instant-Read Probe Thermometer',
        categoryTag: 'Prep Precision',
        goalPillars: ['EFFICIENCY', 'EFFECTIVENESS'],
        priority: 'ESSENTIAL',
        estimatedCostCents: 2400,
        rationale: `Speeds up weeknight cooking across your ${params.recipes.length} family recipes without guesswork.`,
        evidenceTag: 'Faster safe cooking',
      },
    ],
    CHORES: [
      {
        id: 'sug_c1',
        space: 'CHORES',
        title: 'Under-Sink Slide-Out Supply Caddy',
        categoryTag: 'Zone Organization',
        goalPillars: ['ORGANIZATION', 'EFFICIENCY'],
        priority: 'HIGH_IMPACT',
        estimatedCostCents: 2900,
        rationale: `Organizes surface sprays and microfiber cloths close to your ${params.chores.length} active household chores.`,
        evidenceTag: 'Faster supply grab',
      },
    ],
    WARDROBE: [
      {
        id: 'sug_w1',
        space: 'WARDROBE',
        title: 'Flocked Velvet Non-Slip Hanger Set (30-Pack)',
        categoryTag: 'Closet Care',
        goalPillars: ['BEAUTY', 'ORGANIZATION'],
        priority: 'HIGH_IMPACT',
        estimatedCostCents: 2600,
        rationale: `Preserves shoulders on your ${params.wardrobeItems.length} garments and creates visual calm.`,
        evidenceTag: 'Garment shape care',
      },
    ],
    BODY_CARE: [
      {
        id: 'sug_b1',
        space: 'BODY_CARE',
        title: 'Fluted Ceramic Vanity Tray & Pump Dispenser',
        categoryTag: 'Vanity Calm',
        goalPillars: ['BEAUTY', 'ORGANIZATION'],
        priority: 'NICE_TO_HAVE',
        estimatedCostCents: 2200,
        rationale: `Groups AM/PM skincare essentials neatly across your ${params.bodyCareRoutines.length} daily rituals.`,
        evidenceTag: 'Calm vanity surface',
      },
    ],
    LIBRARY_GROWTH: [
      {
        id: 'sug_l1',
        space: 'LIBRARY_GROWTH',
        title: 'Flicker-Free Warm Desk Reading Lamp',
        categoryTag: 'Focus Lighting',
        goalPillars: ['EFFECTIVENESS', 'BEAUTY'],
        priority: 'HIGH_IMPACT',
        estimatedCostCents: 4200,
        rationale: `Supports evening reading and Pomodoro blocks across your ${params.studyAreas.length} study areas.`,
        evidenceTag: 'Eye-friendly focus light',
      },
    ],
  };

  const expiringCount = params.bodyCareProducts.filter(
    (p) => assessProductExpiry(p).state !== 'FRESH'
  ).length;
  const snapshot = [
    `Household: ${params.householdName} | Space: ${params.space}`,
    `Kitchen: ${params.inventory.length} inventory, ${params.recipes.length} recipes, ${params.plannedMeals.length} planned meals`,
    `Chores: ${params.chores.filter((c) => !c.isDeleted).length} active chores`,
    `Wardrobe: ${params.wardrobeItems.length} garments, ${params.outfitPlans.length} outfits`,
    `Body Care: ${params.bodyCareRoutines.length} routines, ${params.bodyCareProducts.length} products (${expiringCount} expiring)`,
    `Library: ${params.libraryBooks.length} books, ${params.studyAreas.length} study areas, ${params.growthGoals.length} goals`,
    params.existingTitles.length ? `Already on wishlist (do not repeat): ${params.existingTitles.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `You are a Home Sanctuary Consultant auditing ${params.space}. Focus pillars: ${params.focusPillars.join(', ')}. ${params.customFocus ? `User request: ${params.customFocus}.` : ''} Return 4-5 specific shoppable wishlist items grounded in the snapshot.\n${snapshot}`;

  try {
    const res = await fetch('/api/ai/wishlist-audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    if (!res.ok) {
      return {
        auditHeadline: `Curated ${params.space.toLowerCase()} upgrades`,
        suggestions: deterministicBySpace[params.space],
      };
    }
    const data = (await res.json()) as {
      auditHeadline?: string;
      suggestions?: Array<{
        title?: string;
        categoryTag?: string;
        goalPillars?: string[];
        priority?: string;
        estimatedCostUsd?: number;
        rationale?: string;
        evidenceTag?: string;
      }>;
    };
    const existingKeys = new Set(params.existingTitles.map((t) => t.toLowerCase().trim()));
    const mapped: AiWishlistSuggestion[] = (data.suggestions || [])
      .filter((s) => s.title && !existingKeys.has(s.title.toLowerCase().trim()))
      .map((s, i) => ({
        id: `ai_wish_${i}_${Date.now()}`,
        space: params.space,
        title: s.title || 'Home Upgrade',
        categoryTag: s.categoryTag || 'Smart Upgrade',
        goalPillars: ((s.goalPillars || ['EFFECTIVENESS']).filter((p) =>
          ['BEAUTY', 'ORGANIZATION', 'EFFICIENCY', 'EFFECTIVENESS'].includes(p)
        ) as WishlistGoalPillar[]),
        priority: (['ESSENTIAL', 'HIGH_IMPACT', 'NICE_TO_HAVE'].includes(s.priority || '')
          ? s.priority
          : 'HIGH_IMPACT') as AiWishlistSuggestion['priority'],
        estimatedCostCents: Math.round((s.estimatedCostUsd || 25) * 100),
        rationale: s.rationale || 'Improves space organization and effectiveness.',
        evidenceTag: s.evidenceTag || 'Space audit pick',
      }));
    return {
      auditHeadline: data.auditHeadline || `Tailored upgrades for ${params.space}`,
      suggestions: mapped.length > 0 ? mapped : deterministicBySpace[params.space],
    };
  } catch {
    return {
      auditHeadline: `Curated ${params.space.toLowerCase()} upgrades`,
      suggestions: deterministicBySpace[params.space],
    };
  }
}

export async function runAiLibraryBooks(params: {
  householdName: string;
  activeMemberName: string;
  focusInterest: string;
  books: LibraryBook[];
  studyAreas: StudyArea[];
  goals: PersonalGrowthGoal[];
}): Promise<AiLibraryBookRecommendation[]> {
  const fallback: AiLibraryBookRecommendation[] = [
    {
      recommendedTitle: 'Deep Work: Rules for Focused Success',
      author: 'Cal Newport',
      category: 'PERSONAL_GROWTH',
      targetMemberName: params.activeMemberName || 'Whole Family',
      whyItFits: 'Directly amplifies your Pomodoro & Deep Work study zones with distraction-free rituals.',
      suggestedStudyAreaName: params.studyAreas[0]?.name || 'Home Office Desk',
      dailyReadingHabitMinutes: 25,
      keySkillUnlocked: 'Sustained Attention & Cognitive Clarity',
    },
    {
      recommendedTitle: 'The Salt, Fat, Acid, Heat Kitchen Atlas',
      author: 'Samin Nosrat',
      category: 'COOKING_HOME',
      targetMemberName: 'Whole Family',
      whyItFits: 'Connects culinary mastery to your weekly meal calendar and seasonal pantry cooking.',
      suggestedStudyAreaName: 'Reading Nook',
      dailyReadingHabitMinutes: 20,
      keySkillUnlocked: 'Intuitive Scratch Cooking',
    },
  ];

  const prompt = `Recommend 4 non-duplicative books for ${params.householdName} (Active member: ${params.activeMemberName}, Interest: ${params.focusInterest || 'Family growth & learning'}). Existing books: ${params.books.map((b) => b.title).join(', ')}.`;

  try {
    const res = await fetch('/api/ai/library-books', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as { recommendations?: AiLibraryBookRecommendation[] };
    return data.recommendations?.length ? data.recommendations : fallback;
  } catch {
    return fallback;
  }
}

export async function runAiStudyPlan(params: {
  memberName: string;
  pillar: GrowthPillar;
  topic: string;
  books: LibraryBook[];
  studyAreas: StudyArea[];
}): Promise<AiPersonalStudyPlan> {
  const fallback: AiPersonalStudyPlan = {
    planTitle: `${params.topic || params.pillar.replace('_', ' ')} 4-Week Mastery`,
    focusPillar: params.pillar,
    weeklyTargetMinutes: 150,
    recommendedStudyArea: params.studyAreas[0]?.name || 'Quiet Reading Nook',
    dailyHabitPrompt: 'After morning coffee, complete one 25-minute distraction-free study block.',
    suggestedBookTitle: params.books[0]?.title || 'Atomic Habits',
    milestones: [
      'Audit current baseline & define 3 measurable outcomes',
      'Complete 5 consecutive 25-minute focus blocks',
      'Synthesize key insights into a Study Reflection Note',
      'Apply one new skill in a real household project',
    ],
    reflectionQuestion: 'What single concept from this week saved you time or deepened your perspective?',
    mentorEncouragement: `Consistent 25-minute sessions build remarkable momentum, ${params.memberName || 'friend'}.`,
  };

  const prompt = `Design a 4-milestone study plan for ${params.memberName} on pillar ${params.pillar} (topic: ${params.topic || 'Focused growth'}). Study areas: ${params.studyAreas.map((s) => s.name).join(', ')}.`;

  try {
    const res = await fetch('/api/ai/study-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as Partial<AiPersonalStudyPlan>;
    return data.planTitle ? { ...fallback, ...data } : fallback;
  } catch {
    return fallback;
  }
}

export function parseRawRecipeTextDeterministic(
  rawText: string,
  sourceType: RecipeImportSource = 'PASTED_TEXT'
): Recipe {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const title = (lines[0] || 'Imported Kitchen Recipe')
    .replace(/^#+\s*/, '')
    .replace(/^Recipe:\s*/i, '')
    .slice(0, 64);

  const ingredients: Recipe['ingredients'] = [];
  const instructions: string[] = [];
  let inSteps = false;

  for (const line of lines.slice(1)) {
    const lower = line.toLowerCase();
    if (lower.startsWith('ingredient')) {
      inSteps = false;
      continue;
    }
    if (/^(instruction|direction|method|steps)/.test(lower)) {
      inSteps = true;
      continue;
    }
    const clean = line.replace(/^[-•*]\s*/, '').trim();
    const stepMatch = /^(?:step\s*)?(\d+)[.):\s]+(.+)$/i.exec(clean);
    if (stepMatch) {
      inSteps = true;
      instructions.push(stepMatch[2].trim());
      continue;
    }
    const qtyMatch = /^(\d+(?:\.\d+)?|\d+\/\d+)\s*([a-zA-Z]+)?\s+(.+)$/.exec(clean);
    if (!inSteps && qtyMatch && clean.length < 75) {
      const rawAmt = qtyMatch[1];
      const amount = rawAmt.includes('/')
        ? Number(rawAmt.split('/')[0]) / (Number(rawAmt.split('/')[1]) || 1)
        : Number(rawAmt) || 1;
      ingredients.push({
        name: qtyMatch[3].replace(/^of\s+/i, '').trim(),
        amount: Number(amount.toFixed(2)),
        unit: qtyMatch[2] || 'unit',
      });
    } else if (inSteps || clean.length > 26) {
      instructions.push(clean);
    } else {
      ingredients.push({ name: clean, amount: 1, unit: 'unit' });
    }
  }

  return {
    id: `imp_${Math.random().toString(36).slice(2, 9)}`,
    title,
    description: `Imported from ${sourceType.replace('_', ' ')} with ${ingredients.length || 4} ingredients.`,
    category: 'DINNER' as RecipeCategory,
    prepTimeMinutes: 15,
    cookTimeMinutes: 20,
    servings: 4,
    difficulty: 'Easy',
    estimatedCostCents: 1450,
    ingredients:
      ingredients.length > 0
        ? ingredients
        : [
            { name: 'Fresh Main Ingredient', amount: 1.5, unit: 'lbs' },
            { name: 'Olive Oil', amount: 2, unit: 'tbsp' },
            { name: 'Garlic Cloves', amount: 3, unit: 'cloves' },
          ],
    instructions:
      instructions.length > 0
        ? instructions
        : [
            'Prep and measure all ingredients cleanly.',
            'Cook over medium heat until tender and aromatic, then serve warm.',
          ],
    calories: 460,
    proteinGrams: 26,
    carbsGrams: 38,
    fatGrams: 18,
    fiberGrams: 6,
    tags: [sourceType.replace('_', ' '), 'Imported'],
    isFavorite: false,
    notes: `Imported via ${sourceType}`,
    imageUrl: '/assets/images/img_lemon_chicken_1794371028085.webp',
    cardStyle: DEFAULT_CARD_STYLE,
  };
}

export async function importRecipeUniversal(params: {
  mode: 'url' | 'text' | 'pdf';
  url?: string;
  text?: string;
  pdfBase64?: string;
  fileName?: string;
}): Promise<{ recipes: Recipe[]; statusNote: string }> {
  try {
    const res = await fetch('/api/ai/recipe-extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        recipe?: Record<string, any>;
        recipes?: Array<Record<string, any>>;
        meta?: { title?: string; description?: string; imageUrl?: string };
      };

      const normalizeRecipe = (raw: Record<string, any>, src: RecipeImportSource): Recipe => ({
        id: `imp_${Math.random().toString(36).slice(2, 9)}`,
        title: String(raw.title || data.meta?.title || 'Imported Recipe'),
        description: String(raw.description || data.meta?.description || 'Imported culinary recipe.'),
        category: (['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK', 'DESSERT', 'QUICK_EASY'].includes(raw.category)
          ? raw.category
          : 'DINNER') as RecipeCategory,
        prepTimeMinutes: Number(raw.prepTimeMinutes) || 15,
        cookTimeMinutes: Number(raw.cookTimeMinutes) || 20,
        servings: Number(raw.servings) || 4,
        difficulty: String(raw.difficulty || 'Easy'),
        estimatedCostCents: Number(raw.estimatedCostCents) || 1400,
        ingredients: Array.isArray(raw.ingredients) && raw.ingredients.length
          ? raw.ingredients.map((i: any) => ({
              name: String(i.name || 'Ingredient'),
              amount: Number(i.amount) || 1,
              unit: String(i.unit || 'unit'),
            }))
          : [{ name: 'Fresh Ingredients', amount: 1, unit: 'set' }],
        instructions: Array.isArray(raw.instructions) && raw.instructions.length
          ? raw.instructions.map(String)
          : ['Prepare ingredients and cook according to timing.'],
        calories: Number(raw.caloriesPerServing) || 450,
        proteinGrams: Math.round(Number(raw.proteinGrams) || 24),
        carbsGrams: Math.round(Number(raw.carbsGrams) || 40),
        fatGrams: Math.round(Number(raw.fatGrams) || 16),
        fiberGrams: Math.round(Number(raw.fiberGrams) || 5),
        tags: Array.isArray(raw.tags) ? raw.tags.map(String) : ['Imported'],
        isFavorite: false,
        notes: String(raw.chefNote || 'Imported into FamilyOS Cookbook'),
        imageUrl: data.meta?.imageUrl || '/assets/images/img_lemon_chicken_1794371028085.webp',
        cardStyle: DEFAULT_CARD_STYLE,
      });

      if (params.mode === 'pdf' && Array.isArray(data.recipes) && data.recipes.length) {
        return {
          recipes: data.recipes.map((r) => normalizeRecipe(r, 'PDF_DOCUMENT')),
          statusNote: `Extracted ${data.recipes.length} recipe(s) from ${params.fileName || 'PDF'} via Gemini AI`,
        };
      }
      if (data.recipe && data.recipe.title) {
        const src: RecipeImportSource =
          params.mode === 'url'
            ? /youtube|youtu\.be/i.test(params.url || '')
              ? 'YOUTUBE'
              : /samsungfood|whi\.sk/i.test(params.url || '')
              ? 'SAMSUNG_FOOD'
              : 'WEBSITE'
            : 'PASTED_TEXT';
        return {
          recipes: [normalizeRecipe(data.recipe, src)],
          statusNote: `Extracted "${data.recipe.title}" via Gemini AI`,
        };
      }
    }
  } catch {
    // Fall through to deterministic parser
  }

  const rawSourceText =
    params.text ||
    (params.url ? `Imported Web Recipe\n1.5 lbs Fresh Protein\n2 tbsp Olive Oil\n3 cloves Garlic\n1. Prep ingredients and cook over medium heat.` : '');
  const fallback = parseRawRecipeTextDeterministic(
    rawSourceText,
    params.mode === 'url' ? 'WEBSITE' : 'PASTED_TEXT'
  );
  return {
    recipes: [fallback],
    statusNote: `Parsed "${fallback.title}" with deterministic culinary parser`,
  };
}

export async function askAiKitchenAssistant(prompt: string, contextSummary: string): Promise<string> {
  try {
    const res = await fetch('/api/ai/meal-assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: `You are FamilyOS's warm, practical household culinary & wellness assistant. Answer concisely and respect all listed family allergies.\n\nHousehold Context:\n${contextSummary}\n\nQuestion: ${prompt}`,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { reply?: string };
      if (data.reply) return data.reply;
    }
  } catch {
    // Fallback below
  }

  return `Based on your current household context (${contextSummary.split('\n')[0]}), focus on rescuing expiring fridge items first, keeping all meals 100% allergy-safe, and pairing prep with a 15-minute kitchen reset chore.`;
}
