import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Wand2,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { runAiWishlistAudit } from '../engines/aiClients';
import { formatPriceCents } from '../engines/unitConverter';
import {
  SPACE_WORKSPACE_META,
  type AiWishlistSuggestion,
  type SpaceWorkspace,
  type WishlistGoalPillar,
  type WishlistPriority,
} from '../types';

const PILLAR_LABELS: Record<WishlistGoalPillar, string> = {
  BEAUTY: 'Beauty & Calm',
  ORGANIZATION: 'Organization',
  EFFICIENCY: 'Efficiency',
  EFFECTIVENESS: 'Effectiveness',
};

const PRIORITY_LABELS: Record<WishlistPriority, string> = {
  ESSENTIAL: 'Essential',
  HIGH_IMPACT: 'High Impact',
  NICE_TO_HAVE: 'Nice to Have',
};

function makeWishId(): string {
  return `wish_${Math.random().toString(36).slice(2, 9)}`;
}

function nowMillis(): number {
  return Date.now();
}

export const SpaceWishlistView: React.FC<{ space: SpaceWorkspace }> = ({ space }) => {
  const {
    state,
    activeMember,
    saveWishlistItem,
    toggleWishlistPurchased,
    deleteWishlistItem,
    showBanner,
  } = useFamilyOS();

  const [visibilityFilter, setVisibilityFilter] = useState<'ALL' | 'SHARED' | 'PRIVATE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'TO_BUY' | 'PURCHASED'>('ALL');
  const [pillarFilter, setPillarFilter] = useState<'ALL' | WishlistGoalPillar>('ALL');

  const [auditPillars, setAuditPillars] = useState<WishlistGoalPillar[]>([
    'ORGANIZATION',
    'EFFECTIVENESS',
  ]);
  const [customFocus, setCustomFocus] = useState('');
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditHeadline, setAuditHeadline] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<AiWishlistSuggestion[]>([]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState('Smart Upgrade');
  const [draftCostUsd, setDraftCostUsd] = useState('30');
  const [draftPriority, setDraftPriority] = useState<WishlistPriority>('HIGH_IMPACT');
  const [draftPillars, setDraftPillars] = useState<WishlistGoalPillar[]>(['ORGANIZATION']);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftPrivate, setDraftPrivate] = useState(false);

  const spaceItems = useMemo(
    () => state.wishlistItems.filter((w) => w.space === space),
    [state.wishlistItems, space]
  );

  const filteredItems = useMemo(() => {
    return spaceItems.filter((item) => {
      if (visibilityFilter === 'SHARED' && item.isPrivate) return false;
      if (visibilityFilter === 'PRIVATE' && !item.isPrivate) return false;
      if (statusFilter === 'TO_BUY' && item.purchased) return false;
      if (statusFilter === 'PURCHASED' && !item.purchased) return false;
      if (pillarFilter !== 'ALL' && !item.goalPillars.includes(pillarFilter)) return false;
      return true;
    });
  }, [spaceItems, visibilityFilter, statusFilter, pillarFilter]);

  const toBuyCount = spaceItems.filter((i) => !i.purchased).length;
  const purchasedCount = spaceItems.filter((i) => i.purchased).length;
  const toBuyTotalCents = spaceItems
    .filter((i) => !i.purchased)
    .reduce((sum, i) => sum + i.estimatedCostCents, 0);

  const currency = state.foodBudget.currencySymbol || '$';

  const handleRunAudit = async () => {
    setIsAuditing(true);
    try {
      const res = await runAiWishlistAudit({
        space,
        householdName: state.householdName,
        currencySymbol: currency,
        focusPillars: auditPillars.length > 0 ? auditPillars : ['EFFECTIVENESS'],
        customFocus,
        inventory: state.inventory,
        recipes: state.recipes,
        plannedMeals: state.plannedMeals,
        chores: state.chores,
        wardrobeItems: state.wardrobeItems,
        outfitPlans: state.outfitPlans,
        wardrobeCapsules: state.wardrobeCapsules,
        bodyCareRoutines: state.bodyCareRoutines,
        bodyCareProducts: state.bodyCareProducts,
        libraryBooks: state.libraryBooks,
        studyAreas: state.studyAreas,
        growthGoals: state.growthGoals,
        existingTitles: spaceItems.map((i) => i.title),
      });
      setAuditHeadline(res.auditHeadline);
      setAiSuggestions(res.suggestions);
    } finally {
      setIsAuditing(false);
    }
  };

  const handleSaveSuggestion = (s: AiWishlistSuggestion) => {
    saveWishlistItem({
      id: makeWishId(),
      space,
      title: s.title,
      categoryTag: s.categoryTag,
      goalPillars: s.goalPillars,
      priority: s.priority,
      estimatedCostCents: s.estimatedCostCents,
      notes: s.rationale,
      purchased: false,
      isPrivate: false,
      aiGenerated: true,
      aiRationale: s.rationale,
      ownerMemberName: activeMember.name,
      updatedAtMillis: nowMillis(),
    });
    setAiSuggestions((prev) => prev.filter((item) => item.id !== s.id));
    showBanner(`Saved "${s.title}" to ${SPACE_WORKSPACE_META[space].title} Wishlist`);
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    const costCents = Math.max(0, Math.round((parseFloat(draftCostUsd) || 0) * 100));
    saveWishlistItem({
      id: makeWishId(),
      space,
      title: draftTitle.trim(),
      categoryTag: draftCategory.trim() || 'Upgrade',
      goalPillars: draftPillars.length > 0 ? draftPillars : ['ORGANIZATION'],
      priority: draftPriority,
      estimatedCostCents: costCents,
      notes: draftNotes.trim(),
      purchased: false,
      isPrivate: draftPrivate,
      aiGenerated: false,
      aiRationale: '',
      ownerMemberName: activeMember.name,
      updatedAtMillis: nowMillis(),
    });
    setDraftTitle('');
    setDraftNotes('');
    setShowAddForm(false);
    showBanner(`Added "${draftTitle.trim()}" to Wishlist`);
  };

  const toggleAuditPillar = (pillar: WishlistGoalPillar) => {
    setAuditPillars((prev) =>
      prev.includes(pillar)
        ? prev.length > 1
          ? prev.filter((p) => p !== pillar)
          : prev
        : [...prev, pillar]
    );
  };

  const toggleDraftPillar = (pillar: WishlistGoalPillar) => {
    setDraftPillars((prev) =>
      prev.includes(pillar) ? prev.filter((p) => p !== pillar) : [...prev, pillar]
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary Stats */}
      <div className="sanctuary-card rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            {SPACE_WORKSPACE_META[space].title} • Upgrades & Purchases
          </div>
          <h2 className="font-serif-display text-2xl font-bold mt-0.5">
            Space Wishlist & Smart Audit
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Plan intentional purchases aligned with beauty, organization, efficiency, and effectiveness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3.5 py-2 rounded-2xl bg-[var(--bg-surface-variant)] text-center">
            <div className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">To Buy</div>
            <div className="text-lg font-bold tabular-nums">{toBuyCount}</div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-[var(--bg-surface-variant)] text-center">
            <div className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">Purchased</div>
            <div className="text-lg font-bold tabular-nums text-[var(--accent-secondary)]">
              {purchasedCount}
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-[var(--bg-surface-variant)] text-center">
            <div className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">Est. Total</div>
            <div className="text-lg font-bold tabular-nums text-[var(--accent-primary)]">
              {formatPriceCents(toBuyTotalCents, currency)}
            </div>
          </div>
          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="px-4 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            Add Wishlist Item
          </button>
        </div>
      </div>

      {/* Add Manual Item Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddManual}
          className="sanctuary-card rounded-3xl p-5 space-y-4 border border-[var(--accent-primary)]/30"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">Add {SPACE_WORKSPACE_META[space].badge} Wishlist Item</h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-[var(--text-secondary)] hover:underline"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Item title (e.g., Bamboo Drawer Organizer)"
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
            />
            <input
              type="text"
              value={draftCategory}
              onChange={(e) => setDraftCategory(e.target.value)}
              placeholder="Category tag"
              className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
            />
            <input
              type="number"
              min="0"
              step="1"
              value={draftCostUsd}
              onChange={(e) => setDraftCostUsd(e.target.value)}
              placeholder="Est. Cost ($)"
              className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">Pillars:</span>
            {(['BEAUTY', 'ORGANIZATION', 'EFFICIENCY', 'EFFECTIVENESS'] as WishlistGoalPillar[]).map(
              (p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => toggleDraftPillar(p)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-medium border ${
                    draftPillars.includes(p)
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent'
                      : 'bg-[var(--bg-surface-variant)] border-[var(--border-subtle)]'
                  }`}
                >
                  {PILLAR_LABELS[p]}
                </button>
              )
            )}
            <select
              value={draftPriority}
              onChange={(e) => setDraftPriority(e.target.value as WishlistPriority)}
              className="ml-auto px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
            >
              <option value="ESSENTIAL">Essential</option>
              <option value="HIGH_IMPACT">High Impact</option>
              <option value="NICE_TO_HAVE">Nice to Have</option>
            </select>
            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={draftPrivate}
                onChange={(e) => setDraftPrivate(e.target.checked)}
              />
              <span>Private to {activeMember.name}</span>
            </label>
          </div>
          <div className="flex gap-3">
            <input
              type="text"
              value={draftNotes}
              onChange={(e) => setDraftNotes(e.target.value)}
              placeholder="Why this helps the space (optional note)..."
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
            >
              Save Item
            </button>
          </div>
        </form>
      )}

      {/* AI Suggestive Space Audit Studio */}
      <div className="sanctuary-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base">AI Suggestive Space Audit</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Audits your live {SPACE_WORKSPACE_META[space].title} inventory, routines, and gaps to suggest non-duplicative upgrades.
              </p>
            </div>
          </div>
          <button
            onClick={handleRunAudit}
            disabled={isAuditing}
            className="px-4 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {isAuditing ? 'Auditing Space...' : `Audit ${SPACE_WORKSPACE_META[space].badge} Space`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Focus Pillars:</span>
          {(['BEAUTY', 'ORGANIZATION', 'EFFICIENCY', 'EFFECTIVENESS'] as WishlistGoalPillar[]).map(
            (p) => (
              <button
                key={p}
                onClick={() => toggleAuditPillar(p)}
                className={`px-3 py-1 rounded-xl text-xs font-medium transition-colors ${
                  auditPillars.includes(p)
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]'
                }`}
              >
                {PILLAR_LABELS[p]}
              </button>
            )
          )}
          <input
            type="text"
            value={customFocus}
            onChange={(e) => setCustomFocus(e.target.value)}
            placeholder="Optional goal (e.g., under-sink storage, calm lighting)..."
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
          />
        </div>

        {aiSuggestions.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
              {auditHeadline || 'Recommended Upgrades'}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {aiSuggestions.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-sm">{s.title}</div>
                      <span className="text-xs font-bold text-[var(--accent-primary)] tabular-nums shrink-0">
                        {formatPriceCents(s.estimatedCostCents, currency)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-[var(--bg-surface-variant)]">
                        {s.categoryTag}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                        {s.evidenceTag}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                      {s.rationale}
                    </p>
                  </div>
                  <button
                    onClick={() => handleSaveSuggestion(s)}
                    className="w-full py-2 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-on-primary)] text-xs font-semibold transition-colors"
                  >
                    + Save to Wishlist
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'SHARED', 'PRIVATE'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setVisibilityFilter(v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                visibilityFilter === v
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)]'
              }`}
            >
              {v === 'ALL' ? 'All Visibility' : v === 'SHARED' ? 'Shared Family' : 'Private'}
            </button>
          ))}
          {(['ALL', 'TO_BUY', 'PURCHASED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                statusFilter === st
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)]'
              }`}
            >
              {st === 'ALL' ? 'All Status' : st === 'TO_BUY' ? 'To Buy' : 'Purchased'}
            </button>
          ))}
        </div>

        <select
          value={pillarFilter}
          onChange={(e) => setPillarFilter(e.target.value as 'ALL' | WishlistGoalPillar)}
          className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium"
        >
          <option value="ALL">All Goal Pillars</option>
          {(['BEAUTY', 'ORGANIZATION', 'EFFICIENCY', 'EFFECTIVENESS'] as WishlistGoalPillar[]).map(
            (p) => (
              <option key={p} value={p}>
                {PILLAR_LABELS[p]}
              </option>
            )
          )}
        </select>
      </div>

      {/* Saved Wishlist Grid */}
      {filteredItems.length === 0 ? (
        <div className="sanctuary-card rounded-3xl p-8 text-center space-y-2">
          <div className="text-sm font-semibold">No wishlist items match this filter yet</div>
          <p className="text-xs text-[var(--text-secondary)]">
            Add an upgrade above or run the AI Suggestive Space Audit to populate tailored picks.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`sanctuary-card rounded-3xl p-4 flex flex-col justify-between gap-3 transition-opacity ${
                item.purchased ? 'opacity-70' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  onClick={() => toggleWishlistPurchased(item.id)}
                  aria-label="Toggle purchased"
                  className="mt-0.5 text-[var(--accent-primary)] shrink-0"
                >
                  {item.purchased ? (
                    <CheckCircle2 className="w-5 h-5 text-[var(--accent-secondary)]" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4
                      className={`font-semibold text-sm ${
                        item.purchased ? 'line-through text-[var(--text-secondary)]' : ''
                      }`}
                    >
                      {item.title}
                    </h4>
                    <span className="text-xs font-bold tabular-nums text-[var(--accent-primary)] shrink-0">
                      {formatPriceCents(item.estimatedCostCents, currency)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-[var(--bg-surface-variant)]">
                      {item.categoryTag}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                      {PRIORITY_LABELS[item.priority]}
                    </span>
                    {item.goalPillars.map((p) => (
                      <span
                        key={p}
                        className="text-[10px] px-2 py-0.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                      >
                        {PILLAR_LABELS[p]}
                      </span>
                    ))}
                    <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-secondary)] ml-auto">
                      {item.isPrivate ? (
                        <>
                          <Lock className="w-3 h-3" /> Private
                        </>
                      ) : (
                        <>
                          <Users className="w-3 h-3" /> Shared
                        </>
                      )}
                    </span>
                  </div>

                  {item.notes && (
                    <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                      {item.notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]">
                <span>
                  {item.aiGenerated ? '✨ AI Audit Pick' : `Added by ${item.ownerMemberName}`}
                </span>
                <button
                  onClick={() => deleteWishlistItem(item.id)}
                  className="inline-flex items-center gap-1 text-red-500 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
