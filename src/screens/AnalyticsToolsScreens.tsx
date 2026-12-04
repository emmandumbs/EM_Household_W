import React, { useMemo, useState } from 'react';
import {
  Apple,
  BarChart3,
  ChefHat,
  Flame,
  Leaf,
  Send,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { askAiKitchenAssistant, generateDeterministicMealRecommendations } from '../engines/aiClients';
import { formatPriceCents, todayIsoDate } from '../engines/unitConverter';
import type { WasteReason } from '../types';

export const NutritionScreen: React.FC = () => {
  const { state, activeMember, openRecipeDetail } = useFamilyOS();

  const today = todayIsoDate();
  const todayMeals = state.plannedMeals.filter((m) => m.dateString === today);
  const recipeMap = new Map(state.recipes.map((r) => [r.id, r]));

  const macroTotals = todayMeals.reduce(
    (acc, m) => {
      const r = m.recipeId ? recipeMap.get(m.recipeId) : undefined;
      if (!r) return acc;
      return {
        calories: acc.calories + r.calories,
        protein: acc.protein + r.proteinGrams,
        carbs: acc.carbs + r.carbsGrams,
        fat: acc.fat + r.fatGrams,
        fiber: acc.fiber + r.fiberGrams,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  );

  const calPct = Math.min(
    100,
    Math.round((macroTotals.calories / Math.max(1, activeMember.dailyCalorieTarget)) * 100)
  );
  const protPct = Math.min(
    100,
    Math.round((macroTotals.protein / Math.max(1, activeMember.dailyProteinGrams)) * 100)
  );

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            {activeMember.name}'s Targets
          </div>
          <h1 className="font-serif-display text-2xl font-bold">Household Nutrition & Macros</h1>
        </div>
        <Apple className="w-7 h-7 text-[var(--accent-secondary)]" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="sanctuary-card rounded-3xl p-5 space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span>Planned Calories Today</span>
            <span className="tabular-nums">
              {macroTotals.calories} / {activeMember.dailyCalorieTarget} kcal
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--bg-surface-variant)] overflow-hidden">
            <div style={{ width: `${calPct}%` }} className="h-full bg-[var(--accent-primary)] rounded-full" />
          </div>
        </div>
        <div className="sanctuary-card rounded-3xl p-5 space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span>Planned Protein Today</span>
            <span className="tabular-nums">
              {macroTotals.protein}g / {activeMember.dailyProteinGrams}g
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--bg-surface-variant)] overflow-hidden">
            <div style={{ width: `${protPct}%` }} className="h-full bg-[var(--accent-secondary)] rounded-full" />
          </div>
        </div>
      </div>

      <div className="sanctuary-card rounded-3xl p-5 space-y-3">
        <h2 className="font-semibold text-base">Recipe Nutritional Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.recipes.map((r) => (
            <button
              key={r.id}
              onClick={() => openRecipeDetail(r.id)}
              className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-left flex items-center justify-between gap-3 hover:border-[var(--accent-primary)]"
            >
              <div>
                <div className="font-semibold text-sm">{r.title}</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  {r.proteinGrams}g P • {r.carbsGrams}g C • {r.fatGrams}g F • {r.fiberGrams}g Fiber
                </div>
              </div>
              <span className="text-sm font-bold tabular-nums text-[var(--accent-primary)]">
                {r.calories} kcal
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const BudgetScreen: React.FC = () => {
  const { state, giftBudgetPlan, updateFoodBudget, setSubScreen } = useFamilyOS();
  const currency = state.foodBudget.currencySymbol || '$';

  const activeGroceryTotalCents = state.groceryItems
    .filter((g) => !g.isPurchased)
    .reduce((s, g) => s + g.estimatedCostCents, 0);
  const pantryValueCents = state.inventory.reduce((s, i) => s + i.priceCents, 0);
  const wishlistEstimateCents = state.wishlistItems
    .filter((w) => !w.purchased)
    .reduce((s, w) => s + w.estimatedCostCents, 0);

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            Food, Pantry, Gifts & Space Wishlists
          </div>
          <h1 className="font-serif-display text-2xl font-bold">Household Budgets & Finance</h1>
        </div>
        <Wallet className="w-7 h-7 text-[var(--accent-warm)]" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sanctuary-card rounded-3xl p-4 space-y-1">
          <div className="text-xs text-[var(--text-secondary)]">Weekly Food Budget</div>
          <div className="text-2xl font-bold tabular-nums">
            {formatPriceCents(state.foodBudget.weeklyBudgetCents, currency)}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">
            Open grocery cart: {formatPriceCents(activeGroceryTotalCents, currency)}
          </div>
        </div>
        <div className="sanctuary-card rounded-3xl p-4 space-y-1">
          <div className="text-xs text-[var(--text-secondary)]">Pantry Stock Value</div>
          <div className="text-2xl font-bold tabular-nums text-[var(--accent-secondary)]">
            {formatPriceCents(pantryValueCents, currency)}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">
            {state.inventory.length} tracked kitchen items
          </div>
        </div>
        <div className="sanctuary-card rounded-3xl p-4 space-y-1">
          <div className="text-xs text-[var(--text-secondary)]">Annual Gift Budget</div>
          <div className="text-2xl font-bold tabular-nums text-[var(--accent-primary)]">
            {formatPriceCents(giftBudgetPlan.annualBudgetCents, currency)}
          </div>
          <button
            onClick={() => setSubScreen('RELATIONSHIPS')}
            className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
          >
            {giftBudgetPlan.totalAllocatedPercent}% allocated →
          </button>
        </div>
        <div className="sanctuary-card rounded-3xl p-4 space-y-1">
          <div className="text-xs text-[var(--text-secondary)]">Space Wishlists Total</div>
          <div className="text-2xl font-bold tabular-nums text-[var(--accent-warm)]">
            {formatPriceCents(wishlistEstimateCents, currency)}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">
            Across all 5 spaces
          </div>
        </div>
      </div>

      <div className="sanctuary-card rounded-3xl p-5 space-y-4">
        <h2 className="font-semibold text-base">Adjust Budget Targets</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="space-y-1 text-xs font-semibold">
            <span>Weekly Food Target ({currency})</span>
            <input
              type="number"
              min="0"
              step="10"
              value={Math.round(state.foodBudget.weeklyBudgetCents / 100)}
              onChange={(e) =>
                updateFoodBudget((b) => ({
                  ...b,
                  weeklyBudgetCents: Math.max(0, Math.round((parseFloat(e.target.value) || 0) * 100)),
                }))
              }
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-bold tabular-nums"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>Monthly Food Target ({currency})</span>
            <input
              type="number"
              min="0"
              step="25"
              value={Math.round(state.foodBudget.monthlyBudgetCents / 100)}
              onChange={(e) =>
                updateFoodBudget((b) => ({
                  ...b,
                  monthlyBudgetCents: Math.max(0, Math.round((parseFloat(e.target.value) || 0) * 100)),
                }))
              }
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-bold tabular-nums"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>Annual Gift Budget ({currency})</span>
            <input
              type="number"
              min="0"
              step="50"
              value={Math.round(state.foodBudget.annualGiftBudgetCents / 100)}
              onChange={(e) =>
                updateFoodBudget((b) => ({
                  ...b,
                  annualGiftBudgetCents: Math.max(0, Math.round((parseFloat(e.target.value) || 0) * 100)),
                }))
              }
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-bold tabular-nums"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

export const FoodWasteScreen: React.FC = () => {
  const { state, logFoodWaste } = useFamilyOS();
  const currency = state.foodBudget.currencySymbol || '$';

  const [itemName, setItemName] = useState('');
  const [qty, setQty] = useState('1');
  const [unit, setUnit] = useState('unit');
  const [lossUsd, setLossUsd] = useState('3.50');
  const [reason, setReason] = useState<WasteReason>('EXPIRED');

  const totalLossCents = state.wasteRecords.reduce((s, r) => s + r.estimatedLossCents, 0);

  const handleLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    logFoodWaste({
      itemName: itemName.trim(),
      quantity: Math.max(0.1, parseFloat(qty) || 1),
      unit: unit.trim() || 'unit',
      estimatedLossCents: Math.max(0, Math.round((parseFloat(lossUsd) || 0) * 100)),
      reason,
    });
    setItemName('');
  };

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            Zero-Waste Kitchen Rescue
          </div>
          <h1 className="font-serif-display text-2xl font-bold">Food Waste Tracker</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Logged waste total: <strong className="tabular-nums">{formatPriceCents(totalLossCents, currency)}</strong> across{' '}
            {state.wasteRecords.length} record(s).
          </p>
        </div>
        <Leaf className="w-7 h-7 text-[var(--accent-secondary)]" />
      </div>

      <form onSubmit={handleLog} className="sanctuary-card rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3">
        <input
          type="text"
          required
          value={itemName}
          onChange={(e) => setItemName(e.target.value)}
          placeholder="Discarded food item"
          className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
        />
        <div className="flex gap-2">
          <input
            type="number"
            step="0.1"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className="w-20 px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
          />
          <input
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="unit"
            className="flex-1 px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
          />
        </div>
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value as WasteReason)}
          className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
        >
          <option value="EXPIRED">Expired</option>
          <option value="SPOILED">Spoiled</option>
          <option value="LEFTOVER_DISCARDED">Leftover Discarded</option>
          <option value="BURNT_OR_COOK_ERROR">Cook Error</option>
          <option value="OTHER">Other</option>
        </select>
        <div className="flex gap-2">
          <input
            type="number"
            step="0.5"
            value={lossUsd}
            onChange={(e) => setLossUsd(e.target.value)}
            placeholder="$"
            className="w-20 px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
          />
          <button
            type="submit"
            className="flex-1 px-3 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
          >
            Log
          </button>
        </div>
      </form>

      <div className="space-y-2.5">
        {state.wasteRecords.map((rec) => (
          <div
            key={rec.id}
            className="sanctuary-card rounded-2xl p-4 flex items-center justify-between text-xs"
          >
            <div className="flex items-center gap-3">
              <Trash2 className="w-4 h-4 text-rose-500" />
              <div>
                <div className="font-semibold text-sm">{rec.itemName}</div>
                <div className="text-[var(--text-secondary)]">
                  {rec.quantity} {rec.unit} • {rec.reason.replace('_', ' ')} • {rec.dateString}
                </div>
              </div>
            </div>
            <span className="font-bold tabular-nums text-rose-500">
              {formatPriceCents(rec.estimatedLossCents, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ReportsScreen: React.FC = () => {
  const { state } = useFamilyOS();

  const completedChores = state.chores.filter((c) => !c.isDeleted && c.status === 'COMPLETED').length;
  const totalPoints = state.members.reduce((s, m) => s + m.pointsBalance, 0);
  const cleanGarments = state.wardrobeItems.filter(
    (w) => w.status === 'CLEAN' || w.status === 'WORN_READY'
  ).length;
  const totalStudyMinutes = state.studySessions.reduce((s, l) => s + l.durationMinutes, 0);

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            Cross-Space Sanctuary Health
          </div>
          <h1 className="font-serif-display text-2xl font-bold">Household Reports & Pulse</h1>
        </div>
        <BarChart3 className="w-7 h-7 text-[var(--accent-primary)]" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sanctuary-card rounded-3xl p-4">
          <div className="text-xs text-[var(--text-secondary)]">Recipes & Meals Planned</div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {state.recipes.length} / {state.plannedMeals.length}
          </div>
        </div>
        <div className="sanctuary-card rounded-3xl p-4">
          <div className="text-xs text-[var(--text-secondary)]">Chores Done / Points Pool</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-[var(--accent-secondary)]">
            {completedChores} / {totalPoints} pts
          </div>
        </div>
        <div className="sanctuary-card rounded-3xl p-4">
          <div className="text-xs text-[var(--text-secondary)]">Wearable Wardrobe</div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {cleanGarments} / {state.wardrobeItems.length}
          </div>
        </div>
        <div className="sanctuary-card rounded-3xl p-4">
          <div className="text-xs text-[var(--text-secondary)]">Focus Study Logged</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-[var(--accent-primary)]">
            {totalStudyMinutes} min
          </div>
        </div>
      </div>

      <div className="sanctuary-card rounded-3xl p-5 space-y-3">
        <h2 className="font-semibold text-base">Member Leaderboard & Wellness Streaks</h2>
        <div className="space-y-2.5">
          {state.members.map((m) => (
            <div
              key={m.id}
              className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{m.avatarEmoji}</span>
                <div>
                  <div className="font-semibold text-sm">{m.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{m.role}</div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-bold tabular-nums">
                <Flame className="w-3.5 h-3.5" /> {m.pointsBalance} pts
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AiAssistantScreen: React.FC = () => {
  const { state, activeMember, openRecipeDetail } = useFamilyOS();

  const [promptInput, setPromptInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'assistant' | 'user'; text: string }>>([
    {
      role: 'assistant',
      text: `Hello ${activeMember.name}! Ask me for zero-waste leftover meal ideas, allergy-safe substitutions, or weekly dinner balancing for ${state.householdName}.`,
    },
  ]);

  const smartRecs = useMemo(
    () =>
      generateDeterministicMealRecommendations(
        state.recipes,
        state.inventory,
        state.members,
        state.foodBudget.weeklyBudgetCents
      ),
    [state.recipes, state.inventory, state.members, state.foodBudget.weeklyBudgetCents]
  );

  const sendQuestion = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setPromptInput('');
    setIsSending(true);
    try {
      const allergies = state.members.flatMap((m) => m.allergies).join(', ') || 'None';
      const stock = state.inventory
        .filter((i) => i.quantity > 0)
        .slice(0, 14)
        .map((i) => `${i.name} (${i.quantity} ${i.unit}, exp ${i.expirationDate || 'N/A'})`)
        .join('; ');
      const context = `Household: ${state.householdName}\nAllergies to avoid: ${allergies}\nPantry & Fridge: ${stock}`;
      const reply = await askAiKitchenAssistant(clean, context);
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            Allergy-Aware Pantry & Meal Intelligence
          </div>
          <h1 className="font-serif-display text-2xl font-bold">AI Kitchen & Household Chef</h1>
        </div>
        <ChefHat className="w-7 h-7 text-[var(--accent-primary)]" />
      </div>

      {/* Zero-Waste Smart Meal Cards */}
      <div className="sanctuary-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
          <Sparkles className="w-4 h-4" /> Top Zero-Waste & Allergy-Safe Picks Tonight
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {smartRecs.map((rec) => (
            <button
              key={rec.recipe.id}
              onClick={() => openRecipeDetail(rec.recipe.id)}
              className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-left hover:border-[var(--accent-primary)]"
            >
              <div className="font-semibold text-sm">{rec.recipe.title}</div>
              <div className="text-xs text-[var(--text-secondary)] mt-1">{rec.reasoning}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Panel */}
      <div className="sanctuary-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            'What can I cook tonight to use expiring ingredients?',
            'Suggest an allergy-safe 20-minute dinner',
            'Plan 3 balanced breakfasts for this week',
          ].map((preset) => (
            <button
              key={preset}
              onClick={() => sendQuestion(preset)}
              className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-medium hover:bg-[var(--accent-primary-soft)]"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-2xl text-sm whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'ml-8 bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                  : 'mr-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)]'
              }`}
            >
              {msg.text}
            </div>
          ))}
          {isSending && (
            <div className="mr-8 p-3 rounded-2xl bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)]">
              Consulting pantry & allergy profiles...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(promptInput);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Ask Chef AI about pantry items, swaps, or meal prep..."
            className="flex-1 px-4 py-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
          />
          <button
            type="submit"
            disabled={isSending}
            className="px-5 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" /> Ask
          </button>
        </form>
      </div>
    </div>
  );
};
