import type {
  BodyCareProduct,
  BodyCareRoutine,
  FamilyMember,
  GarmentStatus,
  OutfitCanvasMode,
  OutfitCanvasPlacement,
  OutfitPlan,
  OutfitSlotRole,
  ProductExpiryState,
  WardrobeCapsule,
  WardrobeCategory,
  WardrobeItem,
  WardrobeSeason,
} from '../types';
import { addDaysToIsoDate, daysBetweenDates, todayIsoDate } from './unitConverter';

export function defaultSlotRoleForCategory(category: WardrobeCategory): OutfitSlotRole {
  switch (category) {
    case 'CAPS':
      return 'HEAD_CAP';
    case 'SCARFS':
      return 'NECK_SCARF';
    case 'OUTERWEAR':
      return 'OUTER_LAYER';
    case 'DRESSES_SUITS':
      return 'FULL_DRESS';
    case 'BOTTOMS':
      return 'LOWER_PANTS';
    case 'SHOES':
      return 'FEET_SHOES';
    case 'ACCESSORIES':
      return 'ACCENT_ACCESSORY';
    default:
      return 'UPPER_TOP';
  }
}

export function isItemWearableNow(status: GarmentStatus): boolean {
  return status === 'CLEAN' || status === 'WORN_READY';
}

export function recordGarmentWear(item: WardrobeItem): {
  updatedItem: WardrobeItem;
  movedToWash: boolean;
} {
  const nextSinceWash = item.wearsSinceWash + 1;
  const movedToWash = nextSinceWash >= Math.max(item.maxWearsBeforeWash, 1);
  return {
    movedToWash,
    updatedItem: {
      ...item,
      wearsSinceWash: nextSinceWash,
      totalWearsCount: item.totalWearsCount + 1,
      status: movedToWash ? 'IN_WASH' : 'WORN_READY',
    },
  };
}

export function markGarmentClean(item: WardrobeItem): WardrobeItem {
  return {
    ...item,
    wearsSinceWash: 0,
    status: 'CLEAN',
  };
}

export function assessProductExpiry(
  product: BodyCareProduct,
  today = todayIsoDate(),
  warningDays = 30
): { state: ProductExpiryState; label: string; daysRemaining: number | null } {
  let effectiveExpiry = product.expiryDateString;
  if (!effectiveExpiry && product.openedDateString && product.paoMonths > 0) {
    effectiveExpiry = addDaysToIsoDate(product.openedDateString, product.paoMonths * 30);
  }
  if (!effectiveExpiry) {
    return { state: 'FRESH', label: 'Fresh', daysRemaining: null };
  }
  const diff = daysBetweenDates(today, effectiveExpiry);
  if (diff === null) {
    return { state: 'FRESH', label: effectiveExpiry, daysRemaining: null };
  }
  if (diff < 0) {
    return { state: 'EXPIRED', label: `Expired ${Math.abs(diff)}d ago`, daysRemaining: diff };
  }
  if (diff <= warningDays) {
    return { state: 'EXPIRING_SOON', label: `Expires in ${diff}d`, daysRemaining: diff };
  }
  return { state: 'FRESH', label: `Fresh (${effectiveExpiry})`, daysRemaining: diff };
}

export function completeBodyCareRoutine(
  routine: BodyCareRoutine,
  today = todayIsoDate()
): BodyCareRoutine {
  const alreadyDoneToday = routine.lastCompletedDateString === today;
  const nextStreak = alreadyDoneToday ? Math.max(routine.streakDays, 1) : routine.streakDays + 1;
  return {
    ...routine,
    streakDays: nextStreak,
    lastCompletedDateString: today,
  };
}

export const ANATOMICAL_SLOT_SPECS: Record<
  OutfitSlotRole,
  { normalizedX: number; normalizedY: number; zIndex: number; label: string }
> = {
  HEAD_CAP: { normalizedX: 0.5, normalizedY: 0.11, zIndex: 50, label: 'Headwear / Cap' },
  NECK_SCARF: { normalizedX: 0.5, normalizedY: 0.23, zIndex: 40, label: 'Neck / Scarf' },
  UPPER_TOP: { normalizedX: 0.5, normalizedY: 0.38, zIndex: 20, label: 'Top / Shirt' },
  OUTER_LAYER: { normalizedX: 0.5, normalizedY: 0.41, zIndex: 30, label: 'Outerwear' },
  FULL_DRESS: { normalizedX: 0.5, normalizedY: 0.51, zIndex: 25, label: 'Dress / Suit' },
  LOWER_PANTS: { normalizedX: 0.5, normalizedY: 0.65, zIndex: 10, label: 'Bottoms' },
  FEET_SHOES: { normalizedX: 0.5, normalizedY: 0.88, zIndex: 15, label: 'Footwear' },
  ACCENT_ACCESSORY: { normalizedX: 0.8, normalizedY: 0.54, zIndex: 55, label: 'Accessory' },
};

export function buildPlacementsForItems(
  items: WardrobeItem[],
  mode: OutfitCanvasMode = 'HEAD_TO_TOE_SLOTS'
): OutfitCanvasPlacement[] {
  return items.map((item, idx) => {
    const role = defaultSlotRoleForCategory(item.category);
    const spec = ANATOMICAL_SLOT_SPECS[role];
    return {
      itemId: item.id,
      slotRole: role,
      normalizedX: mode === 'HEAD_TO_TOE_SLOTS' ? spec.normalizedX : 0.28 + ((idx % 3) * 0.22),
      normalizedY: spec.normalizedY,
      scale: 1,
      rotationDegrees: 0,
      zIndex: spec.zIndex,
    };
  });
}

export function scoreOutfitColorHarmony(items: WardrobeItem[]): { score: number; badge: string } {
  if (items.length === 0) return { score: 88, badge: 'Balanced Palette' };
  const neutrals = items.filter((i) =>
    /white|ivory|cream|black|grey|gray|sand|oat|beige|charcoal/i.test(i.color)
  );
  if (neutrals.length === items.length) {
    return { score: 95, badge: 'Monochrome Minimalist Neutrals' };
  }
  if (neutrals.length >= 1) {
    return { score: 96, badge: 'Anchored Neutral & Signature Accent' };
  }
  return { score: 90, badge: 'Curated Seasonal Harmony' };
}

export function generateDeterministicOutfits(
  items: WardrobeItem[],
  season: WardrobeSeason,
  weatherTag: string,
  occasion: string,
  memberId = '',
  memberName = 'Household'
): Array<{
  id: string;
  title: string;
  season: WardrobeSeason;
  weatherTag: string;
  occasion: string;
  memberId: string;
  memberName: string;
  itemIds: string[];
  placements: OutfitCanvasPlacement[];
  colorHarmonyScore: number;
  colorHarmonyBadge: string;
  rationale: string;
  allItemsClean: boolean;
}> {
  if (items.length === 0) return [];
  const pool = items.filter((i) => !memberId || !i.ownerMemberId || i.ownerMemberId === memberId);
  const clean = pool.filter((i) => isItemWearableNow(i.status));
  const active = clean.length > 0 ? clean : pool;

  const byCat = (cat: WardrobeCategory) => active.filter((i) => i.category === cat);
  const tops = [...byCat('TOPS'), ...byCat('ACTIVEWEAR')];
  const bottoms = byCat('BOTTOMS');
  const dresses = byCat('DRESSES_SUITS');
  const outerwear = byCat('OUTERWEAR');
  const shoes = byCat('SHOES');
  const caps = byCat('CAPS');
  const scarfs = byCat('SCARFS');

  const isCool = /cool|cold|rain/i.test(weatherTag) || season === 'AUTUMN' || season === 'WINTER';
  const suggestions = [];

  const setup1 = [
    ...(isCool && scarfs[0] ? [scarfs[0]] : []),
    ...tops.slice(0, 1),
    ...(isCool && outerwear[0] ? [outerwear[0]] : []),
    ...bottoms.slice(0, 1),
    ...shoes.slice(0, 1),
  ];
  if (setup1.length > 0) {
    const harmony = scoreOutfitColorHarmony(setup1);
    suggestions.push({
      id: `ai_outfit_1_${Date.now()}`,
      title: `${season} ${occasion} Essential`,
      season,
      weatherTag,
      occasion,
      memberId,
      memberName,
      itemIds: setup1.map((i) => i.id),
      placements: buildPlacementsForItems(setup1),
      colorHarmonyScore: harmony.score,
      colorHarmonyBadge: harmony.badge,
      rationale: `Tailored for ${weatherTag} (${occasion}): pairs ${setup1.map((i) => `${i.color} ${i.name}`).join(', ')}.`,
      allItemsClean: setup1.every((i) => isItemWearableNow(i.status)),
    });
  }

  const setup2 = dresses[0]
    ? [dresses[0], ...(isCool && outerwear[0] ? [outerwear[0]] : []), ...shoes.slice(0, 1)]
    : [
        ...(caps[0] ? [caps[0]] : []),
        ...(outerwear[0] ? [outerwear[0]] : []),
        ...(tops[1] || tops[0] ? [tops[1] || tops[0]] : []),
        ...(bottoms[1] || bottoms[0] ? [bottoms[1] || bottoms[0]] : []),
        ...(shoes[1] || shoes[0] ? [shoes[1] || shoes[0]] : []),
      ];

  if (setup2.length > 0) {
    const distinct2 = Array.from(new Map(setup2.map((i) => [i.id, i])).values());
    const harmony = scoreOutfitColorHarmony(distinct2);
    suggestions.push({
      id: `ai_outfit_2_${Date.now()}`,
      title: dresses[0] ? `Elevated ${season} Silhouette` : `Layered ${season} Look`,
      season,
      weatherTag,
      occasion,
      memberId,
      memberName,
      itemIds: distinct2.map((i) => i.id),
      placements: buildPlacementsForItems(distinct2),
      colorHarmonyScore: harmony.score,
      colorHarmonyBadge: harmony.badge,
      rationale: `Coordinates ${distinct2.map((i) => i.name).join(' + ')} for effortless ${occasion.toLowerCase()} wear.`,
      allItemsClean: distinct2.every((i) => isItemWearableNow(i.status)),
    });
  }

  return suggestions;
}

export function starterWardrobeItems(members: FamilyMember[]): WardrobeItem[] {
  const m0 = members[0];
  const m1 = members[1] || m0;
  return [
    {
      id: 'w_item_linen_shirt',
      name: 'Sage Organic Linen Shirt',
      category: 'TOPS',
      season: 'SPRING',
      color: 'Sage Green',
      colorHex: '#6F8F7B',
      sizeLabel: 'M',
      brand: 'Everlane',
      storageLocation: 'Master Closet — Left Hanging',
      ownerMemberId: m0?.id || 'mem_1',
      ownerMemberName: m0?.name || 'Maya',
      status: 'CLEAN',
      wearsSinceWash: 0,
      maxWearsBeforeWash: 2,
      totalWearsCount: 8,
      fabricCareNotes: 'Cold gentle wash, hang dry to preserve linen drape.',
      isFavorite: true,
      isPrivate: false,
    },
    {
      id: 'w_item_chino_pants',
      name: 'Warm Sand Pleated Chinos',
      category: 'BOTTOMS',
      season: 'ALL_SEASON',
      color: 'Sand Beige',
      colorHex: '#CBB89D',
      sizeLabel: '30',
      brand: 'Cos',
      storageLocation: 'Master Closet — Folded Shelf 2',
      ownerMemberId: m0?.id || 'mem_1',
      ownerMemberName: m0?.name || 'Maya',
      status: 'WORN_READY',
      wearsSinceWash: 1,
      maxWearsBeforeWash: 3,
      totalWearsCount: 14,
      fabricCareNotes: 'Machine wash warm, steam out creases.',
      isFavorite: true,
      isPrivate: false,
    },
    {
      id: 'w_item_trench',
      name: 'Classic Honey Gabardine Trench',
      category: 'OUTERWEAR',
      season: 'AUTUMN',
      color: 'Camel Tan',
      colorHex: '#B68A56',
      sizeLabel: 'M',
      brand: 'J.Crew',
      storageLocation: 'Entryway Coat Rack',
      ownerMemberId: m0?.id || 'mem_1',
      ownerMemberName: m0?.name || 'Maya',
      status: 'CLEAN',
      wearsSinceWash: 0,
      maxWearsBeforeWash: 8,
      totalWearsCount: 11,
      fabricCareNotes: 'Spot clean collar; seasonal dry clean.',
      isFavorite: true,
      isPrivate: false,
    },
    {
      id: 'w_item_sneakers',
      name: 'Crisp Ivory Leather Court Sneakers',
      category: 'SHOES',
      season: 'ALL_SEASON',
      color: 'Ivory White',
      colorHex: '#F3EFE6',
      sizeLabel: '9',
      brand: 'Veja',
      storageLocation: 'Mudroom Shoe Cubby',
      ownerMemberId: m0?.id || 'mem_1',
      ownerMemberName: m0?.name || 'Maya',
      status: 'CLEAN',
      wearsSinceWash: 1,
      maxWearsBeforeWash: 12,
      totalWearsCount: 26,
      fabricCareNotes: 'Wipe leather soles with damp cloth.',
      isFavorite: true,
      isPrivate: false,
    },
    {
      id: 'w_item_indigo_knit',
      name: 'Royal Indigo Merino Crewneck',
      category: 'TOPS',
      season: 'WINTER',
      color: 'Indigo Blue',
      colorHex: '#3950C6',
      sizeLabel: 'L',
      brand: 'Uniqlo',
      storageLocation: 'Drawer 2 — Sweaters',
      ownerMemberId: m1?.id || 'mem_2',
      ownerMemberName: m1?.name || 'Liam',
      status: 'IN_WASH',
      wearsSinceWash: 3,
      maxWearsBeforeWash: 3,
      totalWearsCount: 18,
      fabricCareNotes: 'Wool wash cold flat dry.',
      isFavorite: false,
      isPrivate: false,
    },
    {
      id: 'w_item_midi_dress',
      name: 'Terracotta Poplin Midi Dress',
      category: 'DRESSES_SUITS',
      season: 'SUMMER',
      color: 'Terracotta',
      colorHex: '#C25943',
      sizeLabel: 'S',
      brand: 'Madewell',
      storageLocation: 'Master Closet — Dresses',
      ownerMemberId: m0?.id || 'mem_1',
      ownerMemberName: m0?.name || 'Maya',
      status: 'CLEAN',
      wearsSinceWash: 0,
      maxWearsBeforeWash: 2,
      totalWearsCount: 5,
      fabricCareNotes: 'Low iron inside out.',
      isFavorite: true,
      isPrivate: false,
    },
  ];
}

export function starterOutfitPlans(today = todayIsoDate(), members: FamilyMember[]): OutfitPlan[] {
  const m0 = members[0];
  return [
    {
      id: 'outfit_today_work',
      dateString: today,
      memberId: m0?.id || 'mem_1',
      memberName: m0?.name || 'Maya',
      title: 'Botanical Linen & Camel Trench',
      occasion: 'Smart / Work',
      weatherTag: 'Mild & Breezy',
      itemIds: ['w_item_linen_shirt', 'w_item_chino_pants', 'w_item_trench', 'w_item_sneakers'],
      notes: 'Comfortable head-to-toe capsule for school drop-off and studio work.',
      season: 'SPRING',
      canvasMode: 'HEAD_TO_TOE_SLOTS',
      canvasPlacements: [
        { itemId: 'w_item_linen_shirt', slotRole: 'UPPER_TOP', normalizedX: 0.47, normalizedY: 0.38, scale: 1, rotationDegrees: 0, zIndex: 20 },
        { itemId: 'w_item_trench', slotRole: 'OUTER_LAYER', normalizedX: 0.53, normalizedY: 0.41, scale: 1, rotationDegrees: 0, zIndex: 30 },
        { itemId: 'w_item_chino_pants', slotRole: 'LOWER_PANTS', normalizedX: 0.5, normalizedY: 0.65, scale: 1, rotationDegrees: 0, zIndex: 10 },
        { itemId: 'w_item_sneakers', slotRole: 'FEET_SHOES', normalizedX: 0.5, normalizedY: 0.88, scale: 1, rotationDegrees: 0, zIndex: 15 },
      ],
      colorHarmonyNote: 'Botanical Sage & Warm Neutral (97% Harmony)',
      aiStylistRationale: 'Clean linen base anchored by sand chinos and crisp ivory footwear.',
      isPrivate: false,
    },
  ];
}

export function starterWardrobeCapsules(): WardrobeCapsule[] {
  return [
    {
      id: 'cap_weekend_coast',
      title: 'Weekend Coastal Getaway',
      season: 'SPRING',
      destination: 'Half Moon Bay',
      itemIds: ['w_item_linen_shirt', 'w_item_chino_pants', 'w_item_trench', 'w_item_sneakers'],
      checklist: [
        { id: 'pack_1', label: 'Pack Sage Organic Linen Shirt', category: 'Tops', isPacked: true, wardrobeItemId: 'w_item_linen_shirt' },
        { id: 'pack_2', label: 'Pack Sand Chinos & Belt', category: 'Bottoms', isPacked: false, wardrobeItemId: 'w_item_chino_pants' },
        { id: 'pack_3', label: 'Bring Trench Coat for evening breeze', category: 'Outerwear', isPacked: false, wardrobeItemId: 'w_item_trench' },
      ],
    },
  ];
}

export function starterBodyCareRoutines(members: FamilyMember[], today = todayIsoDate()): BodyCareRoutine[] {
  const m0 = members[0];
  return [
    {
      id: 'bc_routine_am',
      title: 'Morning Barrier & SPF Glow',
      period: 'MORNING',
      category: 'FACE',
      ownerMemberId: m0?.id || 'mem_1',
      ownerMemberName: m0?.name || 'Maya',
      steps: [
        'Gentle amino acid gel cleanse (30s)',
        'Vitamin C + Ferulic antioxidant serum',
        'Ceramide barrier moisturizer',
        'Broad-spectrum SPF 50 mineral sunscreen',
      ],
      scheduledDaysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      reminderTime: '07:30',
      estimatedMinutes: 6,
      streakDays: 9,
      lastCompletedDateString: today,
      notes: 'Wait 45 seconds between Vitamin C serum and moisturizer.',
      isPrivate: false,
    },
    {
      id: 'bc_routine_pm',
      title: 'Evening Recovery & Hydration',
      period: 'EVENING',
      category: 'FACE',
      ownerMemberId: m0?.id || 'mem_1',
      ownerMemberName: m0?.name || 'Maya',
      steps: [
        'Oil cleanse to dissolve SPF',
        'Hydrating milky cleanser',
        'Peptide & niacinamide night cream',
        'Botanical lip & cuticle balm',
      ],
      scheduledDaysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      reminderTime: '21:15',
      estimatedMinutes: 8,
      streakDays: 6,
      lastCompletedDateString: addDaysToIsoDate(today, -1),
      notes: 'Skip exfoliating acids on evenings when skin feels wind-chapped.',
      isPrivate: false,
    },
  ];
}

export function starterBodyCareProducts(members: FamilyMember[], today = todayIsoDate()): BodyCareProduct[] {
  const m0 = members[0];
  return [
    {
      id: 'bc_prod_spf',
      name: 'Mineral Dew SPF 50 Fluid',
      brand: 'EltaMD',
      category: 'FACE',
      ownerMemberId: m0?.id || 'mem_1',
      ownerMemberName: m0?.name || 'Maya',
      storageLocation: 'Primary Vanity Top',
      stockLevel: 'LOW',
      openedDateString: addDaysToIsoDate(today, -140),
      paoMonths: 12,
      expiryDateString: addDaysToIsoDate(today, 22),
      activeIngredients: 'Zinc Oxide 12%, Niacinamide',
      estimatedCostCents: 3800,
      notes: 'Daily staple — running low in pump bottle.',
      isPrivate: false,
    },
    {
      id: 'bc_prod_ceramide',
      name: 'Triple Lipid Barrier Cream',
      brand: 'CeraVe',
      category: 'FACE',
      ownerMemberId: m0?.id || 'mem_1',
      ownerMemberName: m0?.name || 'Maya',
      storageLocation: 'Mirror Cabinet Shelf 1',
      stockLevel: 'FULL',
      openedDateString: addDaysToIsoDate(today, -20),
      paoMonths: 12,
      expiryDateString: addDaysToIsoDate(today, 320),
      activeIngredients: 'Ceramides NP/AP/EOP, Hyaluronic Acid',
      estimatedCostCents: 1999,
      notes: 'Shared evening recovery moisturizer.',
      isPrivate: false,
    },
    {
      id: 'bc_prod_shampoo',
      name: 'Rosemary Mint Strengthening Shampoo',
      brand: 'Aveda',
      category: 'HAIR',
      ownerMemberId: 'all',
      ownerMemberName: 'Whole Family',
      storageLocation: 'Main Shower Caddy',
      stockLevel: 'HALF',
      openedDateString: addDaysToIsoDate(today, -45),
      paoMonths: 18,
      expiryDateString: addDaysToIsoDate(today, 400),
      activeIngredients: 'Rosemary Leaf Extract, Panthenol',
      estimatedCostCents: 2600,
      notes: 'Sulfate-free family bottle.',
      isPrivate: false,
    },
  ];
}
