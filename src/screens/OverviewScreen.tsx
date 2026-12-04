import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChefHat,
  HeartHandshake,
  Printer,
  ShoppingCart,
  Sparkles,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { daysBetweenDates, formatExpiryCallout, formatPriceCents, todayIsoDate } from '../engines/unitConverter';
import { checkRecipeAllergies } from '../engines/allergySentinel';

export const OverviewScreen: React.FC = () => {
  const {
    state,
    activeMember,
    setActiveSpace,
    setSubScreen,
    openRecipeDetail,
    completeChoreAction,
    toggleHouseholdNoteCompleted,
    upcomingRelationshipDates,
  } = useFamilyOS();

  const today = todayIsoDate();
  const todaysMeals = state.plannedMeals.filter((m) => m.dateString === today);
  const pendingChores = state.chores.filter((c) => !c.isDeleted && c.status === 'PENDING');
  const awaitingApproval = state.chores.filter(
    (c) => !c.isDeleted && c.status === 'AWAITING_APPROVAL'
  );
  const expiringSoon = state.inventory.filter((i) => {
    if (i.quantity <= 0) return false;
    const d = daysBetweenDates(today, i.expirationDate);
    return i.isLeftover || (d !== null && d <= 3);
  });
  const unpurchasedGroceries = state.groceryItems.filter((g) => !g.isPurchased);
  const openMaintenance = state.maintenanceTasks.filter((t) => t.status !== 'COMPLETED');
  const pinnedNotes = state.householdNotes.filter((n) => !n.completed).slice(0, 4);

  const weeklyGroceryEst = unpurchasedGroceries.reduce((s, g) => s + g.estimatedCostCents, 0);

  return (
    <div className="space-y-6">
      {/* Editorial Hero Banner */}
      <div className="sanctuary-card rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{state.householdName} • Command Pulse</span>
          </div>
          <h2 className="font-serif-display text-2xl sm:text-3xl font-bold tracking-tight">
            Household Sanctuary Overview
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Signed in as <strong>{activeMember.name}</strong> ({activeMember.role}) •{' '}
            {todaysMeals.length} meal(s) planned today • {pendingChores.length} active chore(s)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSubScreen('AI_ASSISTANT')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold hover:opacity-90"
          >
            <ChefHat className="w-4 h-4" />
            <span>AI Kitchen Chef</span>
          </button>
          <button
            onClick={() => setSubScreen('PRINT_CENTER')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--accent-primary-soft)]"
          >
            <Printer className="w-4 h-4" />
            <span>Print Center</span>
          </button>
          <button
            onClick={() => setSubScreen('NUTRITION')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--accent-primary-soft)]"
          >
            <span>Nutrition</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          onClick={() => setActiveSpace('KITCHEN', 1)}
          className="sanctuary-card rounded-2xl p-4 text-left hover:border-[var(--accent-primary)]/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Today&apos;s Meals</span>
            <UtensilsCrossed className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">{todaysMeals.length}</div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            {expiringSoon.length} pantry item(s) to rescue
          </div>
        </button>

        <button
          onClick={() => setActiveSpace('KITCHEN', 3)}
          className="sanctuary-card rounded-2xl p-4 text-left hover:border-[var(--accent-primary)]/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Grocery Basket</span>
            <ShoppingCart className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {unpurchasedGroceries.length} items
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Est. {formatPriceCents(weeklyGroceryEst, state.foodBudget.currencySymbol)}
          </div>
        </button>

        <button
          onClick={() => setActiveSpace('CHORES', 0)}
          className="sanctuary-card rounded-2xl p-4 text-left hover:border-[var(--accent-primary)]/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Chores Pulse</span>
            <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">{pendingChores.length} open</div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            {awaitingApproval.length} awaiting parent review
          </div>
        </button>

        <button
          onClick={() => setSubScreen('RELATIONSHIPS')}
          className="sanctuary-card rounded-2xl p-4 text-left hover:border-[var(--accent-primary)]/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Care Moments</span>
            <HeartHandshake className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {upcomingRelationshipDates.length} soon
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Gift budget {formatPriceCents(state.foodBudget.annualGiftBudgetCents, state.foodBudget.currencySymbol)}/yr
          </div>
        </button>
      </div>

      {/* Main 2-Column Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Meals & Allergy Sentinel */}
        <section className="sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-display text-lg font-bold">Today&apos;s Menu & Rescue Alerts</h3>
            <button
              onClick={() => setActiveSpace('KITCHEN', 1)}
              className="text-xs font-semibold text-[var(--accent-primary)] flex items-center gap-1 hover:underline"
            >
              Full Week <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {todaysMeals.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)] py-4">
                No meals planned for today yet. Open Meal Planner or ask AI Chef.
              </p>
            ) : (
              todaysMeals.map((meal) => {
                const recipe = state.recipes.find((r) => r.id === meal.recipeId);
                const allergy = recipe ? checkRecipeAllergies(recipe, state.members) : null;
                return (
                  <div
                    key={meal.id}
                    onClick={() => recipe && openRecipeDetail(recipe.id)}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--bg-surface-variant)] cursor-pointer hover:ring-1 hover:ring-[var(--accent-primary)]/40 transition-all"
                  >
                    {recipe?.imageUrl && (
                      <img
                        src={recipe.imageUrl}
                        alt={meal.customTitle}
                        className="w-12 h-12 rounded-xl object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                          {meal.mealType} • {meal.servingTime}
                        </span>
                        {meal.isCompleted && (
                          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            Cooked
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-semibold truncate mt-0.5">
                        {meal.customTitle}
                      </div>
                      {allergy?.hasConflict && (
                        <div className="text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1 mt-0.5">
                          <AlertTriangle className="w-3 h-3" /> {allergy.summaryText}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {expiringSoon.length > 0 && (
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-1.5">
              <div className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Fridge & Pantry Rescue Watch ({expiringSoon.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {expiringSoon.slice(0, 4).map((item) => (
                  <span
                    key={item.id}
                    className="text-[11px] px-2 py-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  >
                    {item.name} • {formatExpiryCallout(today, item.expirationDate)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Priority Chores & Rotations */}
        <section className="sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-display text-lg font-bold">Priority Household Chores</h3>
            <button
              onClick={() => setActiveSpace('CHORES', 0)}
              className="text-xs font-semibold text-[var(--accent-primary)] flex items-center gap-1 hover:underline"
            >
              Chores Board <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {pendingChores.slice(0, 4).map((chore) => (
              <div
                key={chore.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-surface-variant)]"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{chore.title}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {chore.assignedMemberName || 'Open Claim'} • {chore.dueTime} • +{chore.points} pts
                  </div>
                </div>
                <button
                  onClick={() => completeChoreAction(chore.id)}
                  className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold shrink-0 hover:opacity-90"
                >
                  Done
                </button>
              </div>
            ))}
            {pendingChores.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)] py-4">
                All active chores are completed or awaiting approval!
              </p>
            )}
          </div>
        </section>

        {/* Family Notes & Maintenance Pulse */}
        <section className="sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-display text-lg font-bold">Pinboard Notes & Home Care</h3>
            <button
              onClick={() => setSubScreen('HOME_MAINTENANCE')}
              className="text-xs font-semibold text-[var(--accent-primary)] flex items-center gap-1 hover:underline"
            >
              Maintenance <Wrench className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            {pinnedNotes.map((note) => (
              <div
                key={note.id}
                className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-surface-variant)]"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold">{note.title}</div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">{note.content}</div>
                </div>
                <button
                  onClick={() => toggleHouseholdNoteCompleted(note.id)}
                  className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:opacity-80 shrink-0"
                >
                  Check Off
                </button>
              </div>
            ))}
            {openMaintenance.slice(0, 2).map((task) => (
              <div
                key={task.id}
                onClick={() => setSubScreen('HOME_MAINTENANCE')}
                className="flex items-center justify-between p-2.5 rounded-xl border border-[var(--border-subtle)] text-xs cursor-pointer hover:bg-[var(--bg-surface-variant)]"
              >
                <span className="font-medium">
                  🔧 {task.title} ({task.systemCategory})
                </span>
                <span className="text-[var(--text-secondary)]">Due {task.dueDateString}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Shared Calendar & Upcoming Celebrations */}
        <section className="sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-display text-lg font-bold">Calendar & Celebrations</h3>
            <button
              onClick={() => setSubScreen('REMINDERS_CALENDAR')}
              className="text-xs font-semibold text-[var(--accent-primary)] flex items-center gap-1 hover:underline"
            >
              Open Calendar <CalendarDays className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            {state.calendarEvents.slice(0, 3).map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-[var(--bg-surface-variant)]"
              >
                <div>
                  <div className="text-xs font-bold">{ev.title}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {ev.locationOrNote || ev.memberNamesSummary}
                  </div>
                </div>
                <span className="text-xs font-semibold text-[var(--accent-primary)] shrink-0">
                  {ev.dateString}
                </span>
              </div>
            ))}
            {upcomingRelationshipDates.slice(0, 2).map((rel) => (
              <div
                key={rel.id}
                onClick={() => setSubScreen('RELATIONSHIPS')}
                className="flex items-center justify-between p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs cursor-pointer"
              >
                <span className="font-semibold">🎂 {rel.title}</span>
                <span>
                  {rel.daysUntil === 0 ? 'Today' : `In ${rel.daysUntil}d`}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
