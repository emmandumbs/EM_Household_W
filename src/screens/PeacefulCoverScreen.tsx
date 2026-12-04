import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckSquare,
  HeartHandshake,
  Shirt,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import type { SpaceWorkspace } from '../types';

export const PeacefulCoverScreen: React.FC = () => {
  const {
    state,
    activeMember,
    setActiveSpace,
    setSubScreen,
    setLaunchStage,
    upcomingRelationshipDates,
  } = useFamilyOS();

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const nextCare = upcomingRelationshipDates[0];
  const pendingChoresCount = state.chores.filter(
    (c) => !c.isDeleted && c.status === 'PENDING'
  ).length;
  const openRoutinesCount = state.bodyCareRoutines.length;

  const enterSpace = (space: SpaceWorkspace) => {
    setActiveSpace(space, 0);
    setLaunchStage('WORKSPACE');
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col justify-between p-5 sm:p-8 lg:p-12">
      {/* Sanctuary Cover Background Artwork */}
      <div className="fixed inset-0 -z-10">
        <img
          src="/assets/images/img_peaceful_home_cover_1796141977554.jpg"
          alt="Calm sanctuary interior"
          className="w-full h-full object-cover opacity-20 dark:opacity-15"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[var(--bg-canvas-start)]/90 via-[var(--bg-canvas-end)]/85 to-[var(--bg-canvas-start)]/95" />
      </div>

      <div className="max-w-5xl w-full mx-auto space-y-8 my-auto">
        {/* Top Date & Household Pill Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/images/royal_indigo_sanctuary_icon_1795903993901.webp"
              alt="FamilyOS Crest"
              className="w-11 h-11 rounded-2xl shadow-md object-cover ring-1 ring-[var(--border-subtle)]"
            />
            <div>
              <span className="text-xs font-bold tracking-[0.15em] uppercase text-[var(--accent-primary)]">
                {state.appBranding.customAppName} • {state.householdName}
              </span>
              <div className="text-xs text-[var(--text-secondary)]">{dateLabel}</div>
            </div>
          </div>

          <button
            onClick={() => enterSpace('KITCHEN')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold shadow-sm hover:opacity-90"
          >
            <span>Enter Household Hub</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Hero Greeting */}
        <div className="sanctuary-card rounded-3xl p-6 sm:p-8 shadow-xl space-y-4">
          <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            {greeting}, {activeMember.name.split(' ')[0]}.
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            &ldquo;Calm rhythms at home begin with clear tables, shared care, and unhurried evenings.&rdquo;
          </p>

          {nextCare && (
            <button
              onClick={() => {
                setLaunchStage('WORKSPACE');
                setSubScreen('RELATIONSHIPS');
              }}
              className="w-full sm:w-auto flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[var(--accent-primary-soft)] text-left hover:opacity-90 transition-opacity"
            >
              <CalendarDays className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span className="text-xs font-medium">
                Upcoming Care Moment: <strong>{nextCare.title}</strong> in{' '}
                {nextCare.daysUntil === 0 ? 'today' : `${nextCare.daysUntil} day(s)`}
              </span>
            </button>
          )}
        </div>

        {/* 5 Space Portal Cards + Relationships */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            onClick={() => enterSpace('KITCHEN')}
            className="sanctuary-card rounded-2xl p-5 text-left hover:scale-[1.01] transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {state.recipes.length} recipes
              </span>
            </div>
            <h2 className="font-serif-display text-lg font-bold group-hover:text-[var(--accent-primary)]">
              Kitchen & Meals
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Weekly menu, allergy sentinel, pantry stock & smart grocery list
            </p>
          </button>

          <button
            onClick={() => enterSpace('CHORES')}
            className="sanctuary-card rounded-2xl p-5 text-left hover:scale-[1.01] transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                <CheckSquare className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {pendingChoresCount} active
              </span>
            </div>
            <h2 className="font-serif-display text-lg font-bold group-hover:text-[var(--accent-primary)]">
              Home Chores
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Smart member rotations, cleaning supplies, appliance manuals & rewards
            </p>
          </button>

          <button
            onClick={() => enterSpace('WARDROBE')}
            className="sanctuary-card rounded-2xl p-5 text-left hover:scale-[1.01] transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
                <Shirt className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {state.wardrobeItems.length} pieces
              </span>
            </div>
            <h2 className="font-serif-display text-lg font-bold group-hover:text-[var(--accent-primary)]">
              Wardrobe
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Closet wear-tracking, outfit canvas studio, capsules & laundry bridge
            </p>
          </button>

          <button
            onClick={() => enterSpace('BODY_CARE')}
            className="sanctuary-card rounded-2xl p-5 text-left hover:scale-[1.01] transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {openRoutinesCount} rituals
              </span>
            </div>
            <h2 className="font-serif-display text-lg font-bold group-hover:text-[var(--accent-primary)]">
              Body Care
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Morning & evening routines, bathroom shelf PAO expiry & refill triggers
            </p>
          </button>

          <button
            onClick={() => enterSpace('LIBRARY_GROWTH')}
            className="sanctuary-card rounded-2xl p-5 text-left hover:scale-[1.01] transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-700 dark:text-violet-300 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {state.libraryBooks.length} books
              </span>
            </div>
            <h2 className="font-serif-display text-lg font-bold group-hover:text-[var(--accent-primary)]">
              Library & Growth
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Home lending shelf, Pomodoro focus desk, growth goals & AI mentor
            </p>
          </button>

          <button
            onClick={() => {
              setLaunchStage('WORKSPACE');
              setSubScreen('RELATIONSHIPS');
            }}
            className="sanctuary-card rounded-2xl p-5 text-left hover:scale-[1.01] transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {state.relationshipPeople.length} bonds
              </span>
            </div>
            <h2 className="font-serif-display text-lg font-bold group-hover:text-[var(--accent-primary)]">
              Relationships & Gifts
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Family tree, check-in cadence, emergency contacts & gift % allocator
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};
