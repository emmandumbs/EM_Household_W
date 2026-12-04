import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Lock,
  Palette,
  Plus,
  Printer,
  RefreshCw,
  Shield,
  Sliders,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { Printable47mmMealCard } from '../components/MealBoardCardDesigner';
import { ALL_GOVERNANCE_SPACES } from '../engines/governanceEngine';
import { formatPriceCents, todayIsoDate } from '../engines/unitConverter';
import {
  APP_MOOD_THEMES,
  type AppMoodTheme,
  type PrintableSheetType,
  type SettingsSubmenuTab,
  type SpacePermission,
} from '../types';

const ALL_SHEETS: Array<{ id: PrintableSheetType; label: string; group: string }> = [
  { id: 'WEEKLY_MEAL_SCHEDULE', label: 'Weekly Meal Schedule', group: 'Kitchen' },
  { id: 'MONTHLY_MEAL_SCHEDULE', label: 'Monthly Meal Calendar', group: 'Kitchen' },
  { id: 'SHOPPING_LIST', label: 'Grocery Shopping List', group: 'Kitchen' },
  { id: 'KITCHEN_INVENTORY', label: 'Kitchen Pantry & Fridge Stock', group: 'Kitchen' },
  { id: 'RECIPE_BOOK_CARDS', label: '47.6mm Recipe Tile Cards', group: 'Kitchen' },
  { id: 'WEEKLY_CHORE_CHART', label: 'Weekly Family Chore Chart', group: 'Home' },
  { id: 'HOME_MAINTENANCE_CHECKLIST', label: 'Home Maintenance Checklist', group: 'Home' },
  { id: 'FAMILY_CALENDAR_NOTES', label: 'Family Calendar & Pinboard', group: 'Home' },
  { id: 'BODY_CARE_RITUALS', label: 'Body Care Rituals & Shelf', group: 'Lifestyle' },
  { id: 'WARDROBE_OUTFITS_CAPSULE', label: 'Wardrobe Outfits & Capsule', group: 'Lifestyle' },
  { id: 'HOME_LIBRARY_CATALOG', label: 'Home Library Catalog', group: 'Lifestyle' },
  { id: 'STUDY_GROWTH_PLANNER', label: 'Study & Growth Planner', group: 'Lifestyle' },
  { id: 'RELATIONSHIPS_DATES_CALENDAR', label: 'Celebrations & Care Calendar', group: 'Care' },
  { id: 'GIFT_BUDGET_ALLOCATION', label: 'Annual Gift Budget Allocation', group: 'Care' },
  { id: 'EMERGENCY_EXTERNAL_CONTACTS', label: 'Emergency & Care Contacts', group: 'Care' },
  { id: 'HOUSEHOLD_BUDGET_SUMMARY', label: 'Household Budget Summary', group: 'Finance' },
];

export const PrintCenterScreen: React.FC = () => {
  const { state, updatePrintOptions, giftBudgetPlan, upcomingRelationshipDates } = useFamilyOS();
  const [selectedSheet, setSelectedSheet] = useState<PrintableSheetType>('WEEKLY_MEAL_SCHEDULE');
  const currency = state.foodBudget.currencySymbol || '$';
  const recipeMap = new Map(state.recipes.map((r) => [r.id, r]));

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            Fridge Sheets, Binder Packs & 47.6mm QR Recipe Tiles
          </div>
          <h1 className="font-serif-display text-2xl font-bold">Household Print Center</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={state.printOptions.paperSize}
            onChange={(e) =>
              updatePrintOptions({
                ...state.printOptions,
                paperSize: e.target.value as 'A4' | 'US_LETTER',
              })
            }
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
          >
            <option value="US_LETTER">US Letter</option>
            <option value="A4">A4 Paper</option>
          </select>
          <select
            value={state.printOptions.inkMode}
            onChange={(e) =>
              updatePrintOptions({
                ...state.printOptions,
                inkMode: e.target.value as 'COLOR' | 'INK_SAVER',
              })
            }
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
          >
            <option value="COLOR">Full Color</option>
            <option value="INK_SAVER">Ink Saver B&W</option>
          </select>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Print Current Sheet
          </button>
        </div>
      </div>

      {/* Packet Presets & Sheet Selector */}
      <div className="sanctuary-card rounded-3xl p-5 space-y-3 no-print">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedSheet('WEEKLY_MEAL_SCHEDULE')}
            className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold"
          >
            Sunday Fridge Pack
          </button>
          <button
            onClick={() => setSelectedSheet('EMERGENCY_EXTERNAL_CONTACTS')}
            className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold"
          >
            Caregiver Safety Sheet
          </button>
          <button
            onClick={() => setSelectedSheet('RECIPE_BOOK_CARDS')}
            className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold"
          >
            47.6mm Meal Board Tiles
          </button>
          <button
            onClick={() => setSelectedSheet('WEEKLY_CHORE_CHART')}
            className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold"
          >
            Weekly Chore Chart
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ALL_SHEETS.map((sh) => (
            <button
              key={sh.id}
              onClick={() => setSelectedSheet(sh.id)}
              className={`px-3 py-2 rounded-xl text-left text-xs font-medium border transition-colors ${
                selectedSheet === sh.id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
              }`}
            >
              <div className="text-[9px] uppercase opacity-75">{sh.group}</div>
              <div className="truncate font-semibold">{sh.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Live Printable Preview Sheet */}
      <div
        className={`rounded-3xl border border-[var(--border-subtle)] p-6 sm:p-8 space-y-5 shadow-md ${
          state.printOptions.inkMode === 'INK_SAVER'
            ? 'bg-white text-black grayscale'
            : 'bg-white text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-indigo-700">
              {state.householdName} • {state.appBranding.customAppName}
            </div>
            <h2 className="font-serif-display text-2xl font-bold text-slate-900">
              {ALL_SHEETS.find((s) => s.id === selectedSheet)?.label}
            </h2>
          </div>
          <div className="text-right text-xs text-slate-500">
            <div>Generated {todayIsoDate()}</div>
            <div>{state.printOptions.paperSize === 'A4' ? 'A4 Layout' : 'US Letter'}</div>
          </div>
        </div>

        {selectedSheet === 'RECIPE_BOOK_CARDS' ? (
          <div className="flex flex-wrap gap-5 justify-start">
            {state.recipes.map((r) => (
              <Printable47mmMealCard
                key={r.id}
                recipe={r}
                monogram={state.appBranding.monogramInitials}
                sizePx={188}
              />
            ))}
          </div>
        ) : selectedSheet === 'WEEKLY_MEAL_SCHEDULE' || selectedSheet === 'MONTHLY_MEAL_SCHEDULE' ? (
          <div className="space-y-2">
            {state.plannedMeals.map((m) => (
              <div key={m.id} className="py-2 border-b border-slate-100 flex justify-between text-sm">
                <div>
                  <span className="font-bold">{m.dateString}</span> • {m.mealType} ({m.servingTime}) —{' '}
                  {m.customTitle || recipeMap.get(m.recipeId || '')?.title}
                </div>
                <span className="text-slate-500">{m.servingsPlanned} servings</span>
              </div>
            ))}
          </div>
        ) : selectedSheet === 'SHOPPING_LIST' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {state.groceryItems.map((g) => (
              <div key={g.id} className="p-2 border border-slate-200 rounded-lg text-sm flex justify-between">
                <span>
                  [ {g.isPurchased ? '✓' : ' '} ] {g.name} ({g.quantity} {g.unit})
                </span>
                <span className="font-semibold">{formatPriceCents(g.estimatedCostCents, currency)}</span>
              </div>
            ))}
          </div>
        ) : selectedSheet === 'WEEKLY_CHORE_CHART' ? (
          <div className="space-y-2">
            {state.chores
              .filter((c) => !c.isDeleted)
              .map((c) => (
                <div key={c.id} className="py-2 border-b border-slate-100 flex justify-between text-sm">
                  <span>
                    [ {c.status === 'COMPLETED' ? '✓' : ' '} ] <strong>{c.title}</strong> ({c.zone})
                  </span>
                  <span className="text-slate-600">
                    {c.assignedMemberName || 'Open Claim'} • Due {c.dueDateString} ({c.points} pts)
                  </span>
                </div>
              ))}
          </div>
        ) : selectedSheet === 'GIFT_BUDGET_ALLOCATION' ? (
          <div className="space-y-2">
            <div className="text-sm font-bold mb-2">
              Annual Gift Pool: {formatPriceCents(giftBudgetPlan.annualBudgetCents, currency)}
            </div>
            {giftBudgetPlan.allocations.map((a) => (
              <div key={a.targetId} className="py-1.5 border-b border-slate-100 flex justify-between text-sm">
                <span>
                  {a.displayName} ({a.roleLabel})
                </span>
                <span className="font-semibold">
                  {a.percentage}% • {formatPriceCents(a.annualAmountCents, currency)}/yr
                </span>
              </div>
            ))}
          </div>
        ) : selectedSheet === 'EMERGENCY_EXTERNAL_CONTACTS' ? (
          <div className="space-y-2">
            {state.externalContacts.map((c) => (
              <div key={c.id} className="py-2 border-b border-slate-100 flex justify-between text-sm">
                <span>
                  <strong>{c.fullName}</strong> ({c.roleOrService})
                </span>
                <span className="font-mono">{c.phoneNumber || c.email}</span>
              </div>
            ))}
          </div>
        ) : selectedSheet === 'RELATIONSHIPS_DATES_CALENDAR' ? (
          <div className="space-y-2">
            {upcomingRelationshipDates.map((d) => (
              <div key={d.id} className="py-2 border-b border-slate-100 flex justify-between text-sm">
                <span>
                  <strong>{d.nextOccurrenceDateString}</strong> — {d.title}
                </span>
                <span>{d.preferredCareChannel}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm space-y-2 text-slate-700">
            <p>
              <strong>Household Members:</strong> {state.members.map((m) => m.name).join(', ')}
            </p>
            <p>
              <strong>Pantry Items:</strong> {state.inventory.length} •{' '}
              <strong>Wardrobe Garments:</strong> {state.wardrobeItems.length} •{' '}
              <strong>Library Books:</strong> {state.libraryBooks.length} •{' '}
              <strong>Body Care Routines:</strong> {state.bodyCareRoutines.length}
            </p>
            <p>
              <strong>Open Maintenance Tasks:</strong>{' '}
              {state.maintenanceTasks.filter((t) => t.status !== 'COMPLETED').map((t) => t.title).join('; ') || 'None'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export const FamilyProfilesScreen: React.FC = () => {
  const {
    state,
    activeMember,
    setActiveMemberId,
    saveFamilyMember,
    deleteFamilyMember,
    setPermissionOverride,
    updateGovernancePolicy,
    updateAppBranding,
    resetSpaceData,
    showBanner,
  } = useFamilyOS();

  const [mName, setMName] = useState('');
  const [mRole, setMRole] = useState('Family Member');
  const [mEmoji, setMEmoji] = useState('🌟');
  const [mAllergies, setMAllergies] = useState('');
  const [permMemberId, setPermMemberId] = useState(activeMember.id);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim()) return;
    saveFamilyMember({
      id: `mem_${Math.random().toString(36).slice(2, 9)}`,
      name: mName.trim(),
      role: mRole.trim() || 'Member',
      avatarEmoji: mEmoji || '👤',
      avatarColorHex: '#4A66F5',
      allergies: mAllergies
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      dietaryRestrictions: [],
      favoriteFoods: [],
      dislikes: [],
      dailyCalorieTarget: 2000,
      dailyProteinGrams: 100,
      email: '',
      phoneNumber: '',
      careOutreachHandle: '',
      pointsBalance: 0,
    });
    setMName('');
    setMAllergies('');
    showBanner(`Added ${mName.trim()} to Household Profiles`);
  };

  const toggleSpacePerm = (
    space: (typeof ALL_GOVERNANCE_SPACES)[number],
    field: keyof SpacePermission
  ) => {
    const curr = state.permissionOverrides[permMemberId]?.[space] || {
      canView: true,
      canCreate: true,
      canCheckOff: true,
      canEditOrDelete: false,
    };
    setPermissionOverride(permMemberId, space, { ...curr, [field]: !curr[field] });
  };

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            Profiles, RBAC Permissions & Branding
          </div>
          <h1 className="font-serif-display text-2xl font-bold">
            Family Members & Household Governance
          </h1>
        </div>
        <Users className="w-7 h-7 text-[var(--accent-primary)]" />
      </div>

      {/* Members Directory */}
      <div className="sanctuary-card rounded-3xl p-5 space-y-4">
        <h2 className="font-semibold text-base">Household Members ({state.members.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.members.map((m) => {
            const isActive = m.id === activeMember.id;
            return (
              <div
                key={m.id}
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                  isActive
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl">{m.avatarEmoji}</span>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">
                      {m.name} {isActive && '• Active'}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {m.role} • {m.pointsBalance} pts
                      {m.allergies.length > 0 && ` • Allergies: ${m.allergies.join(', ')}`}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!isActive && (
                    <button
                      onClick={() => setActiveMemberId(m.id)}
                      className="px-2.5 py-1 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                    >
                      Switch
                    </button>
                  )}
                  {state.members.length > 1 && (
                    <button
                      onClick={() => deleteFamilyMember(m.id)}
                      className="p-1.5 rounded-xl text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2">
          <input
            type="text"
            required
            value={mName}
            onChange={(e) => setMName(e.target.value)}
            placeholder="Member name"
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
          />
          <input
            type="text"
            value={mRole}
            onChange={(e) => setMRole(e.target.value)}
            placeholder="Role (e.g., Parent, Child)"
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
          />
          <input
            type="text"
            value={mAllergies}
            onChange={(e) => setMAllergies(e.target.value)}
            placeholder="Allergies (comma separated)"
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={mEmoji}
              onChange={(e) => setMEmoji(e.target.value)}
              className="w-14 text-center px-2 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
            />
            <button
              type="submit"
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </form>
      </div>

      {/* RBAC & Governance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-base">
              <Shield className="w-5 h-5 text-[var(--accent-primary)]" />
              Per-Space Permission Overrides
            </div>
            <select
              value={permMemberId}
              onChange={(e) => setPermMemberId(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
            >
              {state.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1 text-xs">
            {ALL_GOVERNANCE_SPACES.map((sp) => {
              const p = state.permissionOverrides[permMemberId]?.[sp] || {
                canView: true,
                canCreate: true,
                canCheckOff: true,
                canEditOrDelete: false,
              };
              return (
                <div
                  key={sp}
                  className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                >
                  <span className="font-semibold">{sp.replace('_', ' ')}</span>
                  <div className="flex gap-1.5">
                    {(['canView', 'canCreate', 'canCheckOff', 'canEditOrDelete'] as const).map(
                      (k) => (
                        <button
                          key={k}
                          onClick={() => toggleSpacePerm(sp, k)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold ${
                            p[k]
                              ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                              : 'bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {k.replace('can', '')}
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Household Branding & Policy Controls */}
        <div className="sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2 font-semibold text-base">
            <Lock className="w-5 h-5 text-[var(--accent-primary)]" />
            Governance Rules & Crest Branding
          </div>

          <div className="space-y-2 text-xs">
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer">
              <span>Require parent approval for Child chore completions</span>
              <input
                type="checkbox"
                checked={state.governancePolicy.requireApprovalForChildChores}
                onChange={(e) =>
                  updateGovernancePolicy((g) => ({
                    ...g,
                    requireApprovalForChildChores: e.target.checked,
                  }))
                }
              />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer">
              <span>Quiet Hours Alert Protection</span>
              <input
                type="checkbox"
                checked={state.governancePolicy.quietHours.enabled}
                onChange={(e) =>
                  updateGovernancePolicy((g) => ({
                    ...g,
                    quietHours: { ...g.quietHours, enabled: e.target.checked },
                  }))
                }
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={state.appBranding.customAppName}
              onChange={(e) =>
                updateAppBranding((b) => ({ ...b, customAppName: e.target.value }))
              }
              placeholder="Workspace App Name"
              className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
            />
            <input
              type="text"
              maxLength={4}
              value={state.appBranding.monogramInitials}
              onChange={(e) =>
                updateAppBranding((b) => ({ ...b, monogramInitials: e.target.value.toUpperCase() }))
              }
              placeholder="Monogram"
              className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
            />
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <div className="text-[11px] font-bold uppercase text-rose-500">
              Clean-Slate Space Resets
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['KITCHEN', 'CHORES', 'WARDROBE', 'BODY_CARE', 'LIBRARY_GROWTH'] as const).map(
                (sp) => (
                  <button
                    key={sp}
                    onClick={() => resetSpaceData(sp)}
                    className="px-2.5 py-1 rounded-xl bg-rose-500/10 text-rose-600 text-[11px] font-semibold hover:bg-rose-500/20"
                  >
                    Clear {sp.replace('_', ' ')}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Audit Log */}
      <div className="sanctuary-card rounded-3xl p-5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Recent Governance & Admin Audit Log
        </div>
        {state.auditLogs.slice(0, 6).map((a) => (
          <div
            key={a.id}
            className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs flex justify-between gap-2"
          >
            <span>
              <strong>{a.actionTitle}</strong> — {a.details} ({a.actorName})
            </span>
            <span className="text-[var(--text-secondary)] shrink-0">{a.targetSpace}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SyncCenterScreen: React.FC = () => {
  const { state, setHouseholdName, regenerateInviteCode, setSubScreen, showBanner } = useFamilyOS();

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            Invite Code, Local Accounts & Portable Snapshot
          </div>
          <h1 className="font-serif-display text-2xl font-bold">Household Collaboration & Sync</h1>
        </div>
        <RefreshCw className="w-7 h-7 text-[var(--accent-primary)]" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="sanctuary-card rounded-3xl p-5 space-y-4">
          <h2 className="font-semibold text-base">Household Identity & Invite Code</h2>
          <input
            type="text"
            value={state.householdName}
            onChange={(e) => setHouseholdName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-semibold"
          />
          <div className="p-4 rounded-2xl bg-[var(--bg-surface-variant)] flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase font-bold text-[var(--text-secondary)]">
                Household Join Code
              </div>
              <div className="font-mono text-2xl font-bold tracking-widest text-[var(--accent-primary)]">
                {state.householdInviteCode}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(state.householdInviteCode);
                  showBanner('Copied household invite code');
                }}
                className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                aria-label="Copy invite code"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                onClick={regenerateInviteCode}
                className="p-2.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                aria-label="Regenerate code"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="sanctuary-card rounded-3xl p-5 space-y-3">
          <h2 className="font-semibold text-base">Offline-First Storage & Portable Backup</h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            All recipes, pantry records, chores, wardrobe pieces, body care routines, books, and relationship calendars persist locally on your device automatically. Use JSON Snapshot Export in Settings to transfer across devices.
          </p>
          <button
            onClick={() => setSubScreen('SETTINGS')}
            className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
          >
            Open Backup & Restore Tools →
          </button>
        </div>
      </div>
    </div>
  );
};

export const SettingsScreen: React.FC = () => {
  const {
    state,
    settingsTab,
    setSettingsTab,
    updateAppSettings,
    updateReminderSettings,
    exportFullBackupJson,
    importFullBackupJson,
    restoreStarterSeedData,
    showBanner,
  } = useFamilyOS();

  const fileRef = useRef<HTMLInputElement>(null);

  const tabs: Array<[SettingsSubmenuTab, string]> = useMemo(
    () => [
      ['APPEARANCE_CARDS', 'Appearance & Mood'],
      ['UNITS_BUDGET', 'Units & Safety'],
      ['SPACES_RULES', 'Spaces & Launch'],
      ['ALERTS_PRINT', 'Reminders'],
      ['DATABASE_BACKUP', 'JSON Backup & Seed'],
      ['PRIVACY_ABOUT', 'About FamilyOS'],
    ],
    []
  );

  const handleDownloadBackup = () => {
    const json = exportFullBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `familyos_backup_${todayIsoDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showBanner('Downloaded full JSON household backup');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importFullBackupJson(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Sliders className="w-6 h-6 text-[var(--accent-primary)]" />
          <div>
            <h1 className="font-serif-display text-2xl font-bold">Sanctuary Settings</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Customize curated mood palettes, measurement units, reminders, and JSON backups.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setSettingsTab(id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                settingsTab === id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                  : 'bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {settingsTab === 'APPEARANCE_CARDS' && (
        <div className="space-y-5">
          <div className="sanctuary-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-base">
              <Palette className="w-5 h-5 text-[var(--accent-primary)]" />
              Curated Mood Themes (6 Palettes)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(Object.keys(APP_MOOD_THEMES) as AppMoodTheme[]).map((themeKey) => {
                const meta = APP_MOOD_THEMES[themeKey];
                const active = state.appSettings.moodTheme === themeKey;
                return (
                  <button
                    key={themeKey}
                    onClick={() => updateAppSettings((s) => ({ ...s, moodTheme: themeKey }))}
                    className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] shadow-sm'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div
                      style={{ backgroundColor: meta.swatchHex }}
                      className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-white"
                    >
                      {active && <Check className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="font-semibold text-sm">{meta.title}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {meta.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <span className="text-xs font-bold uppercase text-[var(--text-secondary)]">
                Luminance Mode:
              </span>
              {(['SYSTEM', 'LIGHT', 'DARK'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => updateAppSettings((s) => ({ ...s, themeMode: mode }))}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                    state.appSettings.themeMode === mode
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                      : 'bg-[var(--bg-surface-variant)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {settingsTab === 'UNITS_BUDGET' && (
        <div className="sanctuary-card rounded-3xl p-5 space-y-4">
          <h2 className="font-semibold text-base">Measurement System & Allergy Sentinel</h2>
          <div className="flex flex-wrap gap-2">
            {(['US_IMPERIAL', 'METRIC'] as const).map((sys) => (
              <button
                key={sys}
                onClick={() => updateAppSettings((s) => ({ ...s, measurementSystem: sys }))}
                className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                  state.appSettings.measurementSystem === sys
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'bg-[var(--bg-surface-variant)]'
                }`}
              >
                {sys === 'US_IMPERIAL' ? 'US Imperial (cups, lb, °F)' : 'Metric (g, ml, °C)'}
              </button>
            ))}
          </div>
          <label className="flex items-center justify-between p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs cursor-pointer">
            <span>Enable Household Allergy Sentinel Warnings</span>
            <input
              type="checkbox"
              checked={state.appSettings.enableAllergyShield}
              onChange={(e) =>
                updateAppSettings((s) => ({ ...s, enableAllergyShield: e.target.checked }))
              }
            />
          </label>
          <label className="flex items-center justify-between p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs cursor-pointer">
            <span>Show Estimated Cost Badges in Grocery & Wishlists</span>
            <input
              type="checkbox"
              checked={state.appSettings.showPricesInLists}
              onChange={(e) =>
                updateAppSettings((s) => ({ ...s, showPricesInLists: e.target.checked }))
              }
            />
          </label>
        </div>
      )}

      {settingsTab === 'SPACES_RULES' && (
        <div className="sanctuary-card rounded-3xl p-5 space-y-3 text-xs">
          <h2 className="font-semibold text-base">Launch Experience</h2>
          <label className="flex items-center justify-between p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer">
            <span>Show Peaceful Sanctuary Cover Screen on Launch</span>
            <input
              type="checkbox"
              checked={state.appSettings.showPeacefulCoverOnLaunch}
              onChange={(e) =>
                updateAppSettings((s) => ({
                  ...s,
                  showPeacefulCoverOnLaunch: e.target.checked,
                }))
              }
            />
          </label>
        </div>
      )}

      {settingsTab === 'ALERTS_PRINT' && (
        <div className="sanctuary-card rounded-3xl p-5 space-y-3 text-xs">
          <h2 className="font-semibold text-base">Household Reminder Preferences</h2>
          {(
            [
              ['enableMealReminders', 'Meal Prep Lead Reminders'],
              ['enableExpiringAlerts', 'Expiring Pantry & PAO Alerts'],
              ['enableChoreReminders', 'Daily Chore Schedule Nudges'],
              ['enableCalendarAlerts', 'Family Calendar Event Alerts'],
              ['enableRelationshipReminders', 'Birthday & Check-In Nudges'],
            ] as Array<[keyof typeof state.reminderSettings, string]>
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer"
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={Boolean(state.reminderSettings[key])}
                onChange={(e) =>
                  updateReminderSettings((r) => ({ ...r, [key]: e.target.checked }))
                }
              />
            </label>
          ))}
        </div>
      )}

      {settingsTab === 'DATABASE_BACKUP' && (
        <div className="sanctuary-card rounded-3xl p-5 space-y-4">
          <h2 className="font-semibold text-base">Full Household Backup & Seed Restore</h2>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleDownloadBackup}
              className="px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Export JSON Backup
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4" /> Import JSON Backup
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              onClick={restoreStarterSeedData}
              className="px-4 py-2.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" /> Restore Starter Sanctuary Data
            </button>
          </div>
        </div>
      )}

      {settingsTab === 'PRIVACY_ABOUT' && (
        <div className="sanctuary-card rounded-3xl p-5 space-y-2">
          <h2 className="font-serif-display text-xl font-bold">About {state.appBranding.customAppName}</h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {state.appBranding.customAppName} brings together Kitchen & Meals, Home Chores, Wardrobe & Outfit Studio, Body Care Rituals, Home Library & Focus Growth, Relationships & Gift Budgeting, Home Maintenance, and Printable Sheets in one unified household workspace.
          </p>
        </div>
      )}
    </div>
  );
};
