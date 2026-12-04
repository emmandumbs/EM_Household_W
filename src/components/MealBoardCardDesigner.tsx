import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Palette, Printer, Sparkles, X } from 'lucide-react';
import type { CardThemePreset, MealBoardCardStyle, Recipe } from '../types';
import { useFamilyOS } from '../store/FamilyOSContext';

const CARD_PRESETS: Array<{ preset: CardThemePreset; label: string; bg: string; banner: string; accent: string; note: string }> = [
  { preset: 'VINTAGE_BOTANICAL', label: 'Botanical Teal', bg: '#2B5B5E', banner: '#2F3B3C', accent: '#0EA5E9', note: '#E8D8B9' },
  { preset: 'SAFFRON_HARVEST', label: 'Saffron Amber', bg: '#9A5B13', banner: '#4A2C0A', accent: '#F59E0B', note: '#FEF3C7' },
  { preset: 'GARDEN_SAGE', label: 'Garden Sage', bg: '#3B6247', banner: '#1E3526', accent: '#10B981', note: '#ECFDF5' },
  { preset: 'TUSCAN_TERRACOTTA', label: 'Tuscan Clay', bg: '#8C3B2B', banner: '#431A12', accent: '#F97316', note: '#FEF3C7' },
  { preset: 'MIDNIGHT_SLATE', label: 'Midnight Slate', bg: '#273444', banner: '#0F172A', accent: '#818CF8', note: '#F8FAFC' },
];

export const Printable47mmMealCard: React.FC<{
  recipe: Recipe;
  styleConfig?: MealBoardCardStyle;
  monogram?: string;
  sizePx?: number;
}> = ({ recipe, styleConfig, monogram = 'MC', sizePx = 240 }) => {
  const s = styleConfig || recipe.cardStyle;
  const qrPayload = `familyos://recipe/${recipe.id}?title=${encodeURIComponent(recipe.title)}&prep=${recipe.prepTimeMinutes}&cook=${recipe.cookTimeMinutes}&servings=${recipe.servings}`;
  const fontClass =
    s.fontStyle === 'CLASSIC_SERIF'
      ? 'font-serif-display'
      : s.fontStyle === 'EDITORIAL_MONO'
      ? 'font-mono'
      : '';

  const borderStyle =
    s.borderStyle === 'DASHED_CUT'
      ? '2px dashed rgba(255,255,255,0.65)'
      : s.borderStyle === 'DOUBLE_LINE'
      ? '4px double rgba(255,255,255,0.55)'
      : s.borderStyle === 'ROUNDED_GOLD'
      ? '2px solid #EAB308'
      : '1px solid rgba(255,255,255,0.25)';

  return (
    <div
      style={{
        width: sizePx,
        height: sizePx,
        backgroundColor: s.backgroundHex,
        border: borderStyle,
      }}
      className={`rounded-2xl p-3 flex flex-col justify-between text-white shadow-lg relative overflow-hidden select-none ${fontClass}`}
    >
      {/* Top Banner */}
      <div
        style={{ backgroundColor: s.bannerHex }}
        className="rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2"
      >
        <span className="text-[10px] font-bold tracking-wider uppercase truncate">
          {recipe.category.replace('_', ' ')} • {monogram}
        </span>
        <span
          style={{ backgroundColor: s.accentBadgeHex }}
          className="text-[9px] font-bold px-1.5 py-0.5 rounded text-white shrink-0"
        >
          {recipe.prepTimeMinutes + recipe.cookTimeMinutes}m
        </span>
      </div>

      {/* Center Title & Note Strip */}
      <div className="my-auto space-y-1.5 text-center px-1">
        <div className="text-sm font-bold leading-snug line-clamp-2">{recipe.title}</div>
        <div
          style={{ backgroundColor: s.notePaperHex }}
          className="text-slate-900 rounded-lg px-2 py-1 text-[10px] font-medium line-clamp-2"
        >
          {recipe.servings} servings • {recipe.calories} kcal • {recipe.proteinGrams}g P
        </div>
      </div>

      {/* Bottom QR Code & Scan Caption */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="text-[9px] text-white/80 leading-tight">
          <div>47.6×47.6mm Tile</div>
          <div className="font-semibold">Scan for Recipe</div>
        </div>
        <div className="bg-white p-1 rounded-lg shadow-xs">
          <QRCodeSVG value={qrPayload} size={46} />
        </div>
      </div>
    </div>
  );
};

export const MealBoardCardDesignerModal: React.FC<{
  recipe: Recipe;
  onClose: () => void;
}> = ({ recipe, onClose }) => {
  const { state, saveRecipe, showBanner } = useFamilyOS();
  const [draftStyle, setDraftStyle] = useState<MealBoardCardStyle>(recipe.cardStyle);

  const applyPreset = (p: (typeof CARD_PRESETS)[number]) => {
    setDraftStyle((prev) => ({
      ...prev,
      preset: p.preset,
      backgroundHex: p.bg,
      bannerHex: p.banner,
      accentBadgeHex: p.accent,
      notePaperHex: p.note,
    }));
  };

  const handleSave = () => {
    saveRecipe({ ...recipe, cardStyle: draftStyle });
    showBanner(`Saved 47.6mm Meal Board style for "${recipe.title}"`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div className="w-full max-w-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="font-serif-display text-xl font-bold">
              47.6mm Meal Board Card Designer
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-surface-variant)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="flex flex-col items-center gap-3 p-4 rounded-2xl bg-[var(--bg-surface-variant)]">
            <Printable47mmMealCard
              recipe={recipe}
              styleConfig={draftStyle}
              monogram={state.appBranding.monogramInitials}
              sizePx={230}
            />
            <span className="text-[11px] text-[var(--text-secondary)]">
              Exact 47.6 × 47.6 mm square fridge magnet / pantry tile preview
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                Curated Theme Presets
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CARD_PRESETS.map((p) => (
                  <button
                    key={p.preset}
                    onClick={() => applyPreset(p)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
                      draftStyle.preset === p.preset
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-variant)]'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: p.bg }}
                      className="w-3 h-3 rounded-full"
                    />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Typography
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['CLASSIC_SERIF', 'MODERN_SANS', 'EDITORIAL_MONO'] as const).map((font) => (
                  <button
                    key={font}
                    onClick={() => setDraftStyle((s) => ({ ...s, fontStyle: font }))}
                    className={`py-1.5 rounded-xl text-xs font-semibold ${
                      draftStyle.fontStyle === font
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                        : 'bg-[var(--bg-surface-variant)]'
                    }`}
                  >
                    {font.split('_')[1]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Card Cut & Frame Border
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['DOUBLE_LINE', 'DASHED_CUT', 'MINIMAL_CLEAN', 'ROUNDED_GOLD'] as const).map(
                  (border) => (
                    <button
                      key={border}
                      onClick={() => setDraftStyle((s) => ({ ...s, borderStyle: border }))}
                      className={`py-1.5 rounded-xl text-xs font-semibold ${
                        draftStyle.borderStyle === border
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                          : 'bg-[var(--bg-surface-variant)]'
                      }`}
                    >
                      {border.replace('_', ' ')}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={handleSave}
                className="flex-1 py-2.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" /> Save Card Style
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print Tile
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
