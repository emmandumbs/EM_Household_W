import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogOut,
  Printer,
  RefreshCw,
  Settings,
  Shirt,
  Sparkles,
  Users,
  UtensilsCrossed,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import type { SpaceWorkspace, SubScreen } from '../types';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const FamilyOSRoyalIndigoSidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  onCloseMobile,
}) => {
  const {
    state,
    activeSpace,
    setActiveSpace,
    subScreen,
    setSubScreen,
    setLaunchStage,
    activeMember,
    signOutToAuthGate,
  } = useFamilyOS();

  const navigateSpace = (space: SpaceWorkspace, tab = 0) => {
    setActiveSpace(space, tab);
    onCloseMobile();
  };

  const navigateSub = (screen: SubScreen) => {
    setSubScreen(screen);
    onCloseMobile();
  };

  const itemClass = (active: boolean) =>
    `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
      active
        ? 'bg-white/20 text-white shadow-sm ring-1 ring-white/25 font-semibold'
        : 'text-white/80 hover:bg-white/10 hover:text-white'
    }`;

  const content = (
    <div className="sidebar-gradient h-full flex flex-col justify-between p-4 select-none overflow-y-auto">
      <div className="space-y-5">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-1 pt-1">
          <button
            onClick={() => {
              setLaunchStage('COVER');
              onCloseMobile();
            }}
            className="flex items-center gap-3 text-left group"
          >
            <img
              src="/assets/images/royal_indigo_sanctuary_icon_1795903993901.webp"
              alt="FamilyOS Crest"
              className="w-10 h-10 rounded-xl shadow-md object-cover ring-1 ring-white/30 group-hover:scale-105 transition-transform"
            />
            <div>
              <div className="font-serif-display font-bold text-lg leading-tight tracking-tight text-white">
                {state.appBranding.customAppName || 'FamilyOS'}
              </div>
              <div className="text-[11px] text-white/75 truncate max-w-[140px]">
                {state.householdName}
              </div>
            </div>
          </button>
          <button
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-white/80 hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section: COMMAND */}
        <div>
          <div className="px-3 mb-1.5 text-[10px] font-bold tracking-[0.14em] text-white/55 uppercase">
            Command
          </div>
          <div className="space-y-1">
            <button
              onClick={() => navigateSpace('KITCHEN', 0)}
              className={itemClass(activeSpace === 'KITCHEN' && subScreen === 'NONE')}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Household Hub</span>
            </button>
            <button
              onClick={() => {
                setLaunchStage('COVER');
                onCloseMobile();
              }}
              className={itemClass(false)}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Sanctuary Portal</span>
            </button>
            <button
              onClick={() => navigateSub('REMINDERS_CALENDAR')}
              className={itemClass(subScreen === 'REMINDERS_CALENDAR')}
            >
              <CalendarDays className="w-4 h-4 shrink-0" />
              <span>Family Calendar</span>
            </button>
          </div>
        </div>

        {/* Section: KITCHEN & HOME */}
        <div>
          <div className="px-3 mb-1.5 text-[10px] font-bold tracking-[0.14em] text-white/55 uppercase">
            Kitchen & Home
          </div>
          <div className="space-y-1">
            <button
              onClick={() => navigateSpace('KITCHEN', 1)}
              className={itemClass(activeSpace === 'KITCHEN' && subScreen === 'NONE')}
            >
              <UtensilsCrossed className="w-4 h-4 shrink-0" />
              <span>Kitchen & Meals</span>
            </button>
            <button
              onClick={() => navigateSpace('CHORES', 0)}
              className={itemClass(activeSpace === 'CHORES' && subScreen === 'NONE')}
            >
              <CheckSquare className="w-4 h-4 shrink-0" />
              <span>Home Chores</span>
            </button>
            <button
              onClick={() => navigateSub('HOME_MAINTENANCE')}
              className={itemClass(subScreen === 'HOME_MAINTENANCE')}
            >
              <Wrench className="w-4 h-4 shrink-0" />
              <span>Home Maintenance</span>
            </button>
          </div>
        </div>

        {/* Section: LIFESTYLE & CARE */}
        <div>
          <div className="px-3 mb-1.5 text-[10px] font-bold tracking-[0.14em] text-white/55 uppercase">
            Lifestyle & Care
          </div>
          <div className="space-y-1">
            <button
              onClick={() => navigateSpace('WARDROBE', 0)}
              className={itemClass(activeSpace === 'WARDROBE' && subScreen === 'NONE')}
            >
              <Shirt className="w-4 h-4 shrink-0" />
              <span>Wardrobe</span>
            </button>
            <button
              onClick={() => navigateSpace('BODY_CARE', 0)}
              className={itemClass(activeSpace === 'BODY_CARE' && subScreen === 'NONE')}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Body Care</span>
            </button>
            <button
              onClick={() => navigateSpace('LIBRARY_GROWTH', 0)}
              className={itemClass(activeSpace === 'LIBRARY_GROWTH' && subScreen === 'NONE')}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Library & Growth</span>
            </button>
            <button
              onClick={() => navigateSub('RELATIONSHIPS')}
              className={itemClass(subScreen === 'RELATIONSHIPS')}
            >
              <HeartHandshake className="w-4 h-4 shrink-0" />
              <span>Relationships</span>
            </button>
          </div>
        </div>

        {/* Section: TOOLS & INSIGHTS */}
        <div>
          <div className="px-3 mb-1.5 text-[10px] font-bold tracking-[0.14em] text-white/55 uppercase">
            Tools & Insights
          </div>
          <div className="space-y-1">
            <button
              onClick={() => navigateSub('BUDGET')}
              className={itemClass(subScreen === 'BUDGET')}
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span>Budgets & Finance</span>
            </button>
            <button
              onClick={() => navigateSub('REPORTS')}
              className={itemClass(subScreen === 'REPORTS')}
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>Household Reports</span>
            </button>
            <button
              onClick={() => navigateSub('PRINT_CENTER')}
              className={itemClass(subScreen === 'PRINT_CENTER')}
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Print & Export</span>
            </button>
            <button
              onClick={() => navigateSub('AI_ASSISTANT')}
              className={itemClass(subScreen === 'AI_ASSISTANT')}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>AI Kitchen & Chef</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Profile & Admin Footer */}
      <div className="pt-4 mt-4 border-t border-white/15 space-y-2">
        <button
          onClick={() => navigateSub('SYNC_CENTER')}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white/90"
        >
          <span className="flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Collaboration & Sync</span>
          </span>
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/15">
            {state.householdInviteCode}
          </span>
        </button>

        <button
          onClick={() => navigateSub('FAMILY_PROFILES')}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-left"
        >
          <span className="w-8 h-8 rounded-full flex items-center justify-center bg-white/20 text-base">
            {activeMember.avatarEmoji}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">
              {activeMember.name}
            </div>
            <div className="text-[11px] text-white/70 truncate">
              {activeMember.role} • {activeMember.pointsBalance} pts
            </div>
          </div>
          <Users className="w-3.5 h-3.5 text-white/70 shrink-0" />
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => navigateSub('SETTINGS')}
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
          <button
            onClick={() => {
              signOutToAuthGate();
              onCloseMobile();
            }}
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Account</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 no-print">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
