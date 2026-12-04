import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  CheckCircle2,
  Droplets,
  Plus,
  RefreshCw,
  Shirt,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { SpaceWishlistView } from './SpaceWishlistScreen';
import {
  ANATOMICAL_SLOT_SPECS,
  buildPlacementsForItems,
  defaultSlotRoleForCategory,
  isItemWearableNow,
  scoreOutfitColorHarmony,
} from '../engines/wardrobeBodyCareEngine';
import { runAiOutfitStylist } from '../engines/aiClients';
import { todayIsoDate } from '../engines/unitConverter';
import type {
  GarmentStatus,
  OutfitCanvasMode,
  OutfitPlan,
  WardrobeCapsule,
  WardrobeCategory,
  WardrobeItem,
  WardrobeSeason,
} from '../types';

const CATEGORY_LABELS: Record<WardrobeCategory, string> = {
  TOPS: 'Tops',
  BOTTOMS: 'Bottoms',
  DRESSES_SUITS: 'Dresses & Suits',
  OUTERWEAR: 'Outerwear',
  CAPS: 'Headwear / Caps',
  SCARFS: 'Scarves',
  SHOES: 'Shoes',
  ACTIVEWEAR: 'Activewear',
  ACCESSORIES: 'Accessories',
  SLEEPWEAR: 'Sleepwear',
};

const STATUS_BADGES: Record<GarmentStatus, { label: string; colorClass: string }> = {
  CLEAN: { label: 'Clean', colorClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
  WORN_READY: { label: 'Worn • Ready', colorClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
  IN_WASH: { label: 'In Wash', colorClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  DRY_CLEANING: { label: 'Dry Clean', colorClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300' },
  NEEDS_REPAIR: { label: 'Needs Repair', colorClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
  STORED_SEASONAL: { label: 'Seasonal Storage', colorClass: 'bg-slate-500/15 text-slate-600 dark:text-slate-300' },
};

export const OutfitStudioPanel: React.FC = () => {
  const { state, activeMember, saveOutfitPlan, deleteOutfitPlan, showBanner } = useFamilyOS();

  const [selectedItemIds, setSelectedItemIds] = useState<string[]>(
    () => state.outfitPlans[0]?.itemIds || state.wardrobeItems.slice(0, 3).map((w) => w.id)
  );
  const [canvasMode, setCanvasMode] = useState<OutfitCanvasMode>('HEAD_TO_TOE_SLOTS');
  const [outfitTitle, setOutfitTitle] = useState('Curated Sanctuary Look');
  const [occasion, setOccasion] = useState('Smart / Work');
  const [weatherTag, setWeatherTag] = useState('Mild & Breezy');
  const [season, setSeason] = useState<WardrobeSeason>('SPRING');
  const [isStylingAi, setIsStylingAi] = useState(false);
  const [aiLooks, setAiLooks] = useState<Awaited<ReturnType<typeof runAiOutfitStylist>>>([]);

  const selectedItems = useMemo(
    () =>
      selectedItemIds
        .map((id) => state.wardrobeItems.find((w) => w.id === id))
        .filter((v): v is WardrobeItem => Boolean(v)),
    [selectedItemIds, state.wardrobeItems]
  );

  const placements = useMemo(
    () => buildPlacementsForItems(selectedItems, canvasMode),
    [selectedItems, canvasMode]
  );

  const harmony = useMemo(() => scoreOutfitColorHarmony(selectedItems), [selectedItems]);

  const toggleItemInCanvas = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveOutfit = () => {
    if (selectedItems.length === 0) {
      showBanner('Select at least one garment on the canvas first');
      return;
    }
    const plan: OutfitPlan = {
      id: `outfit_${Math.random().toString(36).slice(2, 9)}`,
      dateString: todayIsoDate(),
      memberId: activeMember.id,
      memberName: activeMember.name,
      title: outfitTitle.trim() || `${season} ${occasion}`,
      occasion,
      weatherTag,
      itemIds: selectedItems.map((i) => i.id),
      notes: `${selectedItems.length} layered pieces • ${harmony.badge}`,
      season,
      canvasMode,
      canvasPlacements: placements,
      colorHarmonyNote: `${harmony.badge} (${harmony.score}% Harmony)`,
      aiStylistRationale: `Head-to-toe layered silhouette for ${weatherTag.toLowerCase()}.`,
      isPrivate: false,
    };
    saveOutfitPlan(plan);
    showBanner(`Saved outfit "${plan.title}"`);
  };

  const handleRunStylist = async () => {
    setIsStylingAi(true);
    try {
      const results = await runAiOutfitStylist({
        items: state.wardrobeItems,
        season,
        weatherTag,
        occasion,
        memberId: activeMember.id,
        memberName: activeMember.name,
      });
      setAiLooks(results);
    } finally {
      setIsStylingAi(false);
    }
  };

  const applyAiLook = (look: (typeof aiLooks)[number]) => {
    setSelectedItemIds(look.itemIds);
    setOutfitTitle(look.title);
    showBanner(`Loaded "${look.title}" onto Outfit Canvas`);
  };

  return (
    <div className="space-y-6">
      {/* Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Anatomical Canvas */}
        <div className="lg:col-span-5 sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif-display text-lg font-bold">Outfit Canvas Studio</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {harmony.badge} • {harmony.score}% Color Harmony
              </p>
            </div>
            <div className="flex rounded-xl bg-[var(--bg-surface-variant)] p-0.5 text-[11px] font-semibold">
              <button
                onClick={() => setCanvasMode('HEAD_TO_TOE_SLOTS')}
                className={`px-2.5 py-1 rounded-lg ${
                  canvasMode === 'HEAD_TO_TOE_SLOTS'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : ''
                }`}
              >
                Anatomical
              </button>
              <button
                onClick={() => setCanvasMode('FREEFORM_COLLAGE')}
                className={`px-2.5 py-1 rounded-lg ${
                  canvasMode === 'FREEFORM_COLLAGE'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : ''
                }`}
              >
                Moodboard
              </button>
            </div>
          </div>

          <div className="relative h-[400px] rounded-2xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] overflow-hidden">
            {/* Subtle Anatomical Vertical Guide */}
            {canvasMode === 'HEAD_TO_TOE_SLOTS' && (
              <div className="absolute inset-y-4 left-1/2 -translate-x-1/2 w-px border-l border-dashed border-[var(--border-subtle)] pointer-events-none" />
            )}

            {selectedItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-xs text-[var(--text-secondary)]">
                <Shirt className="w-8 h-8 mb-2 opacity-50" />
                Pick garments on the right or run AI Stylist to assemble your look.
              </div>
            ) : (
              placements.map((pl) => {
                const item = selectedItems.find((i) => i.id === pl.itemId);
                if (!item) return null;
                const slotMeta = ANATOMICAL_SLOT_SPECS[defaultSlotRoleForCategory(item.category)];
                return (
                  <div
                    key={item.id}
                    style={{
                      left: `${pl.normalizedX * 100}%`,
                      top: `${pl.normalizedY * 100}%`,
                      zIndex: pl.zIndex,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-52 px-3 py-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-md flex items-center gap-2.5 transition-all"
                  >
                    <span
                      style={{ backgroundColor: item.colorHex }}
                      className="w-7 h-7 rounded-xl border border-black/10 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                        {slotMeta.label}
                      </div>
                      <div className="text-xs font-semibold truncate">{item.name}</div>
                    </div>
                    <button
                      onClick={() => toggleItemInCanvas(item.id)}
                      className="text-[10px] text-[var(--text-secondary)] hover:text-red-500 px-1"
                    >
                      ×
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Save Outfit Controls */}
          <div className="space-y-2.5">
            <input
              type="text"
              value={outfitTitle}
              onChange={(e) => setOutfitTitle(e.target.value)}
              placeholder="Outfit title..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-medium"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as WardrobeSeason)}
                className="px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
              >
                <option value="SPRING">Spring</option>
                <option value="SUMMER">Summer</option>
                <option value="AUTUMN">Autumn</option>
                <option value="WINTER">Winter</option>
                <option value="ALL_SEASON">All Season</option>
              </select>
              <input
                type="text"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder="Occasion"
                className="px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
              />
              <input
                type="text"
                value={weatherTag}
                onChange={(e) => setWeatherTag(e.target.value)}
                placeholder="Weather"
                className="px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSaveOutfit}
                className="flex-1 py-2.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Save Outfit Plan
              </button>
              <button
                onClick={handleRunStylist}
                disabled={isStylingAi}
                className="px-4 py-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold flex items-center gap-1.5"
              >
                <Wand2 className="w-4 h-4" />
                {isStylingAi ? 'Styling...' : 'AI Stylist'}
              </button>
            </div>
          </div>
        </div>

        {/* Garment Selector & AI Suggestions */}
        <div className="lg:col-span-7 space-y-5">
          {aiLooks.length > 0 && (
            <div className="sanctuary-card rounded-3xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                <Sparkles className="w-4 h-4" /> AI Stylist Recommendations
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {aiLooks.map((look) => (
                  <div
                    key={look.id}
                    className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">{look.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                          {look.colorHarmonyBadge}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">{look.rationale}</p>
                    </div>
                    <button
                      onClick={() => applyAiLook(look)}
                      className="w-full py-1.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                    >
                      Load onto Canvas
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="sanctuary-card rounded-3xl p-5 space-y-3">
            <h3 className="font-semibold text-sm">Tap Garments to Layer on Canvas</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
              {state.wardrobeItems.map((item) => {
                const picked = selectedItemIds.includes(item.id);
                const wearable = isItemWearableNow(item.status);
                return (
                  <button
                    key={item.id}
                    onClick={() => toggleItemInCanvas(item.id)}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                      picked
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-variant)]'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: item.colorHex }}
                      className="w-8 h-8 rounded-xl border border-black/10 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{item.name}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {CATEGORY_LABELS[item.category]} • {wearable ? 'Ready' : STATUS_BADGES[item.status].label}
                      </div>
                    </div>
                    {picked && <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saved Outfits */}
          <div className="sanctuary-card rounded-3xl p-5 space-y-3">
            <h3 className="font-semibold text-sm">Saved Outfit Plans ({state.outfitPlans.length})</h3>
            <div className="space-y-2.5">
              {state.outfitPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm">{plan.title}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {plan.dateString} • {plan.occasion} • {plan.colorHarmonyNote}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setSelectedItemIds(plan.itemIds)}
                      className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
                    >
                      Preview
                    </button>
                    <button
                      onClick={() => deleteOutfitPlan(plan.id)}
                      className="p-1.5 rounded-xl text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const WardrobeWorkspace: React.FC = () => {
  const {
    state,
    spaceTabs,
    activeMember,
    saveWardrobeItem,
    wearGarmentAction,
    markGarmentCleanAction,
    deleteWardrobeItem,
    saveWardrobeCapsule,
    toggleCapsuleChecklistItem,
    showBanner,
  } = useFamilyOS();

  const activeTab = spaceTabs.WARDROBE;
  const [catFilter, setCatFilter] = useState<'ALL' | WardrobeCategory>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | GarmentStatus>('ALL');
  const [showAddGarment, setShowAddGarment] = useState(false);

  const [gName, setGName] = useState('');
  const [gCategory, setGCategory] = useState<WardrobeCategory>('TOPS');
  const [gSeason, setGSeason] = useState<WardrobeSeason>('ALL_SEASON');
  const [gColor, setGColor] = useState('Navy Blue');
  const [gColorHex, setGColorHex] = useState('#2A4175');
  const [gCare, setGCare] = useState('Cold gentle cycle, hang dry');

  const [showAddCapsule, setShowAddCapsule] = useState(false);
  const [capTitle, setCapTitle] = useState('');
  const [capDest, setCapDest] = useState('');
  const [capSeason, setCapSeason] = useState<WardrobeSeason>('SPRING');

  const filteredItems = useMemo(() => {
    return state.wardrobeItems.filter((item) => {
      if (catFilter !== 'ALL' && item.category !== catFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      return true;
    });
  }, [state.wardrobeItems, catFilter, statusFilter]);

  const laundryItems = useMemo(
    () =>
      state.wardrobeItems.filter((w) =>
        ['IN_WASH', 'NEEDS_REPAIR', 'DRY_CLEANING'].includes(w.status)
      ),
    [state.wardrobeItems]
  );

  const handleAddGarment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim()) return;
    saveWardrobeItem({
      id: `w_item_${Math.random().toString(36).slice(2, 9)}`,
      name: gName.trim(),
      category: gCategory,
      season: gSeason,
      color: gColor.trim() || 'Neutral',
      colorHex: gColorHex,
      sizeLabel: 'M',
      brand: '',
      storageLocation: 'Primary Closet',
      ownerMemberId: activeMember.id,
      ownerMemberName: activeMember.name,
      status: 'CLEAN',
      wearsSinceWash: 0,
      maxWearsBeforeWash: gCategory === 'OUTERWEAR' || gCategory === 'SHOES' ? 8 : 3,
      totalWearsCount: 0,
      fabricCareNotes: gCare.trim(),
      isFavorite: false,
      isPrivate: false,
    });
    setGName('');
    setShowAddGarment(false);
    showBanner(`Added "${gName.trim()}" to Closet`);
  };

  const handleAddCapsule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!capTitle.trim()) return;
    const starterPicks = state.wardrobeItems.slice(0, 4);
    const newCapsule: WardrobeCapsule = {
      id: `cap_${Math.random().toString(36).slice(2, 9)}`,
      title: capTitle.trim(),
      season: capSeason,
      destination: capDest.trim() || 'Family Trip',
      itemIds: starterPicks.map((i) => i.id),
      checklist: starterPicks.map((i, idx) => ({
        id: `pack_${idx}_${Date.now()}`,
        label: `Pack ${i.name}`,
        category: CATEGORY_LABELS[i.category],
        isPacked: false,
        wardrobeItemId: i.id,
      })),
    };
    saveWardrobeCapsule(newCapsule);
    setCapTitle('');
    setCapDest('');
    setShowAddCapsule(false);
    showBanner(`Created capsule "${newCapsule.title}"`);
  };

  return (
    <div className="space-y-6">
      {activeTab === 0 && (
        <div className="space-y-5">
          <div className="sanctuary-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif-display text-2xl font-bold">Family Closet Inventory</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {state.wardrobeItems.filter((w) => isItemWearableNow(w.status)).length} of{' '}
                {state.wardrobeItems.length} garments wearable right now • Wear logging auto-triggers laundry chores.
              </p>
            </div>
            <button
              onClick={() => setShowAddGarment((v) => !v)}
              className="px-4 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" /> Add Garment
            </button>
          </div>

          {showAddGarment && (
            <form onSubmit={handleAddGarment} className="sanctuary-card rounded-3xl p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  placeholder="Garment name (e.g., Merino Cardigan)"
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <select
                  value={gCategory}
                  onChange={(e) => setGCategory(e.target.value as WardrobeCategory)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                >
                  {(Object.keys(CATEGORY_LABELS) as WardrobeCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
                <select
                  value={gSeason}
                  onChange={(e) => setGSeason(e.target.value as WardrobeSeason)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                >
                  <option value="ALL_SEASON">All Season</option>
                  <option value="SPRING">Spring</option>
                  <option value="SUMMER">Summer</option>
                  <option value="AUTUMN">Autumn</option>
                  <option value="WINTER">Winter</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="color"
                  value={gColorHex}
                  onChange={(e) => setGColorHex(e.target.value)}
                  className="w-10 h-9 rounded-lg border border-[var(--border-subtle)] cursor-pointer"
                />
                <input
                  type="text"
                  value={gColor}
                  onChange={(e) => setGColor(e.target.value)}
                  placeholder="Color description"
                  className="w-40 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <input
                  type="text"
                  value={gCare}
                  onChange={(e) => setGCare(e.target.value)}
                  placeholder="Fabric care notes"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                >
                  Save Garment
                </button>
              </div>
            </form>
          )}

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as 'ALL' | WardrobeCategory)}
              className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
            >
              <option value="ALL">All Categories</option>
              {(Object.keys(CATEGORY_LABELS) as WardrobeCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | GarmentStatus)}
              className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
            >
              <option value="ALL">All Statuses</option>
              {(Object.keys(STATUS_BADGES) as GarmentStatus[]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_BADGES[st].label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const badge = STATUS_BADGES[item.status];
              return (
                <div key={item.id} className="sanctuary-card rounded-3xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        style={{ backgroundColor: item.colorHex }}
                        className="w-10 h-10 rounded-2xl border border-black/10 shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm truncate">{item.name}</h4>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {CATEGORY_LABELS[item.category]} • {item.ownerMemberName}
                        </div>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${badge.colorClass}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div className="text-xs text-[var(--text-secondary)] space-y-1">
                    <div>
                      Wears before wash: <strong className="tabular-nums">{item.wearsSinceWash}</strong> /{' '}
                      {item.maxWearsBeforeWash} • Lifetime: {item.totalWearsCount}
                    </div>
                    {item.fabricCareNotes && <div className="italic">{item.fabricCareNotes}</div>}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                    {isItemWearableNow(item.status) ? (
                      <button
                        onClick={() => wearGarmentAction(item.id)}
                        className="flex-1 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold hover:bg-[var(--accent-primary)] hover:text-[var(--accent-on-primary)] transition-colors"
                      >
                        Log Wear (+1)
                      </button>
                    ) : (
                      <button
                        onClick={() => markGarmentCleanAction(item.id)}
                        className="flex-1 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Mark Clean
                      </button>
                    )}
                    <button
                      onClick={() => deleteWardrobeItem(item.id)}
                      className="p-1.5 rounded-xl text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 1 && <OutfitStudioPanel />}

      {activeTab === 2 && (
        <div className="space-y-5">
          <div className="sanctuary-card rounded-3xl p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-serif-display text-2xl font-bold">Seasonal Capsules & Packing Lists</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Curate compact seasonal capsules and interactive travel checklists.
              </p>
            </div>
            <button
              onClick={() => setShowAddCapsule((v) => !v)}
              className="px-4 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Briefcase className="w-4 h-4" /> New Capsule
            </button>
          </div>

          {showAddCapsule && (
            <form onSubmit={handleAddCapsule} className="sanctuary-card rounded-3xl p-5 flex flex-wrap gap-3">
              <input
                type="text"
                required
                value={capTitle}
                onChange={(e) => setCapTitle(e.target.value)}
                placeholder="Capsule title (e.g., Autumn Mountain Retreat)"
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <input
                type="text"
                value={capDest}
                onChange={(e) => setCapDest(e.target.value)}
                placeholder="Destination or season focus"
                className="w-56 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <select
                value={capSeason}
                onChange={(e) => setCapSeason(e.target.value as WardrobeSeason)}
                className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="SPRING">Spring</option>
                <option value="SUMMER">Summer</option>
                <option value="AUTUMN">Autumn</option>
                <option value="WINTER">Winter</option>
              </select>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Create Capsule
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.wardrobeCapsules.map((cap) => {
              const packedCount = cap.checklist.filter((c) => c.isPacked).length;
              return (
                <div key={cap.id} className="sanctuary-card rounded-3xl p-5 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                        {cap.season} • {cap.destination}
                      </div>
                      <h3 className="font-serif-display text-lg font-bold">{cap.title}</h3>
                    </div>
                    <span className="text-xs font-bold tabular-nums px-2.5 py-1 rounded-xl bg-[var(--bg-surface-variant)]">
                      {packedCount}/{cap.checklist.length} packed
                    </span>
                  </div>

                  <div className="space-y-2">
                    {cap.checklist.map((entry) => (
                      <button
                        key={entry.id}
                        onClick={() => toggleCapsuleChecklistItem(cap.id, entry.id)}
                        className="w-full p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-3 text-left"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            entry.isPacked
                              ? 'text-[var(--accent-secondary)]'
                              : 'text-[var(--text-secondary)] opacity-40'
                          }`}
                        />
                        <span
                          className={`text-xs flex-1 ${
                            entry.isPacked ? 'line-through text-[var(--text-secondary)]' : 'font-medium'
                          }`}
                        >
                          {entry.label}
                        </span>
                        <span className="text-[10px] text-[var(--text-secondary)]">{entry.category}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 3 && (
        <div className="space-y-4">
          <div className="sanctuary-card rounded-3xl p-5">
            <h2 className="font-serif-display text-2xl font-bold">Laundry & Garment Care Queue</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Garments needing washing, dry cleaning, or repair automatically appear here with fabric care notes.
            </p>
          </div>
          {laundryItems.length === 0 ? (
            <div className="sanctuary-card rounded-3xl p-8 text-center">
              <Droplets className="w-8 h-8 mx-auto text-[var(--accent-secondary)] mb-2" />
              <div className="font-semibold text-sm">Laundry queue is completely clear!</div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {laundryItems.map((item) => (
                <div
                  key={item.id}
                  className="sanctuary-card rounded-3xl p-4 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-sm">{item.name}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {STATUS_BADGES[item.status].label} • {item.fabricCareNotes || 'Standard wash'}
                    </div>
                  </div>
                  <button
                    onClick={() => markGarmentCleanAction(item.id)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold shrink-0"
                  >
                    Mark Clean
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 4 && <SpaceWishlistView space="WARDROBE" />}
    </div>
  );
};
