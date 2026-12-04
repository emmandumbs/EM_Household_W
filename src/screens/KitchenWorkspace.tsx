import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarPlus,
  Check,
  ChefHat,
  Heart,
  Palette,
  Plus,
  ShoppingBasket,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { OverviewScreen } from './OverviewScreen';
import { SpaceWishlistView } from './SpaceWishlistScreen';
import { MealBoardCardDesignerModal } from '../components/MealBoardCardDesigner';
import { checkRecipeAllergies } from '../engines/allergySentinel';
import { generateDeterministicMealRecommendations, importRecipeUniversal } from '../engines/aiClients';
import { addDaysToIsoDate, formatExpiryCallout, formatPriceCents, formatQuantity, todayIsoDate } from '../engines/unitConverter';
import { DEFAULT_CARD_STYLE } from '../types';
import type { GroceryCategory, InventoryLocation, MealType, Recipe, RecipeCategory } from '../types';

export const KitchenWorkspace: React.FC = () => {
  const {
    state,
    spaceTabs,
    openRecipeDetail,
    openCookingMode,
    addPlannedMeal,
    completePlannedMeal,
    deletePlannedMeal,
    saveRecipe,
    toggleRecipeFavorite,
    saveInventoryItem,
    adjustInventoryQuantity,
    addGroceryItem,
    toggleGroceryPurchased,
    deleteGroceryItem,
    autoGenerateGroceriesFromPlan,
    movePurchasedGroceriesToPantry,
    clearPurchasedGroceries,
    setSubScreen,
    showBanner,
  } = useFamilyOS();

  const activeTab = spaceTabs.KITCHEN ?? 0;

  // Sub-views states
  const [selectedDate, setSelectedDate] = useState(todayIsoDate());
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [mealRecipeId, setMealRecipeId] = useState(state.recipes[0]?.id || '');
  const [mealType, setMealType] = useState<MealType>('DINNER');
  const [mealServings, setMealServings] = useState(4);

  const [cookbookCat, setCookbookCat] = useState<string>('ALL');
  const [showImporter, setShowImporter] = useState(false);
  const [importMode, setImportMode] = useState<'url' | 'text' | 'pdf'>('url');
  const [importInput, setImportInput] = useState('');
  const [importing, setImporting] = useState(false);
  const [showAddRecipe, setShowAddRecipe] = useState(false);
  const [newRecipeTitle, setNewRecipeTitle] = useState('');
  const [newRecipeDesc, setNewRecipeDesc] = useState('');
  const [newRecipeCategory, setNewRecipeCategory] = useState<RecipeCategory>('DINNER');
  const [newRecipeIngredientsText, setNewRecipeIngredientsText] = useState('1.5 lbs Chicken Breast\n2 tbsp Olive Oil');
  const [newRecipeStepsText, setNewRecipeStepsText] = useState('Season protein evenly.\nSear over medium-high heat until cooked through.');
  const [designerRecipe, setDesignerRecipe] = useState<Recipe | null>(null);

  const [pantryTab, setPantryTab] = useState<'INVENTORY' | 'GROCERY'>('INVENTORY');
  const [locFilter, setLocFilter] = useState<string>('ALL');
  const [newInvName, setNewInvName] = useState('');
  const [newInvQty, setNewInvQty] = useState('1');
  const [newInvUnit, setNewInvUnit] = useState('lbs');
  const [newInvLoc, setNewInvLoc] = useState<InventoryLocation>('FRIDGE');
  const [newGrocName, setNewGrocName] = useState('');
  const [newGrocQty, setNewGrocQty] = useState('1');
  const [newGrocCat, setNewGrocCat] = useState<GroceryCategory>('PRODUCE');

  const today = todayIsoDate();
  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysToIsoDate(today, i)),
    [today]
  );

  const aiSuggestions = useMemo(
    () =>
      generateDeterministicMealRecommendations(
        state.recipes,
        state.inventory,
        state.members,
        state.foodBudget.weeklyBudgetCents
      ),
    [state.recipes, state.inventory, state.members, state.foodBudget.weeklyBudgetCents]
  );

  if (activeTab === 0) return <OverviewScreen />;
  if (activeTab === 4) return <SpaceWishlistView space="KITCHEN" />;

  // Tab 1: Meal Planner
  if (activeTab === 1) {
    const dayMeals = state.plannedMeals.filter((m) => m.dateString === selectedDate);
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-2xl font-bold">Weekly Meal Planner</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Allergy-shielded family menu synced directly with Pantry & Grocery List
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => autoGenerateGroceriesFromPlan()}
              className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-xs font-semibold flex items-center gap-1.5"
            >
              <ShoppingBasket className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Generate Grocery List</span>
            </button>
            <button
              onClick={() => setMealModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Plan Meal</span>
            </button>
          </div>
        </div>

        {/* 7-Day Selector */}
        <div className="grid grid-cols-7 gap-2 overflow-x-auto">
          {weekDates.map((d) => {
            const count = state.plannedMeals.filter((m) => m.dateString === d).length;
            const label = new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', {
              weekday: 'short',
              day: 'numeric',
            });
            const active = selectedDate === d;
            return (
              <button
                key={d}
                onClick={() => setSelectedDate(d)}
                className={`p-2.5 rounded-2xl border text-center transition-all ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent shadow-sm'
                    : 'sanctuary-card border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/40'
                }`}
              >
                <div className="text-xs font-bold">{label}</div>
                <div className={`text-[11px] mt-0.5 ${active ? 'opacity-85' : 'text-[var(--text-secondary)]'}`}>
                  {count} meal{count === 1 ? '' : 's'}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Day Meals */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {dayMeals.length === 0 ? (
              <div className="sanctuary-card rounded-3xl p-8 text-center space-y-2">
                <p className="text-sm font-semibold">No meals planned for {selectedDate}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Click &ldquo;Plan Meal&rdquo; or apply a smart zero-waste suggestion on the right.
                </p>
              </div>
            ) : (
              dayMeals.map((meal) => {
                const recipe = state.recipes.find((r) => r.id === meal.recipeId);
                const allergy = recipe ? checkRecipeAllergies(recipe, state.members) : null;
                return (
                  <div
                    key={meal.id}
                    className="sanctuary-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {recipe?.imageUrl && (
                        <img
                          src={recipe.imageUrl}
                          alt={meal.customTitle}
                          className="w-16 h-16 rounded-2xl object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                          {meal.mealType} • {meal.servingTime}
                        </span>
                        <h3 className="font-serif-display text-base font-bold truncate mt-1">
                          {meal.customTitle}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {meal.servingsPlanned} servings
                          {recipe ? ` • ${recipe.calories} kcal/srv` : ''}
                        </p>
                        {allergy?.hasConflict && (
                          <div className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1 mt-1">
                            <AlertTriangle className="w-3.5 h-3.5" /> {allergy.summaryText}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {recipe && (
                        <>
                          <button
                            onClick={() => openRecipeDetail(recipe.id)}
                            className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
                          >
                            View Recipe
                          </button>
                          <button
                            onClick={() => openCookingMode(recipe.id)}
                            className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold"
                          >
                            Cook Mode
                          </button>
                        </>
                      )}
                      {!meal.isCompleted ? (
                        <button
                          onClick={() => completePlannedMeal(meal.id)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Cooked
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 px-2">
                          Done
                        </span>
                      )}
                      <button
                        onClick={() => deletePlannedMeal(meal.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                        aria-label="Delete planned meal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Smart Allergy-Safe Rescue Suggestions */}
          <div className="sanctuary-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
              <h3 className="font-serif-display text-base font-bold">Zero-Waste Smart Picks</h3>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Ranked by expiring pantry ingredients, family favorites, and Allergy Sentinel safety:
            </p>
            <div className="space-y-2.5">
              {aiSuggestions.map((sug) => (
                <div
                  key={sug.recipe.id}
                  className="p-3 rounded-2xl bg-[var(--bg-surface-variant)] space-y-1.5"
                >
                  <div className="text-sm font-bold">{sug.recipe.title}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{sug.reasoning}</div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      Saves ~{formatPriceCents(sug.estimatedSavingsCents, state.foodBudget.currencySymbol)}
                    </span>
                    <button
                      onClick={() =>
                        addPlannedMeal({
                          id: `meal_${Date.now()}`,
                          dateString: selectedDate,
                          mealType: sug.mealType,
                          recipeId: sug.recipe.id,
                          customTitle: sug.recipe.title,
                          servingsPlanned: sug.recipe.servings,
                          servingTime: sug.mealType === 'BREAKFAST' ? '08:00' : '18:30',
                          isCompleted: false,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-[11px] font-semibold"
                    >
                      + Add to {selectedDate.slice(5)}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {mealModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-6 space-y-4 shadow-2xl">
              <h3 className="font-serif-display text-lg font-bold">
                Plan Meal for {selectedDate}
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Recipe</label>
                  <select
                    value={mealRecipeId}
                    onChange={(e) => setMealRecipeId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
                  >
                    {state.recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Meal Slot</label>
                    <select
                      value={mealType}
                      onChange={(e) => setMealType(e.target.value as MealType)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
                    >
                      <option value="BREAKFAST">Breakfast</option>
                      <option value="LUNCH">Lunch</option>
                      <option value="DINNER">Dinner</option>
                      <option value="SNACK">Snack</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Servings</label>
                    <input
                      type="number"
                      min={1}
                      max={16}
                      value={mealServings}
                      onChange={(e) => setMealServings(Number(e.target.value) || 4)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setMealModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const rec = state.recipes.find((r) => r.id === mealRecipeId);
                    if (!rec) return;
                    addPlannedMeal({
                      id: `meal_${Date.now()}`,
                      dateString: selectedDate,
                      mealType,
                      recipeId: rec.id,
                      customTitle: rec.title,
                      servingsPlanned: mealServings,
                      servingTime: mealType === 'BREAKFAST' ? '08:00' : mealType === 'LUNCH' ? '12:30' : '18:30',
                      isCompleted: false,
                    });
                    setMealModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                >
                  Save to Plan
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Tab 2: Cookbook
  if (activeTab === 2) {
    const filteredRecipes = state.recipes.filter((r) =>
      cookbookCat === 'ALL'
        ? true
        : cookbookCat === 'FAVORITES'
        ? r.isFavorite
        : r.category === cookbookCat
    );

    const handleImportSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!importInput.trim()) return;
      setImporting(true);
      const res = await importRecipeUniversal({
        mode: importMode === 'pdf' ? 'text' : importMode,
        url: importMode === 'url' ? importInput.trim() : undefined,
        text: importMode !== 'url' ? importInput.trim() : undefined,
      });
      res.recipes.forEach((r) => saveRecipe(r));
      showBanner(res.statusNote);
      setImporting(false);
      setImportInput('');
      setShowImporter(false);
    };

    const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImporting(true);
      const buffer = await file.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));
      const res = await importRecipeUniversal({
        mode: 'pdf',
        pdfBase64: base64,
        fileName: file.name,
      });
      res.recipes.forEach((r) => saveRecipe(r));
      showBanner(res.statusNote);
      setImporting(false);
      setShowImporter(false);
    };

    const handleCreateManualRecipe = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newRecipeTitle.trim()) return;
      const ingredients = newRecipeIngredientsText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
          const m = /^(\d+(?:\.\d+)?)\s+(\S+)\s+(.+)$/.exec(line);
          return m
            ? { amount: Number(m[1]), unit: m[2], name: m[3] }
            : { amount: 1, unit: 'unit', name: line };
        });
      const instructions = newRecipeStepsText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      saveRecipe({
        id: `rec_${Date.now()}`,
        title: newRecipeTitle.trim(),
        description: newRecipeDesc.trim() || 'Homemade family recipe',
        category: newRecipeCategory,
        prepTimeMinutes: 15,
        cookTimeMinutes: 25,
        servings: 4,
        difficulty: 'Easy',
        estimatedCostCents: 1400,
        ingredients,
        instructions,
        calories: 460,
        proteinGrams: 28,
        carbsGrams: 40,
        fatGrams: 16,
        fiberGrams: 5,
        tags: ['Homemade'],
        isFavorite: false,
        notes: '',
        imageUrl: '/assets/images/img_lemon_chicken_1794371028085.webp',
        cardStyle: DEFAULT_CARD_STYLE,
      });
      showBanner(`Added "${newRecipeTitle.trim()}" to Cookbook`);
      setNewRecipeTitle('');
      setNewRecipeDesc('');
      setShowAddRecipe(false);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-2xl font-bold">Family Cookbook</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Universal recipe importer (URL, YouTube, Samsung Food, PDF, Text) & 47.6mm Printable Cards
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowImporter(true)}
              className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Import Recipe</span>
            </button>
            <button
              onClick={() => setShowAddRecipe(true)}
              className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Recipe</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'FAVORITES', 'BREAKFAST', 'DINNER', 'QUICK_EASY', 'DESSERT'].map((c) => (
            <button
              key={c}
              onClick={() => setCookbookCat(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                cookbookCat === c
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                  : 'bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]'
              }`}
            >
              {c.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRecipes.map((recipe) => {
            const allergy = checkRecipeAllergies(recipe, state.members);
            return (
              <div
                key={recipe.id}
                className="sanctuary-card rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-[var(--bg-surface-variant)]">
                    <img
                      src={recipe.imageUrl || '/assets/images/img_lemon_chicken_1794371028085.webp'}
                      alt={recipe.title}
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => toggleRecipeFavorite(recipe.id)}
                      className="absolute top-3 right-3 p-2 rounded-full bg-black/45 text-white hover:bg-black/65"
                      aria-label="Toggle favorite"
                    >
                      <Heart
                        className={`w-4 h-4 ${recipe.isFavorite ? 'fill-rose-500 text-rose-500' : ''}`}
                      />
                    </button>
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/55 text-white text-[11px] font-semibold">
                      {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min • {recipe.calories} kcal
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <h3
                      onClick={() => openRecipeDetail(recipe.id)}
                      className="font-serif-display text-lg font-bold cursor-pointer hover:text-[var(--accent-primary)]"
                    >
                      {recipe.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                      {recipe.description}
                    </p>
                    {allergy.hasConflict ? (
                      <div className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> {allergy.summaryText}
                      </div>
                    ) : (
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                        ✓ Allergy-Safe for Household
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 flex items-center gap-2">
                  <button
                    onClick={() => openRecipeDetail(recipe.id)}
                    className="flex-1 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold flex items-center justify-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Details
                  </button>
                  <button
                    onClick={() => openCookingMode(recipe.id)}
                    className="flex-1 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                  >
                    Cook Now
                  </button>
                  <button
                    onClick={() => setDesignerRecipe(recipe)}
                    title="47.6mm Meal Board Card Designer"
                    className="p-2 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                  >
                    <Palette className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {designerRecipe && (
          <MealBoardCardDesignerModal
            recipe={designerRecipe}
            onClose={() => setDesignerRecipe(null)}
          />
        )}

        {showImporter && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-6 space-y-4 shadow-2xl">
              <h3 className="font-serif-display text-xl font-bold">
                Universal AI Recipe Importer
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(['url', 'text', 'pdf'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setImportMode(m)}
                    className={`py-2 rounded-xl text-xs font-semibold uppercase ${
                      importMode === m
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                        : 'bg-[var(--bg-surface-variant)]'
                    }`}
                  >
                    {m === 'url' ? 'Web / YouTube' : m === 'text' ? 'Paste Text' : 'Upload PDF'}
                  </button>
                ))}
              </div>
              {importMode === 'pdf' ? (
                <div className="p-6 rounded-2xl border-2 border-dashed border-[var(--border-subtle)] text-center space-y-2">
                  <p className="text-xs text-[var(--text-secondary)]">
                    Select a cookbook or recipe PDF to extract structured ingredients & steps.
                  </p>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handlePdfUpload}
                    disabled={importing}
                    className="text-xs"
                  />
                </div>
              ) : (
                <form onSubmit={handleImportSubmit} className="space-y-3">
                  {importMode === 'url' ? (
                    <input
                      required
                      type="url"
                      value={importInput}
                      onChange={(e) => setImportInput(e.target.value)}
                      placeholder="https://... (Recipe Website, YouTube, or Samsung Food link)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
                    />
                  ) : (
                    <textarea
                      required
                      rows={6}
                      value={importInput}
                      onChange={(e) => setImportInput(e.target.value)}
                      placeholder={'Paste recipe title, ingredients, and instructions...\n\nGarlic Butter Salmon\n1.5 lbs Salmon\n2 tbsp Butter\n1. Bake at 400F for 12 minutes.'}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
                    />
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowImporter(false)}
                      className="px-4 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={importing}
                      className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                    >
                      {importing ? 'Extracting...' : 'Extract & Save Recipe'}
                    </button>
                  </div>
                </form>
              )}
              {importMode === 'pdf' && (
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowImporter(false)}
                    className="px-4 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {showAddRecipe && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleCreateManualRecipe}
              className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-6 space-y-3 shadow-2xl"
            >
              <h3 className="font-serif-display text-xl font-bold">Add Family Recipe</h3>
              <input
                required
                value={newRecipeTitle}
                onChange={(e) => setNewRecipeTitle(e.target.value)}
                placeholder="Recipe title"
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={newRecipeDesc}
                  onChange={(e) => setNewRecipeDesc(e.target.value)}
                  placeholder="Short description"
                  className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
                />
                <select
                  value={newRecipeCategory}
                  onChange={(e) => setNewRecipeCategory(e.target.value as RecipeCategory)}
                  className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
                >
                  <option value="BREAKFAST">Breakfast</option>
                  <option value="LUNCH">Lunch</option>
                  <option value="DINNER">Dinner</option>
                  <option value="QUICK_EASY">Quick & Easy</option>
                  <option value="DESSERT">Dessert</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Ingredients (one per line)</label>
                <textarea
                  rows={3}
                  value={newRecipeIngredientsText}
                  onChange={(e) => setNewRecipeIngredientsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Cooking Steps (one per line)</label>
                <textarea
                  rows={3}
                  value={newRecipeStepsText}
                  onChange={(e) => setNewRecipeStepsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddRecipe(false)}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                >
                  Save Recipe
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Tab 3: Pantry & Grocery List
  const filteredInventory = state.inventory.filter(
    (i) => locFilter === 'ALL' || i.location === locFilter
  );
  const unpurchased = state.groceryItems.filter((g) => !g.isPurchased);
  const purchased = state.groceryItems.filter((g) => g.isPurchased);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 bg-[var(--bg-surface-variant)] p-1 rounded-2xl">
          <button
            onClick={() => setPantryTab('INVENTORY')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${
              pantryTab === 'INVENTORY'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Pantry & Fridge ({state.inventory.length})
          </button>
          <button
            onClick={() => setPantryTab('GROCERY')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${
              pantryTab === 'GROCERY'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Shopping List ({unpurchased.length} needed)
          </button>
        </div>

        <button
          onClick={() => setSubScreen('FOOD_WASTE')}
          className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-xs font-semibold"
        >
          Waste & Rescue Log ({state.wasteRecords.length})
        </button>
      </div>

      {pantryTab === 'INVENTORY' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'FRIDGE', 'PANTRY', 'FREEZER', 'SPICE_RACK'].map((loc) => (
              <button
                key={loc}
                onClick={() => setLocFilter(loc)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  locFilter === loc
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]'
                }`}
              >
                {loc.replace('_', ' ')}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newInvName.trim()) return;
              saveInventoryItem({
                id: `inv_${Date.now()}`,
                name: newInvName.trim(),
                category: 'PANTRY_DRY',
                location: newInvLoc,
                quantity: Number(newInvQty) || 1,
                unit: newInvUnit.trim() || 'unit',
                minQuantity: 1,
                expirationDate: addDaysToIsoDate(today, 14),
                purchaseDate: today,
                priceCents: 450,
              });
              setNewInvName('');
              showBanner('Added item to Kitchen Inventory');
            }}
            className="sanctuary-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-5 gap-2"
          >
            <input
              value={newInvName}
              onChange={(e) => setNewInvName(e.target.value)}
              placeholder="Add ingredient to pantry..."
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
            />
            <input
              type="number"
              step="0.25"
              value={newInvQty}
              onChange={(e) => setNewInvQty(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
            />
            <select
              value={newInvLoc}
              onChange={(e) => setNewInvLoc(e.target.value as InventoryLocation)}
              className="px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
            >
              <option value="FRIDGE">Fridge</option>
              <option value="PANTRY">Pantry</option>
              <option value="FREEZER">Freezer</option>
              <option value="SPICE_RACK">Spice Rack</option>
            </select>
            <button
              type="submit"
              className="py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
            >
              + Stock Item
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredInventory.map((item) => {
              const isLow = item.quantity <= item.minQuantity;
              return (
                <div
                  key={item.id}
                  className="sanctuary-card rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold truncate">{item.name}</span>
                      {item.isLeftover && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          Leftover
                        </span>
                      )}
                      {isLow && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400">
                          Low
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {item.location} • {formatExpiryCallout(today, item.expirationDate)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => adjustInventoryQuantity(item.id, -0.5)}
                      className="w-7 h-7 rounded-lg bg-[var(--bg-surface-variant)] font-bold text-sm"
                    >
                      −
                    </button>
                    <span className="text-xs font-bold tabular-nums min-w-[60px] text-center">
                      {formatQuantity(item.quantity)} {item.unit}
                    </span>
                    <button
                      onClick={() => adjustInventoryQuantity(item.id, 0.5)}
                      className="w-7 h-7 rounded-lg bg-[var(--bg-surface-variant)] font-bold text-sm"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => autoGenerateGroceriesFromPlan()}
              className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <CalendarPlus className="w-4 h-4" /> Auto-Fill from Meal Plan
            </button>
            <button
              onClick={() => movePurchasedGroceriesToPantry()}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Move Checked ({purchased.length}) to Pantry
            </button>
            {purchased.length > 0 && (
              <button
                onClick={clearPurchasedGroceries}
                className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
              >
                Clear Checked
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newGrocName.trim()) return;
              addGroceryItem({
                name: newGrocName.trim(),
                category: newGrocCat,
                quantity: Number(newGrocQty) || 1,
                unit: 'item',
                estimatedCostCents: 399,
                isPurchased: false,
                sourceLabel: 'Manual',
              });
              setNewGrocName('');
            }}
            className="sanctuary-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-2"
          >
            <input
              value={newGrocName}
              onChange={(e) => setNewGrocName(e.target.value)}
              placeholder="Add grocery item..."
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
            />
            <select
              value={newGrocCat}
              onChange={(e) => setNewGrocCat(e.target.value as GroceryCategory)}
              className="px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
            >
              <option value="PRODUCE">Produce</option>
              <option value="DAIRY_EGGS">Dairy & Eggs</option>
              <option value="MEAT_SEAFOOD">Meat & Seafood</option>
              <option value="PANTRY_DRY">Pantry Dry</option>
              <option value="HOUSEHOLD_SUPPLIES">Supplies</option>
            </select>
            <button
              type="submit"
              className="py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
            >
              + Add Item
            </button>
          </form>

          <div className="space-y-2">
            {[...unpurchased, ...purchased].map((item) => (
              <div
                key={item.id}
                className={`sanctuary-card rounded-2xl p-3.5 flex items-center justify-between gap-3 ${
                  item.isPurchased ? 'opacity-60' : ''
                }`}
              >
                <button
                  onClick={() => toggleGroceryPurchased(item.id)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1"
                >
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      item.isPurchased
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-[var(--text-secondary)]'
                    }`}
                  >
                    {item.isPurchased && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <div className="min-w-0">
                    <div className={`text-sm font-semibold ${item.isPurchased ? 'line-through' : ''}`}>
                      {item.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {formatQuantity(item.quantity)} {item.unit} • {item.category.replace('_', ' ')}
                      {item.sourceLabel ? ` • ${item.sourceLabel}` : ''}
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-3 shrink-0">
                  {state.appSettings.showPricesInLists && (
                    <span className="text-xs font-semibold tabular-nums">
                      {formatPriceCents(item.estimatedCostCents, state.foodBudget.currencySymbol)}
                    </span>
                  )}
                  <button
                    onClick={() => deleteGroceryItem(item.id)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
