import React, { useMemo, useState } from 'react';
import { Bell, Calculator, CheckCheck, Search, X } from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { UNIT_DEFINITIONS, convertUnitValue } from '../engines/unitConverter';
import type { UnitCategory } from '../types';

export const UniversalModals: React.FC = () => {
  const {
    state,
    showSearchModal,
    setShowSearchModal,
    showUnitConverter,
    setShowUnitConverter,
    showNotificationsModal,
    setShowNotificationsModal,
    notifications,
    markAllNotificationsRead,
    setActiveSpace,
    setSubScreen,
    openRecipeDetail,
    bannerMessage,
    dismissBanner,
  } = useFamilyOS();

  const [query, setQuery] = useState('');
  const [unitCat, setUnitCat] = useState<UnitCategory>('WEIGHT');
  const [fromUnit, setFromUnit] = useState('lbs');
  const [toUnit, setToUnit] = useState('g');
  const [unitVal, setUnitVal] = useState('1.5');

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: Array<{ title: string; space: string; subtitle: string; onClick: () => void }> = [];

    state.recipes.forEach((r) => {
      if (r.title.toLowerCase().includes(q) || r.tags.some((t) => t.toLowerCase().includes(q))) {
        hits.push({
          title: r.title,
          space: 'Cookbook',
          subtitle: `${r.prepTimeMinutes + r.cookTimeMinutes}m • ${r.calories} kcal`,
          onClick: () => openRecipeDetail(r.id),
        });
      }
    });
    state.inventory.forEach((i) => {
      if (i.name.toLowerCase().includes(q)) {
        hits.push({
          title: i.name,
          space: 'Pantry & Fridge',
          subtitle: `${i.quantity} ${i.unit} in ${i.location}`,
          onClick: () => setActiveSpace('KITCHEN', 3),
        });
      }
    });
    state.chores
      .filter((c) => !c.isDeleted)
      .forEach((c) => {
        if (c.title.toLowerCase().includes(q)) {
          hits.push({
            title: c.title,
            space: 'Chores',
            subtitle: `${c.zone} • +${c.points} pts`,
            onClick: () => setActiveSpace('CHORES', 0),
          });
        }
      });
    state.wardrobeItems.forEach((w) => {
      if (w.name.toLowerCase().includes(q) || w.color.toLowerCase().includes(q)) {
        hits.push({
          title: w.name,
          space: 'Wardrobe',
          subtitle: `${w.color} • ${w.status}`,
          onClick: () => setActiveSpace('WARDROBE', 0),
        });
      }
    });
    state.libraryBooks.forEach((b) => {
      if (b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)) {
        hits.push({
          title: b.title,
          space: 'Library',
          subtitle: `by ${b.author} • ${b.currentPage}/${b.totalPages} pages`,
          onClick: () => setActiveSpace('LIBRARY_GROWTH', 0),
        });
      }
    });
    state.relationshipPeople.forEach((p) => {
      if (p.displayName.toLowerCase().includes(q) || p.relationshipRole.toLowerCase().includes(q)) {
        hits.push({
          title: p.displayName,
          space: 'Relationships',
          subtitle: p.relationshipRole,
          onClick: () => setSubScreen('RELATIONSHIPS'),
        });
      }
    });
    return hits.slice(0, 14);
  }, [query, state, openRecipeDetail, setActiveSpace, setSubScreen]);

  const currentDefs = UNIT_DEFINITIONS[unitCat];
  const convertedOutput = useMemo(() => {
    const num = Number(unitVal);
    if (Number.isNaN(num)) return '—';
    const val = convertUnitValue(num, unitCat, fromUnit, toUnit);
    return Number(val.toFixed(2)).toString();
  }, [unitVal, unitCat, fromUnit, toUnit]);

  const handleCategoryChange = (cat: UnitCategory) => {
    setUnitCat(cat);
    const defs = UNIT_DEFINITIONS[cat];
    setFromUnit(defs[0].code);
    setToUnit(defs[1]?.code || defs[0].code);
  };

  return (
    <>
      {bannerMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-[var(--accent-primary)] text-[var(--accent-on-primary)] px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 text-sm font-medium no-print">
          <span className="flex-1">{bannerMessage}</span>
          <button onClick={dismissBanner} aria-label="Dismiss notification">
            <X className="w-4 h-4 opacity-80 hover:opacity-100" />
          </button>
        </div>
      )}

      {showSearchModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center pt-16 p-4 no-print">
          <div className="w-full max-w-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl shadow-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
              <Search className="w-5 h-5 text-[var(--accent-primary)]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search recipes, pantry items, chores, wardrobe, books, or family..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                onClick={() => setShowSearchModal(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-surface-variant)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-3 space-y-1">
              {!query.trim() ? (
                <p className="text-xs text-[var(--text-secondary)] text-center py-8">
                  Type a keyword to jump straight to any record across all 5 spaces.
                </p>
              ) : searchResults.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] text-center py-8">
                  No matches found for &ldquo;{query}&rdquo;.
                </p>
              ) : (
                searchResults.map((hit, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      hit.onClick();
                      setShowSearchModal(false);
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl hover:bg-[var(--bg-surface-variant)] text-left"
                  >
                    <div>
                      <div className="text-sm font-semibold">{hit.title}</div>
                      <div className="text-xs text-[var(--text-secondary)]">{hit.subtitle}</div>
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                      {hit.space}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showUnitConverter && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[var(--accent-primary)]" />
                <h2 className="font-serif-display text-lg font-bold">Kitchen & Home Unit Converter</h2>
              </div>
              <button
                onClick={() => setShowUnitConverter(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-surface-variant)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['WEIGHT', 'VOLUME', 'SMALL_MEASURE', 'TEMPERATURE', 'DISTANCE'] as UnitCategory[]).map(
                (cat) => (
                  <button
                    key={cat}
                    onClick={() => handleCategoryChange(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      unitCat === cat
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                        : 'bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {cat.replace('_', ' ')}
                  </button>
                )
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Value</label>
                <input
                  type="number"
                  value={unitVal}
                  onChange={(e) => setUnitVal(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Result</label>
                <div className="w-full px-3 py-2 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold text-sm tabular-nums">
                  {convertedOutput} {toUnit}
                </div>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">From</label>
                <select
                  value={fromUnit}
                  onChange={(e) => setFromUnit(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
                >
                  {currentDefs.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">To</label>
                <select
                  value={toUnit}
                  onChange={(e) => setToUnit(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
                >
                  {currentDefs.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {showNotificationsModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-[var(--accent-primary)]" />
                <h2 className="font-serif-display text-lg font-bold">Household Alert Center</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={markAllNotificationsRead}
                  className="flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                </button>
                <button
                  onClick={() => setShowNotificationsModal(false)}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-surface-variant)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-2xl border border-[var(--border-subtle)] ${
                    n.isRead ? 'opacity-70 bg-[var(--bg-surface-variant)]/50' : 'bg-[var(--bg-surface-variant)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{n.title}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                      {n.space}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
