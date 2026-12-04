import React from 'react';
import {
  Bell,
  Calculator,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { SPACE_WORKSPACE_META } from '../types';

interface TopBarProps {
  onOpenMobileNav: () => void;
}

const SUBSCREEN_TITLES: Record<string, string> = {
  NUTRITION: 'Family Nutrition & Macros',
  BUDGET: 'Household Budget & Gift Planner',
  FOOD_WASTE: 'Food Waste & Rescue Log',
  AI_ASSISTANT: 'AI Kitchen & Household Chef',
  FAMILY_PROFILES: 'Household Members & Admin',
  REPORTS: 'Household Analytics & Reports',
  COOKING_MODE: 'Hands-Free Cooking Mode',
  RECIPE_DETAIL: 'Recipe Card & Prep',
  REMINDERS_CALENDAR: 'Family Calendar & Briefings',
  SETTINGS: 'Settings & Preferences',
  SYNC_CENTER: 'Collaboration & Sync Center',
  HOME_MAINTENANCE: 'Home Maintenance & Service',
  OUTFIT_PLANNER: 'Outfit Canvas Studio',
  SPACE_WISHLIST: 'Curated Space Wishlist',
  RELATIONSHIPS: 'Relationships & Family Tree',
  PRINT_CENTER: 'Household Print Center',
};

export const FamilyOSTopBar: React.FC<TopBarProps> = ({ onOpenMobileNav }) => {
  const {
    state,
    activeSpace,
    subScreen,
    setSubScreen,
    activeMember,
    setActiveMemberId,
    setShowSearchModal,
    setShowUnitConverter,
    setShowNotificationsModal,
    unreadNotificationCount,
    updateAppSettings,
  } = useFamilyOS();

  const headerTitle =
    subScreen !== 'NONE'
      ? SUBSCREEN_TITLES[subScreen] || 'FamilyOS'
      : SPACE_WORKSPACE_META[activeSpace].title;

  const headerSubtitle =
    subScreen !== 'NONE'
      ? `${state.householdName} • Workspace Tool`
      : SPACE_WORKSPACE_META[activeSpace].subtitle;

  const cycleThemeMode = () => {
    const order = ['SYSTEM', 'LIGHT', 'DARK'] as const;
    const next = order[(order.indexOf(state.appSettings.themeMode) + 1) % order.length];
    updateAppSettings((p) => ({ ...p, themeMode: next }));
  };

  const toggleDesignEdition = () => {
    updateAppSettings((p) => ({
      ...p,
      designEdition:
        p.designEdition === 'PREMIUM_EDITORIAL' ? 'MINIMALIST' : 'PREMIUM_EDITORIAL',
    }));
  };

  return (
    <header className="sticky top-0 z-30 sanctuary-card border-b border-[var(--border-subtle)] px-4 sm:px-6 py-3 no-print">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobileNav}
            aria-label="Open navigation"
            className="lg:hidden p-2 rounded-xl bg-[var(--bg-surface-variant)] text-[var(--text-primary)] hover:opacity-80"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-serif-display text-lg sm:text-xl font-bold tracking-tight truncate">
              {headerTitle}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {headerSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Active Member Switcher */}
          <div className="hidden md:flex items-center gap-1.5 bg-[var(--bg-surface-variant)] px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)]">
            <Users className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <select
              aria-label="Active family member"
              value={activeMember.id}
              onChange={(e) => setActiveMemberId(e.target.value)}
              className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
            >
              {state.members.map((m) => (
                <option key={m.id} value={m.id} className="text-slate-900">
                  {m.avatarEmoji} {m.name} ({m.role.split('/')[0].trim()})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowSearchModal(true)}
            title="Universal Household Search"
            className="p-2 rounded-xl bg-[var(--bg-surface-variant)] hover:bg-[var(--accent-primary-soft)] transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowUnitConverter(true)}
            title="Kitchen & Home Unit Converter"
            className="p-2 rounded-xl bg-[var(--bg-surface-variant)] hover:bg-[var(--accent-primary-soft)] transition-colors"
          >
            <Calculator className="w-4 h-4" />
          </button>

          <button
            onClick={toggleDesignEdition}
            title={`Edition: ${state.appSettings.designEdition === 'PREMIUM_EDITORIAL' ? 'Editorial' : 'Minimalist'}`}
            className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface-variant)] hover:bg-[var(--accent-primary-soft)] text-xs font-medium"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>
              {state.appSettings.designEdition === 'PREMIUM_EDITORIAL'
                ? 'Editorial'
                : 'Minimal'}
            </span>
          </button>

          <button
            onClick={cycleThemeMode}
            title={`Theme mode: ${state.appSettings.themeMode}`}
            className="p-2 rounded-xl bg-[var(--bg-surface-variant)] hover:bg-[var(--accent-primary-soft)] transition-colors"
          >
            {state.appSettings.themeMode === 'DARK' ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </button>

          <button
            onClick={() => setShowNotificationsModal(true)}
            title="Household Alerts & Notifications"
            className="relative p-2 rounded-xl bg-[var(--bg-surface-variant)] hover:bg-[var(--accent-primary-soft)] transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          {subScreen !== 'NONE' && (
            <button
              onClick={() => setSubScreen('NONE')}
              className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold hover:opacity-90"
            >
              Back to Space
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
