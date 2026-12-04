import React from 'react';
import { useFamilyOS } from '../store/FamilyOSContext';
import type { SpaceWorkspace } from '../types';

const SPACE_TABS: Record<SpaceWorkspace, string[]> = {
  KITCHEN: ['Overview Hub', 'Meal Planner', 'Cookbook', 'Pantry & Groceries', 'Kitchen Wishlist'],
  CHORES: ['Today & Board', 'Schedule & Rotations', 'Supplies & Manuals', 'Review & Rewards', 'Chores Wishlist'],
  WARDROBE: ['Closet', 'Outfit Planner', 'Capsules & Packing', 'Laundry & Care', 'Wardrobe Wishlist'],
  BODY_CARE: ['Daily Routines', 'Bathroom Shelf', 'Refills & Expiry', 'Ritual Logs', 'Body Care Wishlist'],
  LIBRARY_GROWTH: ['Home Library', 'Study Areas & Timer', 'Growth Goals', 'Notes & AI Mentor', 'Library Wishlist'],
};

export const SpaceTabBar: React.FC = () => {
  const { activeSpace, spaceTabs, setSpaceTab } = useFamilyOS();
  const labels = SPACE_TABS[activeSpace];
  const activeIdx = spaceTabs[activeSpace] ?? 0;

  return (
    <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 backdrop-blur-md px-4 sm:px-6 overflow-x-auto no-print">
      <div className="max-w-7xl mx-auto flex items-center gap-1.5 py-2">
        {labels.map((label, idx) => {
          const isActive = activeIdx === idx;
          return (
            <button
              key={label}
              onClick={() => setSpaceTab(activeSpace, idx)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-variant)]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
