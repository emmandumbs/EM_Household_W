import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Palette,
  Play,
  Pause,
  RotateCcw,
  Users,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { checkRecipeAllergies } from '../engines/allergySentinel';
import { convertIngredientDisplay, formatQuantity, todayIsoDate } from '../engines/unitConverter';
import { MealBoardCardDesignerModal } from '../components/MealBoardCardDesigner';
import type { RecipeDisplayUnits } from '../types';

export const RecipeDetailScreen: React.FC = () => {
  const {
    state,
    selectedRecipeId,
    setSubScreen,
    openCookingMode,
    addPlannedMeal,
  } = useFamilyOS();

  const recipe =
    state.recipes.find((r) => r.id === selectedRecipeId) || state.recipes[0];
  const [servings, setServings] = useState(recipe?.servings || 4);
  const [unitOverride, setUnitOverride] = useState<RecipeDisplayUnits>(
    state.appSettings.recipeDisplayUnits
  );
  const [showDesigner, setShowDesigner] = useState(false);

  if (!recipe) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm">Recipe not found.</p>
        <button onClick={() => setSubScreen('NONE')} className="mt-3 text-xs underline">
          Return
        </button>
      </div>
    );
  }

  const scale = servings / Math.max(recipe.servings, 1);
  const allergy = checkRecipeAllergies(recipe, state.members);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => setSubScreen('NONE')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Cookbook
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowDesigner(true)}
            className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold flex items-center gap-1.5"
          >
            <Palette className="w-4 h-4 text-[var(--accent-primary)]" /> 47.6mm Print Card
          </button>
          <button
            onClick={() =>
              addPlannedMeal({
                id: `meal_${Date.now()}`,
                dateString: todayIsoDate(),
                mealType: recipe.category === 'BREAKFAST' ? 'BREAKFAST' : 'DINNER',
                recipeId: recipe.id,
                customTitle: recipe.title,
                servingsPlanned: servings,
                servingTime: '18:30',
                isCompleted: false,
              })
            }
            className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold"
          >
            + Plan Today
          </button>
          <button
            onClick={() => openCookingMode(recipe.id)}
            className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
          >
            <Play className="w-4 h-4" /> Start Cooking Mode
          </button>
        </div>
      </div>

      <div className="sanctuary-card rounded-3xl overflow-hidden">
        {recipe.imageUrl && (
          <img
            src={recipe.imageUrl}
            alt={recipe.title}
            className="w-full h-56 sm:h-64 object-cover"
          />
        )}
        <div className="p-6 space-y-4">
          <h2 className="font-serif-display text-2xl sm:text-3xl font-bold">{recipe.title}</h2>
          <p className="text-sm text-[var(--text-secondary)]">{recipe.description}</p>

          {allergy.hasConflict && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{allergy.summaryText}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-2xl bg-[var(--bg-surface-variant)] text-center">
              <div className="text-[11px] text-[var(--text-secondary)]">Total Time</div>
              <div className="text-base font-bold">
                {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--bg-surface-variant)] text-center">
              <div className="text-[11px] text-[var(--text-secondary)]">Calories / Srv</div>
              <div className="text-base font-bold tabular-nums">{recipe.calories} kcal</div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--bg-surface-variant)] text-center">
              <div className="text-[11px] text-[var(--text-secondary)]">Macros (P/C/F)</div>
              <div className="text-base font-bold tabular-nums">
                {recipe.proteinGrams}/{recipe.carbsGrams}/{recipe.fatGrams}g
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--bg-surface-variant)] flex items-center justify-center gap-2">
              <Users className="w-4 h-4 text-[var(--accent-primary)]" />
              <button
                onClick={() => setServings((s) => Math.max(1, s - 1))}
                className="w-6 h-6 rounded bg-[var(--bg-surface)] font-bold"
              >
                -
              </button>
              <span className="text-sm font-bold tabular-nums">{servings} srv</span>
              <button
                onClick={() => setServings((s) => Math.min(20, s + 1))}
                className="w-6 h-6 rounded bg-[var(--bg-surface)] font-bold"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="sanctuary-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif-display text-lg font-bold">Scaled Ingredients</h3>
            <select
              value={unitOverride}
              onChange={(e) => setUnitOverride(e.target.value as RecipeDisplayUnits)}
              className="px-2.5 py-1 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-medium"
            >
              <option value="SYSTEM_DEFAULT">Default Units</option>
              <option value="US_CUPS_SPOONS">US Cups & Spoons</option>
              <option value="METRIC_WEIGHT">Metric (g / ml)</option>
              <option value="BAKERS_GRAMS">Baker&apos;s Grams</option>
              <option value="UK_IMPERIAL">UK Imperial</option>
            </select>
          </div>
          <ul className="space-y-2">
            {recipe.ingredients.map((ing, i) => {
              const conv = convertIngredientDisplay(
                ing.amount * scale,
                ing.unit,
                ing.name,
                state.appSettings.measurementSystem,
                unitOverride
              );
              return (
                <li
                  key={i}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface-variant)] text-sm"
                >
                  <span className="font-medium">{ing.name}</span>
                  <span className="font-bold tabular-nums text-[var(--accent-primary)]">
                    {formatQuantity(conv.amount)} {conv.unit}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="sanctuary-card rounded-3xl p-5 space-y-3">
          <h3 className="font-serif-display text-lg font-bold">Cooking Instructions</h3>
          <ol className="space-y-3">
            {recipe.instructions.map((step, i) => (
              <li
                key={i}
                className="flex items-start gap-3 p-3 rounded-2xl bg-[var(--bg-surface-variant)] text-sm"
              >
                <span className="w-6 h-6 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {showDesigner && (
        <MealBoardCardDesignerModal
          recipe={recipe}
          onClose={() => setShowDesigner(false)}
        />
      )}
    </div>
  );
};

export const CookingModeScreen: React.FC = () => {
  const { state, selectedRecipeId, setSubScreen, showBanner } = useFamilyOS();
  const recipe =
    state.recipes.find((r) => r.id === selectedRecipeId) || state.recipes[0];
  const [activeStep, setActiveStep] = useState(0);
  const [checkedIngs, setCheckedIngs] = useState<Set<number>>(new Set());
  const [timerSeconds, setTimerSeconds] = useState((recipe?.cookTimeMinutes || 15) * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          showBanner('Kitchen Timer Finished!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, showBanner]);

  if (!recipe) return null;

  const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const secs = String(timerSeconds % 60).padStart(2, '0');

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => setSubScreen('RECIPE_DETAIL')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Exit Cooking Mode
        </button>
        <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[var(--accent-primary-soft)]">
          <Clock className="w-4 h-4 text-[var(--accent-primary)]" />
          <span className="font-mono text-base font-bold tabular-nums">
            {mins}:{secs}
          </span>
          <button
            onClick={() => setTimerRunning((r) => !r)}
            className="p-1 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
          >
            {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => {
              setTimerRunning(false);
              setTimerSeconds((recipe.cookTimeMinutes || 15) * 60);
            }}
            className="p-1 rounded-lg bg-[var(--bg-surface)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="sanctuary-card rounded-3xl p-6 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase text-[var(--accent-primary)]">
            Hands-Free Kitchen Assistant • Step {activeStep + 1} of {recipe.instructions.length}
          </span>
          <h2 className="font-serif-display text-2xl font-bold mt-1">{recipe.title}</h2>
        </div>

        <div className="p-6 rounded-2xl bg-[var(--bg-surface-variant)] text-lg sm:text-xl font-medium leading-relaxed">
          {recipe.instructions[activeStep] || 'Plate cleanly and enjoy together!'}
        </div>

        <div className="flex items-center justify-between">
          <button
            disabled={activeStep === 0}
            onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
            className="px-4 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold disabled:opacity-40"
          >
            Previous Step
          </button>
          {activeStep < recipe.instructions.length - 1 ? (
            <button
              onClick={() => setActiveStep((s) => s + 1)}
              className="px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
            >
              Next Step →
            </button>
          ) : (
            <button
              onClick={() => {
                showBanner(`Finished cooking "${recipe.title}"!`);
                setSubScreen('NONE');
              }}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> Finish Dish
            </button>
          )}
        </div>
      </div>

      <div className="sanctuary-card rounded-3xl p-5 space-y-3">
        <h3 className="font-serif-display text-base font-bold">Prep Mise-en-Place Checklist</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {recipe.ingredients.map((ing, idx) => {
            const done = checkedIngs.has(idx);
            return (
              <button
                key={idx}
                onClick={() =>
                  setCheckedIngs((prev) => {
                    const next = new Set(prev);
                    if (next.has(idx)) next.delete(idx);
                    else next.add(idx);
                    return next;
                  })
                }
                className={`p-3 rounded-xl text-left text-xs font-medium flex items-center justify-between ${
                  done ? 'bg-emerald-500/15 line-through opacity-70' : 'bg-[var(--bg-surface-variant)]'
                }`}
              >
                <span>{ing.name}</span>
                <span className="font-bold">
                  {formatQuantity(ing.amount)} {ing.unit}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
