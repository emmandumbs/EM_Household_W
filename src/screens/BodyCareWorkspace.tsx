import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  Plus,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { SpaceWishlistView } from './SpaceWishlistScreen';
import { assessProductExpiry } from '../engines/wardrobeBodyCareEngine';
import { addDaysToIsoDate, formatPriceCents, todayIsoDate } from '../engines/unitConverter';
import type { BodyCareCategory, BodyCarePeriod, StockLevel } from '../types';

export const BodyCareWorkspace: React.FC = () => {
  const {
    state,
    spaceTabs,
    activeMember,
    saveBodyCareRoutine,
    completeBodyCareRoutineAction,
    saveBodyCareProduct,
    addBodyCareRefillToGrocery,
    showBanner,
  } = useFamilyOS();

  const activeTab = spaceTabs.BODY_CARE;
  const currency = state.foodBudget.currencySymbol || '$';
  const today = todayIsoDate();

  const [showAddRoutine, setShowAddRoutine] = useState(false);
  const [rTitle, setRTitle] = useState('');
  const [rPeriod, setRPeriod] = useState<BodyCarePeriod>('MORNING');
  const [rCategory, setRCategory] = useState<BodyCareCategory>('FACE');
  const [rStepsText, setRStepsText] = useState('Cleanse\nHydrating Serum\nMoisturizer');

  const [showAddProduct, setShowAddProduct] = useState(false);
  const [pName, setPName] = useState('');
  const [pBrand, setPBrand] = useState('');
  const [pCategory, setPCategory] = useState<BodyCareCategory>('FACE');
  const [pLocation, setPLocation] = useState('Primary Vanity');
  const [pStock, setPStock] = useState<StockLevel>('FULL');
  const [pPaoMonths, setPPaoMonths] = useState('12');

  const refillOrExpiring = useMemo(() => {
    return state.bodyCareProducts
      .map((p) => ({ product: p, expiry: assessProductExpiry(p, today, 45) }))
      .filter(
        ({ product, expiry }) =>
          product.stockLevel === 'LOW' ||
          product.stockLevel === 'EMPTY' ||
          expiry.state !== 'FRESH'
      );
  }, [state.bodyCareProducts, today]);

  const handleAddRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rTitle.trim()) return;
    const steps = rStepsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    saveBodyCareRoutine({
      id: `bc_rout_${Math.random().toString(36).slice(2, 9)}`,
      title: rTitle.trim(),
      period: rPeriod,
      category: rCategory,
      ownerMemberId: activeMember.id,
      ownerMemberName: activeMember.name,
      steps: steps.length ? steps : ['Complete ritual steps'],
      scheduledDaysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      reminderTime: rPeriod === 'MORNING' ? '07:30' : '21:00',
      estimatedMinutes: Math.max(3, steps.length * 2),
      streakDays: 0,
      lastCompletedDateString: '',
      notes: '',
      isPrivate: false,
    });
    setRTitle('');
    setShowAddRoutine(false);
    showBanner(`Saved ritual "${rTitle.trim()}"`);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const pao = Math.max(1, parseInt(pPaoMonths, 10) || 12);
    saveBodyCareProduct({
      id: `bc_prod_${Math.random().toString(36).slice(2, 9)}`,
      name: pName.trim(),
      brand: pBrand.trim(),
      category: pCategory,
      ownerMemberId: activeMember.id,
      ownerMemberName: activeMember.name,
      storageLocation: pLocation.trim() || 'Bathroom Shelf',
      stockLevel: pStock,
      openedDateString: today,
      paoMonths: pao,
      expiryDateString: addDaysToIsoDate(today, pao * 30),
      activeIngredients: '',
      estimatedCostCents: 2400,
      notes: '',
      isPrivate: false,
    });
    setPName('');
    setPBrand('');
    setShowAddProduct(false);
    showBanner(`Added "${pName.trim()}" to Bathroom Shelf`);
  };

  return (
    <div className="space-y-6">
      {activeTab === 0 && (
        <div className="space-y-5">
          <div className="sanctuary-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif-display text-2xl font-bold">Daily Body Care Rituals</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Step-by-step morning, evening, and weekly care routines with streak rewards (+10 pts).
              </p>
            </div>
            <button
              onClick={() => setShowAddRoutine((v) => !v)}
              className="px-4 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> New Ritual
            </button>
          </div>

          {showAddRoutine && (
            <form onSubmit={handleAddRoutine} className="sanctuary-card rounded-3xl p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={rTitle}
                  onChange={(e) => setRTitle(e.target.value)}
                  placeholder="Ritual name"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <select
                  value={rPeriod}
                  onChange={(e) => setRPeriod(e.target.value as BodyCarePeriod)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                >
                  <option value="MORNING">Morning</option>
                  <option value="EVENING">Evening</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="AS_NEEDED">As Needed</option>
                </select>
                <select
                  value={rCategory}
                  onChange={(e) => setRCategory(e.target.value as BodyCareCategory)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                >
                  <option value="FACE">Face</option>
                  <option value="BODY">Body</option>
                  <option value="HAIR">Hair</option>
                  <option value="ORAL">Oral</option>
                  <option value="WELLNESS">Wellness</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={rStepsText}
                onChange={(e) => setRStepsText(e.target.value)}
                placeholder="One step per line..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Save Ritual
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.bodyCareRoutines.map((routine) => {
              const doneToday = routine.lastCompletedDateString === today;
              return (
                <div key={routine.id} className="sanctuary-card rounded-3xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                        {routine.period} • {routine.category} • {routine.reminderTime}
                      </div>
                      <h3 className="font-serif-display text-lg font-bold">{routine.title}</h3>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold">
                      <Flame className="w-3.5 h-3.5" /> {routine.streakDays}d
                    </span>
                  </div>

                  <ol className="space-y-1.5 text-xs">
                    {routine.steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[var(--bg-surface-variant)] text-[10px] font-bold flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <span className="pt-0.5">{step}</span>
                      </li>
                    ))}
                  </ol>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                    <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                      <Clock className="w-3.5 h-3.5" /> ~{routine.estimatedMinutes} min
                    </span>
                    <button
                      onClick={() => completeBodyCareRoutineAction(routine.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                        doneToday
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {doneToday ? 'Done Today (+10 pts)' : 'Complete Ritual'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 1 && (
        <div className="space-y-5">
          <div className="sanctuary-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif-display text-2xl font-bold">Bathroom & Vanity Shelf</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Track PAO (Period After Opening) timers, active ingredients, and stock levels.
              </p>
            </div>
            <button
              onClick={() => setShowAddProduct((v) => !v)}
              className="px-4 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Product
            </button>
          </div>

          {showAddProduct && (
            <form onSubmit={handleAddProduct} className="sanctuary-card rounded-3xl p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Product name"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <input
                  type="text"
                  value={pBrand}
                  onChange={(e) => setPBrand(e.target.value)}
                  placeholder="Brand"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <input
                  type="text"
                  value={pLocation}
                  onChange={(e) => setPLocation(e.target.value)}
                  placeholder="Shelf location"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <select
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value as BodyCareCategory)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                >
                  <option value="FACE">Face</option>
                  <option value="BODY">Body</option>
                  <option value="HAIR">Hair</option>
                  <option value="ORAL">Oral</option>
                  <option value="WELLNESS">Wellness</option>
                </select>
                <select
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value as StockLevel)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                >
                  <option value="FULL">Full</option>
                  <option value="HALF">Half</option>
                  <option value="LOW">Low</option>
                  <option value="EMPTY">Empty</option>
                </select>
                <input
                  type="number"
                  min="1"
                  max="36"
                  value={pPaoMonths}
                  onChange={(e) => setPPaoMonths(e.target.value)}
                  placeholder="PAO months"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Save Product
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {state.bodyCareProducts.map((prod) => {
              const expiry = assessProductExpiry(prod, today);
              return (
                <div key={prod.id} className="sanctuary-card rounded-3xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                        {prod.brand || prod.category} • {prod.storageLocation}
                      </div>
                      <h4 className="font-semibold text-sm">{prod.name}</h4>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                        expiry.state === 'EXPIRED'
                          ? 'bg-rose-500/15 text-rose-600'
                          : expiry.state === 'EXPIRING_SOON'
                          ? 'bg-amber-500/15 text-amber-700'
                          : 'bg-emerald-500/15 text-emerald-700'
                      }`}
                    >
                      {expiry.label}
                    </span>
                  </div>

                  {prod.activeIngredients && (
                    <div className="text-xs text-[var(--text-secondary)]">
                      Actives: {prod.activeIngredients}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs">
                    <span>
                      Stock: <strong>{prod.stockLevel}</strong> • {formatPriceCents(prod.estimatedCostCents, currency)}
                    </span>
                    <button
                      onClick={() => addBodyCareRefillToGrocery(prod)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" /> Refill
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 2 && (
        <div className="space-y-4">
          <div className="sanctuary-card rounded-3xl p-5">
            <h2 className="font-serif-display text-2xl font-bold">Refills & PAO Expiry Alerts</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Send low-stock or expiring skincare items straight to the Kitchen & Household Shopping List.
            </p>
          </div>
          {refillOrExpiring.length === 0 ? (
            <div className="sanctuary-card rounded-3xl p-8 text-center">
              <Sparkles className="w-8 h-8 mx-auto text-[var(--accent-secondary)] mb-2" />
              <div className="font-semibold text-sm">All shelf items are stocked and fresh!</div>
            </div>
          ) : (
            <div className="space-y-3">
              {refillOrExpiring.map(({ product, expiry }) => (
                <div
                  key={product.id}
                  className="sanctuary-card rounded-2xl p-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                    <div>
                      <div className="font-semibold text-sm">
                        {product.brand ? `${product.brand} ` : ''}
                        {product.name}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        Stock: {product.stockLevel} • {expiry.label}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => addBodyCareRefillToGrocery(product)}
                    className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold shrink-0"
                  >
                    + Add to Grocery List
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 3 && (
        <div className="sanctuary-card rounded-3xl p-5 space-y-4">
          <h2 className="font-serif-display text-2xl font-bold">Recent Body Care Ritual Logs</h2>
          {state.bodyCareLogs.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              Complete any daily ritual on the first tab to start building your wellness streak log.
            </p>
          ) : (
            <div className="space-y-2.5">
              {state.bodyCareLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-semibold">{log.routineTitle}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {log.memberName} • {log.dateString}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[var(--accent-secondary)]">
                    +{log.pointsAwarded} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 4 && <SpaceWishlistView space="BODY_CARE" />}
    </div>
  );
};
