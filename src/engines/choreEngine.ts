import type {
  ChoreActivityLog,
  ChoreRecurrence,
  ChoreReward,
  ChoreSupplyItem,
  ChoreTemplate,
  FamilyMember,
  HouseholdChore,
  MemberChoreStats,
  StockLevel,
} from '../types';
import { addDaysToIsoDate, todayIsoDate } from './unitConverter';

export const ALL_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function computeNextDueDate(
  currentIso: string,
  recurrence: ChoreRecurrence
): string {
  switch (recurrence) {
    case 'DAILY':
      return addDaysToIsoDate(currentIso, 1);
    case 'WEEKDAYS': {
      let next = addDaysToIsoDate(currentIso, 1);
      for (let i = 0; i < 4; i++) {
        const dt = new Date(`${next}T12:00:00Z`);
        const day = dt.getUTCDay();
        if (day !== 0 && day !== 6) return next;
        next = addDaysToIsoDate(next, 1);
      }
      return next;
    }
    case 'WEEKLY':
      return addDaysToIsoDate(currentIso, 7);
    case 'BIWEEKLY':
      return addDaysToIsoDate(currentIso, 14);
    case 'MONTHLY':
      return addDaysToIsoDate(currentIso, 30);
    default:
      return currentIso;
  }
}

export function isParentOrAdminRole(role: string): boolean {
  const lower = role.toLowerCase();
  return (
    lower.includes('parent') ||
    lower.includes('admin') ||
    lower.includes('creator') ||
    lower.includes('mom') ||
    lower.includes('dad')
  );
}

export function completeChoreWithRotation(
  chore: HouseholdChore,
  actorMember: FamilyMember,
  members: FamilyMember[],
  requireParentApprovalGlobal: boolean
): {
  updatedChore: HouseholdChore;
  awardedPointsNow: number;
  logEntry: ChoreActivityLog;
} {
  const now = Date.now();
  const today = todayIsoDate();
  const needsApproval =
    chore.requiresApproval ||
    (requireParentApprovalGlobal && !isParentOrAdminRole(actorMember.role));

  if (needsApproval) {
    const updatedChore: HouseholdChore = {
      ...chore,
      status: 'AWAITING_APPROVAL',
      completedAtMillis: now,
      completedByMemberId: actorMember.id,
      completedByMemberName: actorMember.name,
    };
    return {
      updatedChore,
      awardedPointsNow: 0,
      logEntry: {
        id: `log_${Math.random().toString(36).slice(2, 9)}`,
        choreId: chore.id,
        rewardId: '',
        memberId: actorMember.id,
        memberName: actorMember.name,
        entryType: 'CHORE_COMPLETED',
        title: `Submitted "${chore.title}" for parent review`,
        pointsDelta: 0,
        dateString: today,
        timestampMillis: now,
      },
    };
  }

  return finalizeChoreCompletion(chore, actorMember, members, actorMember.name);
}

export function finalizeChoreCompletion(
  chore: HouseholdChore,
  completingMember: FamilyMember,
  members: FamilyMember[],
  approvedByName?: string
): {
  updatedChore: HouseholdChore;
  awardedPointsNow: number;
  logEntry: ChoreActivityLog;
} {
  const now = Date.now();
  const today = todayIsoDate();
  const points = chore.points;

  const undoSnapshot = {
    previousDueDateString: chore.dueDateString,
    previousRotationIndex: chore.rotationIndex,
    previousAssignedMemberId: chore.assignedMemberId,
    previousAssignedMemberName: chore.assignedMemberName,
  };

  let updatedChore: HouseholdChore;
  if (chore.recurrence === 'ONCE') {
    updatedChore = {
      ...chore,
      status: 'COMPLETED',
      completedAtMillis: now,
      completedByMemberId: completingMember.id,
      completedByMemberName: completingMember.name,
      lastUndoSnapshot: undoSnapshot,
    };
  } else {
    const poolIds =
      chore.rotationMemberIds.length > 0
        ? chore.rotationMemberIds
        : members.map((m) => m.id);
    const nextIdx = poolIds.length > 0 ? (chore.rotationIndex + 1) % poolIds.length : 0;
    const nextMember =
      chore.assignmentMode === 'SMART_ROTATION' && poolIds.length > 0
        ? members.find((m) => m.id === poolIds[nextIdx])
        : undefined;

    updatedChore = {
      ...chore,
      status: 'PENDING',
      dueDateString: computeNextDueDate(chore.dueDateString || today, chore.recurrence),
      rotationIndex: nextIdx,
      assignedMemberId:
        chore.assignmentMode === 'SMART_ROTATION' && nextMember
          ? nextMember.id
          : chore.assignmentMode === 'OPEN_CLAIM'
          ? null
          : chore.assignedMemberId,
      assignedMemberName:
        chore.assignmentMode === 'SMART_ROTATION' && nextMember
          ? nextMember.name
          : chore.assignmentMode === 'OPEN_CLAIM'
          ? ''
          : chore.assignedMemberName,
      checklist: chore.checklist.map((item) => ({ ...item, isDone: false })),
      completedAtMillis: now,
      completedByMemberId: completingMember.id,
      completedByMemberName: completingMember.name,
      lastUndoSnapshot: undoSnapshot,
    };
  }

  return {
    updatedChore,
    awardedPointsNow: points,
    logEntry: {
      id: `log_${Math.random().toString(36).slice(2, 9)}`,
      choreId: chore.id,
      rewardId: '',
      memberId: completingMember.id,
      memberName: completingMember.name,
      entryType: approvedByName && approvedByName !== completingMember.name ? 'CHORE_APPROVED' : 'CHORE_COMPLETED',
      title: `Completed "${chore.title}" (+${points} pts)`,
      pointsDelta: points,
      dateString: today,
      timestampMillis: now,
      approvedByName,
    },
  };
}

export function computeMemberChoreStats(
  members: FamilyMember[],
  logs: ChoreActivityLog[]
): MemberChoreStats[] {
  const today = todayIsoDate();
  return members.map((member) => {
    const memberLogs = logs.filter((l) => l.memberId === member.id);
    const completedLogs = memberLogs.filter(
      (l) => l.entryType === 'CHORE_COMPLETED' || l.entryType === 'CHORE_APPROVED'
    );
    const uniqueDays = new Set(completedLogs.map((l) => l.dateString));
    return {
      memberId: member.id,
      memberName: member.name,
      pointsBalance: member.pointsBalance,
      completedCount: completedLogs.length,
      completedTodayCount: completedLogs.filter((l) => l.dateString === today).length,
      streakDays: Math.min(30, uniqueDays.size),
    };
  });
}

export function nextStockLevel(current: StockLevel): StockLevel {
  switch (current) {
    case 'FULL':
      return 'HALF';
    case 'HALF':
      return 'LOW';
    case 'LOW':
      return 'EMPTY';
    case 'EMPTY':
      return 'FULL';
  }
}

export const CHORE_TEMPLATES: ChoreTemplate[] = [
  {
    title: 'Clear & Wipe Kitchen Counters',
    description: 'Clear dishes, spray surface cleaner, and wipe stove & islands.',
    zone: 'KITCHEN',
    recurrence: 'DAILY',
    assignmentMode: 'SMART_ROTATION',
    points: 15,
    dueTime: '20:30',
    requiresApproval: false,
    timeBlock: 'EVENING',
    estimatedDurationMinutes: 12,
    requiredSupplyIds: ['supply_citrus_spray', 'supply_microfiber_cloths'],
    checklist: [
      { id: 'tpl_kit_1', label: 'Rinse cooking pots & stack by sink', isDone: false, isRequired: true, estimatedMinutes: 4 },
      { id: 'tpl_kit_2', label: 'Mist citrus spray on granite & wipe clean', isDone: false, isRequired: false, estimatedMinutes: 5 },
      { id: 'tpl_kit_3', label: 'Sweep floor crumbs around island', isDone: false, isRequired: false, estimatedMinutes: 3 },
    ],
  },
  {
    title: 'Fold & Put Away Laundry',
    description: 'Fold clean basket and deliver stacks to each bedroom.',
    zone: 'LAUNDRY',
    recurrence: 'WEEKLY',
    assignmentMode: 'OPEN_CLAIM',
    points: 30,
    dueTime: '16:30',
    requiresApproval: true,
    timeBlock: 'AFTERNOON',
    estimatedDurationMinutes: 25,
    requiredSupplyIds: ['supply_laundry_detergent'],
    checklist: [
      { id: 'tpl_laun_1', label: 'Clean dryer lint trap before unloading', isDone: false, isRequired: false, estimatedMinutes: 3 },
      { id: 'tpl_laun_2', label: 'Sort & fold garments by family member', isDone: false, isRequired: false, estimatedMinutes: 14 },
      { id: 'tpl_laun_3', label: 'Deliver folded stacks to bedroom closets', isDone: false, isRequired: true, estimatedMinutes: 8 },
    ],
    scheduledDaysOfWeek: ['Wed', 'Sat'],
  },
  {
    title: 'Wipe Bathroom Sink & Mirror',
    description: 'Quick wipe of faucet, counter, and fresh hand towel.',
    zone: 'BATHROOM',
    recurrence: 'WEEKLY',
    assignmentMode: 'SMART_ROTATION',
    points: 20,
    dueTime: '10:30',
    requiresApproval: true,
    timeBlock: 'MORNING',
    estimatedDurationMinutes: 15,
    requiredSupplyIds: ['supply_glass_cleaner', 'supply_microfiber_cloths'],
    requirePhotoProof: true,
    checklist: [
      { id: 'tpl_bath_1', label: 'Spray & polish mirror streak-free', isDone: false, isRequired: false, estimatedMinutes: 5 },
      { id: 'tpl_bath_2', label: 'Scrub sink bowl, faucet, and vanity counter', isDone: false, isRequired: true, estimatedMinutes: 6 },
      { id: 'tpl_bath_3', label: 'Hang fresh hand towel & empty bin', isDone: false, isRequired: false, estimatedMinutes: 4 },
    ],
    scheduledDaysOfWeek: ['Sat'],
  },
  {
    title: 'Feed Pets & Fresh Water',
    description: 'Evening kibble scoop and refill fresh water bowl.',
    zone: 'PETS',
    recurrence: 'DAILY',
    assignmentMode: 'SMART_ROTATION',
    points: 10,
    dueTime: '17:30',
    requiresApproval: false,
    timeBlock: 'EVENING',
    estimatedDurationMinutes: 10,
    requiredSupplyIds: [],
    checklist: [
      { id: 'tpl_pet_1', label: 'Rinse water bowl & refill with filtered water', isDone: false, isRequired: false, estimatedMinutes: 4 },
      { id: 'tpl_pet_2', label: 'Measure level scoop of kibble', isDone: false, isRequired: false, estimatedMinutes: 3 },
      { id: 'tpl_pet_3', label: 'Wipe feeding mat clean', isDone: false, isRequired: false, estimatedMinutes: 3 },
    ],
  },
];

export function starterSupplies(): ChoreSupplyItem[] {
  return [
    {
      id: 'supply_dishwasher_pods',
      name: 'Enzyme Dishwasher Pods',
      category: 'DISH_KITCHEN',
      storageLocation: 'Under Kitchen Sink',
      stockLevel: 'LOW',
      quantity: 6,
      unit: 'pods',
      minQuantity: 10,
      estimatedCostCents: 1199,
      notes: '1 pod per evening cycle; restock tub when under 10 pods.',
      updatedByMemberName: 'Household Member',
    },
    {
      id: 'supply_citrus_spray',
      name: 'Botanical Citrus Multi-Surface Spray',
      category: 'SURFACE_CLEANERS',
      storageLocation: 'Under Kitchen Sink',
      stockLevel: 'FULL',
      quantity: 2,
      unit: 'bottles',
      minQuantity: 1,
      estimatedCostCents: 549,
      notes: 'Safe for granite, quartz, and sealed wood dining tables.',
      updatedByMemberName: 'Household Member',
    },
    {
      id: 'supply_microfiber_cloths',
      name: 'Color-Coded Microfiber Cloths',
      category: 'FLOOR_TOOLS',
      storageLocation: 'Utility Pantry Shelf 2',
      stockLevel: 'FULL',
      quantity: 12,
      unit: 'cloths',
      minQuantity: 4,
      estimatedCostCents: 899,
      notes: 'Green = Kitchen, Blue = Glass & Mirrors, Yellow = Bath.',
      updatedByMemberName: 'Household Member',
    },
    {
      id: 'supply_glass_cleaner',
      name: 'Ammonia-Free Glass & Mirror Mist',
      category: 'BATH_SANITIZING',
      storageLocation: 'Hallway Linen Closet',
      stockLevel: 'LOW',
      quantity: 0.5,
      unit: 'bottles',
      minQuantity: 1,
      estimatedCostCents: 479,
      notes: 'Running low in upstairs bathroom caddy.',
      updatedByMemberName: 'Household Member',
    },
    {
      id: 'supply_laundry_detergent',
      name: 'Free & Clear HE Laundry Detergent',
      category: 'LAUNDRY_CARE',
      storageLocation: 'Laundry Cabinet',
      stockLevel: 'HALF',
      quantity: 1,
      unit: 'jug',
      minQuantity: 1,
      estimatedCostCents: 1499,
      notes: 'Use line 2 for normal loads; cold wash gentle cycle.',
      updatedByMemberName: 'Household Member',
    },
    {
      id: 'supply_trash_bags',
      name: '13-Gallon Drawstring Kitchen Liners',
      category: 'TRASH_BAGS_PAPER',
      storageLocation: 'Under Kitchen Sink',
      stockLevel: 'FULL',
      quantity: 35,
      unit: 'bags',
      minQuantity: 10,
      estimatedCostCents: 1049,
      notes: 'Tear-resistant tall kitchen bags.',
      updatedByMemberName: 'Household Member',
    },
  ];
}

export function starterChores(members: FamilyMember[], today = todayIsoDate()): HouseholdChore[] {
  const poolIds = members.map((m) => m.id);
  const memberAt = (i: number) => (members.length > 0 ? members[i % members.length] : undefined);
  const m0 = memberAt(0);
  const m1 = memberAt(1);
  const m2 = memberAt(2);
  const m3 = memberAt(3);

  return [
    {
      id: 'chore_starter_dishes',
      title: 'Load Dishwasher & Wipe Sink',
      description: 'Clear kitchen sink, load racks neatly, and run the evening dishwasher cycle.',
      zone: 'KITCHEN',
      recurrence: 'DAILY',
      assignmentMode: 'SMART_ROTATION',
      assignedMemberId: m0?.id || null,
      assignedMemberName: m0?.name || 'Household',
      assignedMemberIds: m0 ? [m0.id] : [],
      assignedMemberNames: m0 ? [m0.name] : [],
      rotationMemberIds: poolIds,
      rotationIndex: 0,
      points: 20,
      dueDateString: today,
      dueTime: '20:00',
      reminderEnabled: true,
      status: 'PENDING',
      requiresApproval: false,
      timeBlock: 'EVENING',
      estimatedDurationMinutes: 15,
      requiredSupplyIds: ['supply_dishwasher_pods'],
      scheduledDaysOfWeek: ALL_WEEKDAYS,
      checklist: [
        { id: 'chk_dishes_1', label: 'Scrape food scraps & load bottom plate rack', isDone: true, isRequired: false, estimatedMinutes: 5 },
        { id: 'chk_dishes_2', label: 'Load glasses & bowls on top rack', isDone: false, isRequired: false, estimatedMinutes: 4 },
        { id: 'chk_dishes_3', label: 'Insert 1 enzyme pod & start Eco cycle', isDone: false, isRequired: true, estimatedMinutes: 3 },
        { id: 'chk_dishes_4', label: 'Wipe stainless sink basin & faucet dry', isDone: false, isRequired: false, estimatedMinutes: 3 },
      ],
      attachments: [
        {
          id: 'doc_bosch_dishwasher_manual',
          title: 'Bosch 800 Dishwasher Loading & Filter Manual',
          category: 'INSTRUCTION_MANUAL',
          applianceModel: 'Bosch 800 Series SHP78CM5N',
          warrantyExpiryDate: '2028-05-15',
          sopNotes: '1. Never block upper spray arm.\n2. Rinse coarse mesh filter every Sunday.\n3. Use Rinse Aid setting 3.',
        },
      ],
    },
    {
      id: 'chore_starter_table',
      title: 'Set Dinner Table & Water Pitcher',
      description: 'Set places for everyone 15 minutes before dinner.',
      zone: 'DINING',
      recurrence: 'DAILY',
      assignmentMode: 'SMART_ROTATION',
      assignedMemberId: m1?.id || null,
      assignedMemberName: m1?.name || 'Household',
      assignedMemberIds: m1 ? [m1.id] : [],
      assignedMemberNames: m1 ? [m1.name] : [],
      rotationMemberIds: poolIds,
      rotationIndex: members.length > 1 ? 1 : 0,
      points: 10,
      dueDateString: today,
      dueTime: '18:15',
      reminderEnabled: true,
      status: 'PENDING',
      requiresApproval: Boolean(m1 && !isParentOrAdminRole(m1.role)),
      timeBlock: 'EVENING',
      estimatedDurationMinutes: 10,
      requiredSupplyIds: ['supply_citrus_spray', 'supply_microfiber_cloths'],
      scheduledDaysOfWeek: ALL_WEEKDAYS,
      checklist: [
        { id: 'chk_table_1', label: 'Mist dining table with citrus spray & wipe dry', isDone: true, isRequired: false, estimatedMinutes: 3 },
        { id: 'chk_table_2', label: 'Set placemats, forks, knives, and napkins', isDone: false, isRequired: false, estimatedMinutes: 4 },
        { id: 'chk_table_3', label: 'Bring chilled water pitcher to center', isDone: false, isRequired: false, estimatedMinutes: 3 },
      ],
      attachments: [],
    },
    {
      id: 'chore_starter_living',
      title: '10-Minute Living Room Reset',
      description: 'Fold throw blankets, clear cups, and tidy cushions.',
      zone: 'LIVING_ROOM',
      recurrence: 'DAILY',
      assignmentMode: 'SMART_ROTATION',
      assignedMemberId: m2?.id || null,
      assignedMemberName: m2?.name || 'Household',
      assignedMemberIds: m2 ? [m2.id] : [],
      assignedMemberNames: m2 ? [m2.name] : [],
      rotationMemberIds: poolIds,
      rotationIndex: members.length > 2 ? 2 : 0,
      points: 15,
      dueDateString: today,
      dueTime: '20:30',
      reminderEnabled: true,
      status: 'PENDING',
      requiresApproval: Boolean(m2 && !isParentOrAdminRole(m2.role)),
      requirePhotoProof: true,
      timeBlock: 'EVENING',
      estimatedDurationMinutes: 10,
      requiredSupplyIds: ['supply_microfiber_cloths'],
      scheduledDaysOfWeek: ALL_WEEKDAYS,
      checklist: [
        { id: 'chk_liv_1', label: 'Return mugs & snack bowls to kitchen sink', isDone: false, isRequired: false, estimatedMinutes: 3 },
        { id: 'chk_liv_2', label: 'Fold knit blankets into woven basket', isDone: false, isRequired: false, estimatedMinutes: 4 },
        { id: 'chk_liv_3', label: 'Align sofa pillows & clear coffee table', isDone: false, isRequired: true, estimatedMinutes: 3 },
      ],
      attachments: [],
    },
    {
      id: 'chore_starter_trash',
      title: 'Take Out Trash & Recycling',
      description: 'Empty kitchen bin and bring recycling outside.',
      zone: 'OUTDOOR',
      recurrence: 'WEEKLY',
      assignmentMode: 'OPEN_CLAIM',
      assignedMemberId: null,
      assignedMemberName: '',
      assignedMemberIds: [],
      assignedMemberNames: [],
      rotationMemberIds: poolIds,
      rotationIndex: 0,
      points: 25,
      dueDateString: addDaysToIsoDate(today, 1),
      dueTime: '19:00',
      reminderEnabled: true,
      status: 'PENDING',
      requiresApproval: false,
      timeBlock: 'EVENING',
      estimatedDurationMinutes: 15,
      requiredSupplyIds: ['supply_trash_bags', 'supply_citrus_spray'],
      scheduledDaysOfWeek: ['Tue', 'Fri'],
      checklist: [
        { id: 'chk_trash_1', label: 'Tie up 13-gal kitchen bag & carry to outdoor bin', isDone: false, isRequired: false, estimatedMinutes: 5 },
        { id: 'chk_trash_2', label: 'Empty recycling into blue cart', isDone: false, isRequired: false, estimatedMinutes: 5 },
        { id: 'chk_trash_3', label: 'Sanitize bin rim & fit fresh bag', isDone: false, isRequired: false, estimatedMinutes: 5 },
      ],
      attachments: [],
    },
    {
      id: 'chore_starter_laundry',
      title: 'Sort & Fold Family Laundry',
      description: 'Fold clean towels and clothes and drop off by bedrooms.',
      zone: 'LAUNDRY',
      recurrence: 'WEEKLY',
      assignmentMode: 'SMART_ROTATION',
      assignedMemberId: m3?.id || null,
      assignedMemberName: m3?.name || 'Household',
      assignedMemberIds: m3 ? [m3.id] : [],
      assignedMemberNames: m3 ? [m3.name] : [],
      rotationMemberIds: poolIds,
      rotationIndex: members.length > 3 ? 3 : 0,
      points: 30,
      dueDateString: addDaysToIsoDate(today, 2),
      dueTime: '16:00',
      reminderEnabled: true,
      status: 'PENDING',
      requiresApproval: false,
      timeBlock: 'AFTERNOON',
      estimatedDurationMinutes: 25,
      requiredSupplyIds: ['supply_laundry_detergent'],
      scheduledDaysOfWeek: ['Wed', 'Sat'],
      checklist: [
        { id: 'chk_laun_1', label: 'Clear dryer lint screen', isDone: false, isRequired: false, estimatedMinutes: 4 },
        { id: 'chk_laun_2', label: 'Fold bath towels into thirds', isDone: false, isRequired: false, estimatedMinutes: 10 },
        { id: 'chk_laun_3', label: 'Sort family garments into bedroom baskets', isDone: false, isRequired: true, estimatedMinutes: 11 },
      ],
      attachments: [],
    },
  ];
}

export function starterRewards(creatorName = 'Family'): ChoreReward[] {
  return [
    {
      id: 'reward_movie_pick',
      title: 'Pick Friday Family Movie',
      description: 'Choose the movie and snack flavor for family movie night.',
      pointCost: 60,
      iconKey: 'movie',
      isAvailable: true,
      createdByName: creatorName,
    },
    {
      id: 'reward_dinner_pick',
      title: 'Choose Sunday Dinner Menu',
      description: 'Pick any favorite meal from the Cookbook or takeout night.',
      pointCost: 100,
      iconKey: 'dinner',
      isAvailable: true,
      createdByName: creatorName,
    },
    {
      id: 'reward_chore_pass',
      title: '1-Day Kitchen Duty Pass',
      description: 'Swap or skip one evening cleanup chore of your choice.',
      pointCost: 80,
      iconKey: 'pass',
      isAvailable: true,
      createdByName: creatorName,
    },
    {
      id: 'reward_treat_run',
      title: 'Ice Cream or Bakery Treat',
      description: 'Redeem for a weekend ice cream or bakery stop.',
      pointCost: 120,
      iconKey: 'treat',
      isAvailable: true,
      createdByName: creatorName,
    },
  ];
}
