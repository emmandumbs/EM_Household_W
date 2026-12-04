import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  ActorGovernanceContext,
  AdminAuditEntry,
  AppBrandingConfig,
  AppNotificationItem,
  AppSettings,
  BodyCareLog,
  BodyCareProduct,
  BodyCareRoutine,
  CalendarSyncModulePreferences,
  ChoreActivityLog,
  ChoreReward,
  ChoreSupplyItem,
  ExternalContact,
  FamilyCalendarEvent,
  FamilyMember,
  FocusPreset,
  FoodBudget,
  FoodWasteRecord,
  GovernancePolicy,
  GovernanceSpace,
  GroceryItem,
  HouseholdChore,
  HouseholdNote,
  InventoryItem,
  InventoryMovementRecord,
  LibraryBook,
  LocalAccountRecord,
  MaintenanceServiceLog,
  MaintenanceTask,
  OutfitPlan,
  PersonalGrowthGoal,
  PlannedMeal,
  PrintRenderOptions,
  Recipe,
  RelationshipInteractionLog,
  RelationshipLink,
  RelationshipMilestone,
  RelationshipPerson,
  ReminderSettings,
  SettingsSubmenuTab,
  SpacePermission,
  SpaceWorkspace,
  StudyArea,
  StudyReflectionNote,
  StudySessionLog,
  SubScreen,
  WardrobeCapsule,
  WardrobeItem,
  WishlistItem,
} from '../types';
import {
  DEFAULT_APP_BRANDING,
  DEFAULT_APP_SETTINGS,
  DEFAULT_FOOD_BUDGET,
  DEFAULT_GOVERNANCE_POLICY,
  DEFAULT_REMINDER_SETTINGS,
  seedCalendarEvents,
  seedFamilyMembers,
  seedGroceryItems,
  seedHouseholdNotes,
  seedInventory,
  seedLibraryAndGrowth,
  seedMaintenanceTasks,
  seedMovements,
  seedPlannedMeals,
  seedRecipes,
  seedRelationships,
  seedServiceLogs,
  seedWasteRecords,
  seedWishlists,
} from '../data/initialSeedData';
import {
  completeChoreWithRotation,
  finalizeChoreCompletion,
  starterChores,
  starterRewards,
  starterSupplies,
} from '../engines/choreEngine';
import {
  completeBodyCareRoutine,
  markGarmentClean,
  recordGarmentWear,
  starterBodyCareProducts,
  starterBodyCareRoutines,
  starterOutfitPlans,
  starterWardrobeCapsules,
  starterWardrobeItems,
} from '../engines/wardrobeBodyCareEngine';
import {
  autoBalanceGiftShares,
  computeGiftBudgetPlan,
  computeOverdueCheckIns,
  computeUpcomingRelationshipDates,
  splitGiftSharesEqually,
} from '../engines/relationshipEngine';
import { completeFocusSession } from '../engines/libraryGrowthEngine';
import { generateAutoGroceryList, inferGroceryCategory } from '../engines/groceryCalculator';
import { resolveActorGovernance } from '../engines/governanceEngine';
import { todayIsoDate } from '../engines/unitConverter';

export type LaunchStage = 'COVER' | 'AUTH_GATE' | 'WORKSPACE';

const STORAGE_KEY = 'familyos_web_state_v1';

interface PersistedFamilyOSState {
  householdName: string;
  householdInviteCode: string;
  signedInAccount: LocalAccountRecord | null;
  localAccounts: LocalAccountRecord[];
  members: FamilyMember[];
  activeMemberId: string;
  recipes: Recipe[];
  inventory: InventoryItem[];
  plannedMeals: PlannedMeal[];
  groceryItems: GroceryItem[];
  movements: InventoryMovementRecord[];
  wasteRecords: FoodWasteRecord[];
  chores: HouseholdChore[];
  choreSupplies: ChoreSupplyItem[];
  choreRewards: ChoreReward[];
  choreLogs: ChoreActivityLog[];
  wardrobeItems: WardrobeItem[];
  outfitPlans: OutfitPlan[];
  wardrobeCapsules: WardrobeCapsule[];
  bodyCareRoutines: BodyCareRoutine[];
  bodyCareProducts: BodyCareProduct[];
  bodyCareLogs: BodyCareLog[];
  libraryBooks: LibraryBook[];
  studyAreas: StudyArea[];
  growthGoals: PersonalGrowthGoal[];
  studySessions: StudySessionLog[];
  studyNotes: StudyReflectionNote[];
  relationshipPeople: RelationshipPerson[];
  relationshipLinks: RelationshipLink[];
  relationshipInteractions: RelationshipInteractionLog[];
  relationshipMilestones: RelationshipMilestone[];
  externalContacts: ExternalContact[];
  maintenanceTasks: MaintenanceTask[];
  serviceLogs: MaintenanceServiceLog[];
  householdNotes: HouseholdNote[];
  calendarEvents: FamilyCalendarEvent[];
  wishlistItems: WishlistItem[];
  appSettings: AppSettings;
  foodBudget: FoodBudget;
  reminderSettings: ReminderSettings;
  governancePolicy: GovernancePolicy;
  permissionOverrides: Record<string, Partial<Record<GovernanceSpace, SpacePermission>>>;
  appBranding: AppBrandingConfig;
  auditLogs: AdminAuditEntry[];
  calendarSyncPrefs: CalendarSyncModulePreferences;
  printOptions: PrintRenderOptions;
}

function buildInitialPersistedState(): PersistedFamilyOSState {
  const members = seedFamilyMembers();
  const rel = seedRelationships();
  const lib = seedLibraryAndGrowth();
  return {
    householdName: 'Chen Family Sanctuary',
    householdInviteCode: 'CHEN-8429',
    signedInAccount: {
      id: 'acc_guest_default',
      username: 'maya_admin',
      displayName: 'Maya Chen',
      email: 'maya@familyos.local',
      role: 'ADMIN',
      pinHash: '',
      createdAtMillis: Date.now(),
    },
    localAccounts: [],
    members,
    activeMemberId: members[0].id,
    recipes: seedRecipes(),
    inventory: seedInventory(),
    plannedMeals: seedPlannedMeals(),
    groceryItems: seedGroceryItems(),
    movements: seedMovements(),
    wasteRecords: seedWasteRecords(),
    chores: starterChores(members),
    choreSupplies: starterSupplies(),
    choreRewards: starterRewards('Maya Chen'),
    choreLogs: [],
    wardrobeItems: starterWardrobeItems(members),
    outfitPlans: starterOutfitPlans(todayIsoDate(), members),
    wardrobeCapsules: starterWardrobeCapsules(),
    bodyCareRoutines: starterBodyCareRoutines(members),
    bodyCareProducts: starterBodyCareProducts(members),
    bodyCareLogs: [],
    libraryBooks: lib.libraryBooks,
    studyAreas: lib.studyAreas,
    growthGoals: lib.growthGoals,
    studySessions: lib.studySessions,
    studyNotes: lib.studyNotes,
    relationshipPeople: rel.people,
    relationshipLinks: rel.links,
    relationshipInteractions: rel.interactions,
    relationshipMilestones: rel.milestones,
    externalContacts: rel.contacts,
    maintenanceTasks: seedMaintenanceTasks(),
    serviceLogs: seedServiceLogs(),
    householdNotes: seedHouseholdNotes(),
    calendarEvents: seedCalendarEvents(),
    wishlistItems: seedWishlists(),
    appSettings: DEFAULT_APP_SETTINGS,
    foodBudget: DEFAULT_FOOD_BUDGET,
    reminderSettings: DEFAULT_REMINDER_SETTINGS,
    governancePolicy: DEFAULT_GOVERNANCE_POLICY,
    permissionOverrides: {},
    appBranding: DEFAULT_APP_BRANDING,
    auditLogs: [
      {
        id: 'audit_init',
        actorName: 'Maya Chen',
        actorRole: 'ADMIN',
        actionTitle: 'Household Workspace Initialized',
        targetSpace: 'Settings & Admin',
        timestampMillis: Date.now() - 3_600_000,
        details: 'Starter sanctuary data loaded across all 5 household spaces.',
      },
    ],
    calendarSyncPrefs: {
      syncFamilyEvents: true,
      syncPlannedMeals: true,
      syncRelationships: true,
      syncHomeMaintenance: true,
      syncChores: true,
      syncGroceryTrip: true,
    },
    printOptions: {
      paperSize: 'US_LETTER',
      inkMode: 'COLOR',
      includePrivateNotes: false,
      dateWindowDays: 14,
    },
  };
}

function loadStateFromStorage(): PersistedFamilyOSState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialPersistedState();
    const parsed = JSON.parse(raw) as Partial<PersistedFamilyOSState>;
    const defaults = buildInitialPersistedState();
    return { ...defaults, ...parsed };
  } catch {
    return buildInitialPersistedState();
  }
}

interface FamilyOSContextValue {
  state: PersistedFamilyOSState;
  launchStage: LaunchStage;
  setLaunchStage: (stage: LaunchStage) => void;
  activeSpace: SpaceWorkspace;
  setActiveSpace: (space: SpaceWorkspace, tabIndex?: number) => void;
  spaceTabs: Record<SpaceWorkspace, number>;
  setSpaceTab: (space: SpaceWorkspace, tabIndex: number) => void;
  subScreen: SubScreen;
  setSubScreen: (screen: SubScreen) => void;
  selectedRecipeId: string | null;
  openRecipeDetail: (recipeId: string) => void;
  openCookingMode: (recipeId: string) => void;
  settingsTab: SettingsSubmenuTab;
  setSettingsTab: (tab: SettingsSubmenuTab) => void;
  activeMember: FamilyMember;
  actorGovernance: ActorGovernanceContext;
  bannerMessage: string | null;
  showBanner: (msg: string) => void;
  dismissBanner: () => void;
  showSearchModal: boolean;
  setShowSearchModal: (v: boolean) => void;
  showUnitConverter: boolean;
  setShowUnitConverter: (v: boolean) => void;
  showNotificationsModal: boolean;
  setShowNotificationsModal: (v: boolean) => void;
  notifications: AppNotificationItem[];
  unreadNotificationCount: number;
  markAllNotificationsRead: () => void;
  setActiveMemberId: (id: string) => void;
  signInAccount: (account: LocalAccountRecord, householdName?: string) => void;
  signOutToAuthGate: () => void;
  updateAppSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  updateFoodBudget: (updater: (prev: FoodBudget) => FoodBudget) => void;
  updateReminderSettings: (updater: (prev: ReminderSettings) => ReminderSettings) => void;
  updateAppBranding: (updater: (prev: AppBrandingConfig) => AppBrandingConfig) => void;
  updateGovernancePolicy: (updater: (prev: GovernancePolicy) => GovernancePolicy) => void;
  setPermissionOverride: (memberId: string, space: GovernanceSpace, perm: SpacePermission) => void;
  updateCalendarSyncPrefs: (prefs: CalendarSyncModulePreferences) => void;
  updatePrintOptions: (opts: PrintRenderOptions) => void;
  setHouseholdName: (name: string) => void;
  regenerateInviteCode: () => void;
  // Kitchen & Recipes
  saveRecipe: (recipe: Recipe) => void;
  toggleRecipeFavorite: (id: string) => void;
  deleteRecipe: (id: string) => void;
  addPlannedMeal: (meal: PlannedMeal) => void;
  completePlannedMeal: (mealId: string) => void;
  deletePlannedMeal: (mealId: string) => void;
  saveInventoryItem: (item: InventoryItem) => void;
  adjustInventoryQuantity: (id: string, delta: number, note?: string) => void;
  logFoodWaste: (record: Omit<FoodWasteRecord, 'id' | 'dateString'>, inventoryItemId?: string) => void;
  addGroceryItem: (item: Omit<GroceryItem, 'id'>) => void;
  toggleGroceryPurchased: (id: string) => void;
  deleteGroceryItem: (id: string) => void;
  autoGenerateGroceriesFromPlan: () => number;
  movePurchasedGroceriesToPantry: () => number;
  clearPurchasedGroceries: () => void;
  // Chores
  saveChore: (chore: HouseholdChore) => void;
  completeChoreAction: (choreId: string) => void;
  undoChoreCompletion: (choreId: string) => void;
  approveChoreAction: (choreId: string) => void;
  claimChoreAction: (choreId: string) => void;
  toggleChoreChecklistItem: (choreId: string, itemId: string) => void;
  softDeleteChore: (choreId: string) => void;
  restoreDeletedChore: (choreId: string) => void;
  saveChoreSupply: (supply: ChoreSupplyItem) => void;
  restockSupplyToGrocery: (supply: ChoreSupplyItem) => void;
  redeemReward: (reward: ChoreReward) => void;
  saveChoreReward: (reward: ChoreReward) => void;
  // Wardrobe & Body Care
  saveWardrobeItem: (item: WardrobeItem) => void;
  wearGarmentAction: (itemId: string) => void;
  markGarmentCleanAction: (itemId: string) => void;
  deleteWardrobeItem: (itemId: string) => void;
  saveOutfitPlan: (plan: OutfitPlan) => void;
  deleteOutfitPlan: (planId: string) => void;
  saveWardrobeCapsule: (capsule: WardrobeCapsule) => void;
  toggleCapsuleChecklistItem: (capsuleId: string, entryId: string) => void;
  saveBodyCareRoutine: (routine: BodyCareRoutine) => void;
  completeBodyCareRoutineAction: (routineId: string) => void;
  saveBodyCareProduct: (product: BodyCareProduct) => void;
  addBodyCareRefillToGrocery: (product: BodyCareProduct) => void;
  // Library & Growth
  saveLibraryBook: (book: LibraryBook) => void;
  updateBookPages: (bookId: string, delta: number) => void;
  lendBookAction: (bookId: string, borrower: string, dueEpochDay: number) => void;
  returnLentBookAction: (bookId: string) => void;
  saveStudyArea: (area: StudyArea) => void;
  toggleStudyAreaCheckItem: (areaId: string, itemId: string) => void;
  saveGrowthGoal: (goal: PersonalGrowthGoal) => void;
  toggleGoalMilestoneAction: (goalId: string, milestoneId: string) => void;
  completeStudySessionAction: (params: {
    preset: FocusPreset;
    durationMinutes: number;
    title: string;
    pagesRead: number;
    takeawayNote: string;
    studyAreaId: string;
    bookId: string;
    goalId: string;
    isPrivate: boolean;
  }) => void;
  saveStudyNote: (note: StudyReflectionNote) => void;
  // Relationships
  saveRelationshipPerson: (person: RelationshipPerson) => void;
  deleteRelationshipPerson: (id: string) => void;
  saveRelationshipLink: (link: RelationshipLink) => void;
  saveInteractionLog: (log: RelationshipInteractionLog) => void;
  saveRelationshipMilestone: (milestone: RelationshipMilestone) => void;
  saveExternalContact: (contact: ExternalContact) => void;
  deleteExternalContact: (id: string) => void;
  quickLogCheckIn: (targetId: string, isExternal: boolean) => void;
  autoBalanceGifts: () => void;
  splitGiftsEqually: () => void;
  // Suite & Admin
  saveMaintenanceTask: (task: MaintenanceTask) => void;
  completeMaintenanceTask: (id: string) => void;
  saveServiceLog: (log: MaintenanceServiceLog) => void;
  saveHouseholdNote: (note: HouseholdNote) => void;
  toggleHouseholdNoteCompleted: (id: string) => void;
  toggleHouseholdNotePinned: (id: string) => void;
  deleteHouseholdNote: (id: string) => void;
  saveCalendarEvent: (ev: FamilyCalendarEvent) => void;
  deleteCalendarEvent: (id: string) => void;
  saveWishlistItem: (item: WishlistItem) => void;
  toggleWishlistPurchased: (id: string) => void;
  deleteWishlistItem: (id: string) => void;
  saveFamilyMember: (member: FamilyMember) => void;
  deleteFamilyMember: (id: string) => void;
  giftBudgetPlan: ReturnType<typeof computeGiftBudgetPlan>;
  upcomingRelationshipDates: ReturnType<typeof computeUpcomingRelationshipDates>;
  overdueCheckIns: ReturnType<typeof computeOverdueCheckIns>;
  // Backup & Reset
  exportFullBackupJson: () => string;
  importFullBackupJson: (jsonText: string) => boolean;
  restoreStarterSeedData: () => void;
  resetSpaceData: (space: 'ALL' | SpaceWorkspace) => void;
}

const FamilyOSContext = createContext<FamilyOSContextValue | null>(null);

export const FamilyOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedFamilyOSState>(() => loadStateFromStorage());
  const [launchStage, setLaunchStage] = useState<LaunchStage>(() =>
    loadStateFromStorage().appSettings.showPeacefulCoverOnLaunch ? 'COVER' : 'WORKSPACE'
  );
  const [activeSpace, setActiveSpaceRaw] = useState<SpaceWorkspace>('KITCHEN');
  const [spaceTabs, setSpaceTabs] = useState<Record<SpaceWorkspace, number>>({
    KITCHEN: 0,
    CHORES: 0,
    WARDROBE: 0,
    BODY_CARE: 0,
    LIBRARY_GROWTH: 0,
  });
  const [subScreen, setSubScreen] = useState<SubScreen>('NONE');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [settingsTab, setSettingsTab] = useState<SettingsSubmenuTab>('APPEARANCE_CARDS');
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showUnitConverter, setShowUnitConverter] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(new Set());

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Apply Mood Theme & Light/Dark mode classes to root element
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-mood', state.appSettings.moodTheme);
    const applyDark = (isDark: boolean) => {
      if (isDark) root.classList.add('dark');
      else root.classList.remove('dark');
    };

    if (state.appSettings.themeMode === 'DARK') {
      applyDark(true);
    } else if (state.appSettings.themeMode === 'LIGHT') {
      applyDark(false);
    } else {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      applyDark(mq.matches);
      const handler = (e: MediaQueryListEvent) => applyDark(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [state.appSettings.moodTheme, state.appSettings.themeMode]);

  const showBanner = (msg: string) => {
    setBannerMessage(msg);
  };

  useEffect(() => {
    if (!bannerMessage) return;
    const t = window.setTimeout(() => setBannerMessage(null), 4200);
    return () => window.clearTimeout(t);
  }, [bannerMessage]);

  const activeMember = useMemo(() => {
    return (
      state.members.find((m) => m.id === state.activeMemberId) ||
      state.members[0] || {
        id: 'mem_default',
        name: 'Household Member',
        role: 'Parent / Admin',
        avatarEmoji: '👤',
        avatarColorHex: '#4A66F5',
        allergies: [],
        dietaryRestrictions: [],
        favoriteFoods: [],
        dislikes: [],
        dailyCalorieTarget: 2000,
        dailyProteinGrams: 100,
        email: '',
        phoneNumber: '',
        careOutreachHandle: '',
        pointsBalance: 0,
      }
    );
  }, [state.members, state.activeMemberId]);

  const activeMemberIndex = Math.max(
    0,
    state.members.findIndex((m) => m.id === activeMember.id)
  );

  const actorGovernance = useMemo(
    () => resolveActorGovernance(activeMember, activeMemberIndex, state.permissionOverrides),
    [activeMember, activeMemberIndex, state.permissionOverrides]
  );

  const appendAudit = (
    prev: PersistedFamilyOSState,
    actionTitle: string,
    targetSpace: string,
    details: string
  ): AdminAuditEntry[] => {
    const entry: AdminAuditEntry = {
      id: `audit_${Math.random().toString(36).slice(2, 9)}`,
      actorName: activeMember.name,
      actorRole: actorGovernance.role,
      actionTitle,
      targetSpace,
      timestampMillis: Date.now(),
      details,
    };
    return [entry, ...prev.auditLogs].slice(0, 60);
  };

  const setActiveSpace = (space: SpaceWorkspace, tabIndex?: number) => {
    setActiveSpaceRaw(space);
    setSubScreen('NONE');
    if (typeof tabIndex === 'number') {
      setSpaceTabs((prev) => ({ ...prev, [space]: tabIndex }));
    }
    if (launchStage !== 'WORKSPACE') setLaunchStage('WORKSPACE');
  };

  const setSpaceTab = (space: SpaceWorkspace, tabIndex: number) => {
    setSpaceTabs((prev) => ({ ...prev, [space]: tabIndex }));
  };

  const openRecipeDetail = (recipeId: string) => {
    setSelectedRecipeId(recipeId);
    setSubScreen('RECIPE_DETAIL');
  };

  const openCookingMode = (recipeId: string) => {
    setSelectedRecipeId(recipeId);
    setSubScreen('COOKING_MODE');
  };

  const giftBudgetPlan = useMemo(
    () =>
      computeGiftBudgetPlan(
        state.foodBudget.annualGiftBudgetCents,
        state.relationshipPeople,
        state.externalContacts,
        state.relationshipMilestones
      ),
    [
      state.foodBudget.annualGiftBudgetCents,
      state.relationshipPeople,
      state.externalContacts,
      state.relationshipMilestones,
    ]
  );

  const upcomingRelationshipDates = useMemo(
    () =>
      computeUpcomingRelationshipDates(
        state.relationshipPeople,
        state.relationshipMilestones,
        giftBudgetPlan,
        90
      ),
    [state.relationshipPeople, state.relationshipMilestones, giftBudgetPlan]
  );

  const overdueCheckIns = useMemo(
    () => computeOverdueCheckIns(state.relationshipPeople, state.externalContacts),
    [state.relationshipPeople, state.externalContacts]
  );

  const notifications = useMemo<AppNotificationItem[]>(() => {
    const today = todayIsoDate();
    const baseMs = new Date(today).getTime();
    const list: AppNotificationItem[] = [];
    const expiringFood = state.inventory.filter(
      (i) => i.quantity > 0 && i.expirationDate && i.expirationDate <= today
    );
    state.inventory.forEach((i) => {
      if (i.quantity > 0 && i.expirationDate) {
        const diff = Math.round(
          (new Date(i.expirationDate).getTime() - baseMs) / 86_400_000
        );
        if (diff <= 2) {
          list.push({
            id: `notif_inv_${i.id}`,
            title: diff < 0 ? `${i.name} expired` : `${i.name} expiring soon`,
            message: `Use ${i.name} (${i.location}) — target date ${i.expirationDate}.`,
            space: 'Kitchen',
            severity: diff <= 0 ? 'URGENT' : 'WARNING',
            timestampMillis: baseMs - 1800_000,
            isRead: readNotifIds.has(`notif_inv_${i.id}`),
          });
        }
      }
    });
    const awaitingApproval = state.chores.filter(
      (c) => !c.isDeleted && c.status === 'AWAITING_APPROVAL'
    );
    awaitingApproval.forEach((c) => {
      list.push({
        id: `notif_chore_${c.id}`,
        title: `Review needed: ${c.title}`,
        message: `${c.completedByMemberName || 'Member'} submitted for +${c.points} pts approval.`,
        space: 'Chores',
        severity: 'INFO',
        timestampMillis: c.completedAtMillis || baseMs,
        isRead: readNotifIds.has(`notif_chore_${c.id}`),
      });
    });
    overdueCheckIns.slice(0, 2).forEach((o) => {
      list.push({
        id: `notif_rel_${o.id}`,
        title: `Check-in due: ${o.displayName}`,
        message: `Last connected ${o.daysSinceLastContact} days ago (cadence ${o.cadenceDays}d).`,
        space: 'Relationships',
        severity: 'INFO',
        timestampMillis: baseMs - 3600_000,
        isRead: readNotifIds.has(`notif_rel_${o.id}`),
      });
    });
    if (expiringFood.length === 0 && list.length === 0) {
      list.push({
        id: 'notif_calm',
        title: 'Sanctuary Calm',
        message: 'All household alerts are clear and up to date.',
        space: 'Overview',
        severity: 'INFO',
        timestampMillis: baseMs,
        isRead: readNotifIds.has('notif_calm'),
      });
    }
    return list;
  }, [state.inventory, state.chores, overdueCheckIns, readNotifIds]);

  const unreadNotificationCount = notifications.filter((n) => !n.isRead).length;

  const value: FamilyOSContextValue = {
    state,
    launchStage,
    setLaunchStage,
    activeSpace,
    setActiveSpace,
    spaceTabs,
    setSpaceTab,
    subScreen,
    setSubScreen,
    selectedRecipeId,
    openRecipeDetail,
    openCookingMode,
    settingsTab,
    setSettingsTab,
    activeMember,
    actorGovernance,
    bannerMessage,
    showBanner,
    dismissBanner: () => setBannerMessage(null),
    showSearchModal,
    setShowSearchModal,
    showUnitConverter,
    setShowUnitConverter,
    showNotificationsModal,
    setShowNotificationsModal,
    notifications,
    unreadNotificationCount,
    markAllNotificationsRead: () =>
      setReadNotifIds(new Set(notifications.map((n) => n.id))),
    setActiveMemberId: (id) => setState((prev) => ({ ...prev, activeMemberId: id })),
    signInAccount: (account, householdName) => {
      setState((prev) => ({
        ...prev,
        signedInAccount: account,
        householdName: householdName?.trim() || prev.householdName,
        localAccounts: prev.localAccounts.some((a) => a.id === account.id)
          ? prev.localAccounts
          : [account, ...prev.localAccounts],
      }));
      setLaunchStage('WORKSPACE');
      showBanner(`Signed in as ${account.displayName}`);
    },
    signOutToAuthGate: () => setLaunchStage('AUTH_GATE'),
    updateAppSettings: (updater) =>
      setState((prev) => ({ ...prev, appSettings: updater(prev.appSettings) })),
    updateFoodBudget: (updater) =>
      setState((prev) => ({ ...prev, foodBudget: updater(prev.foodBudget) })),
    updateReminderSettings: (updater) =>
      setState((prev) => ({ ...prev, reminderSettings: updater(prev.reminderSettings) })),
    updateAppBranding: (updater) =>
      setState((prev) => ({
        ...prev,
        appBranding: updater(prev.appBranding),
        auditLogs: appendAudit(prev, 'Updated Household Branding', 'Settings', 'Modified crest or workspace title.'),
      })),
    updateGovernancePolicy: (updater) =>
      setState((prev) => ({
        ...prev,
        governancePolicy: updater(prev.governancePolicy),
        auditLogs: appendAudit(prev, 'Updated Governance Policy', 'Family & Admin', 'Updated house rules or approval controls.'),
      })),
    setPermissionOverride: (memberId, space, perm) =>
      setState((prev) => ({
        ...prev,
        permissionOverrides: {
          ...prev.permissionOverrides,
          [memberId]: {
            ...(prev.permissionOverrides[memberId] || {}),
            [space]: perm,
          },
        },
        auditLogs: appendAudit(prev, 'Modified Space Permission', space, `Updated access for member ${memberId}`),
      })),
    updateCalendarSyncPrefs: (prefs) =>
      setState((prev) => ({ ...prev, calendarSyncPrefs: prefs })),
    updatePrintOptions: (opts) =>
      setState((prev) => ({ ...prev, printOptions: opts })),
    setHouseholdName: (name) =>
      setState((prev) => ({ ...prev, householdName: name })),
    regenerateInviteCode: () =>
      setState((prev) => ({
        ...prev,
        householdInviteCode: `FAM-${Math.floor(1000 + Math.random() * 9000)}`,
        auditLogs: appendAudit(prev, 'Regenerated Household Invite Code', 'Family & Admin', 'Issued new 8-char invite code.'),
      })),

    // Kitchen & Recipes
    saveRecipe: (recipe) =>
      setState((prev) => {
        const exists = prev.recipes.some((r) => r.id === recipe.id);
        return {
          ...prev,
          recipes: exists
            ? prev.recipes.map((r) => (r.id === recipe.id ? recipe : r))
            : [recipe, ...prev.recipes],
        };
      }),
    toggleRecipeFavorite: (id) =>
      setState((prev) => ({
        ...prev,
        recipes: prev.recipes.map((r) =>
          r.id === id ? { ...r, isFavorite: !r.isFavorite } : r
        ),
      })),
    deleteRecipe: (id) =>
      setState((prev) => ({
        ...prev,
        recipes: prev.recipes.filter((r) => r.id !== id),
      })),
    addPlannedMeal: (meal) => {
      setState((prev) => ({ ...prev, plannedMeals: [...prev.plannedMeals, meal] }));
      showBanner(`Planned ${meal.customTitle} for ${meal.dateString}`);
    },
    completePlannedMeal: (mealId) => {
      setState((prev) => {
        const meal = prev.plannedMeals.find((m) => m.id === mealId);
        if (!meal || meal.isCompleted) return prev;
        const recipe = meal.recipeId
          ? prev.recipes.find((r) => r.id === meal.recipeId)
          : undefined;
        const nextInventory = [...prev.inventory];
        const nextMovements = [...prev.movements];
        const today = todayIsoDate();

        if (recipe) {
          const scale = meal.servingsPlanned / Math.max(recipe.servings, 1);
          for (const ing of recipe.ingredients) {
            const idx = nextInventory.findIndex(
              (inv) =>
                inv.quantity > 0 &&
                (inv.name.toLowerCase().includes(ing.name.toLowerCase()) ||
                  ing.name.toLowerCase().includes(inv.name.toLowerCase()))
            );
            if (idx >= 0) {
              const deduct = Number((ing.amount * scale).toFixed(2));
              const curr = nextInventory[idx];
              const remaining = Math.max(0, Number((curr.quantity - deduct).toFixed(2)));
              nextInventory[idx] = { ...curr, quantity: remaining };
              nextMovements.unshift({
                id: `mov_${Math.random().toString(36).slice(2, 9)}`,
                itemId: curr.id,
                itemName: curr.name,
                type: 'COOK_DEDUCTION',
                quantityDelta: -deduct,
                unit: curr.unit,
                timestampMillis: Date.now(),
                dateString: today,
                note: `Cooked ${meal.customTitle}`,
              });
            }
          }
        }
        return {
          ...prev,
          plannedMeals: prev.plannedMeals.map((m) =>
            m.id === mealId ? { ...m, isCompleted: true } : m
          ),
          inventory: nextInventory,
          movements: nextMovements.slice(0, 80),
        };
      });
      showBanner('Marked meal cooked & updated pantry stock');
    },
    deletePlannedMeal: (mealId) =>
      setState((prev) => ({
        ...prev,
        plannedMeals: prev.plannedMeals.filter((m) => m.id !== mealId),
      })),
    saveInventoryItem: (item) =>
      setState((prev) => {
        const exists = prev.inventory.some((i) => i.id === item.id);
        return {
          ...prev,
          inventory: exists
            ? prev.inventory.map((i) => (i.id === item.id ? item : i))
            : [item, ...prev.inventory],
        };
      }),
    adjustInventoryQuantity: (id, delta, note = 'Manual adjustment') =>
      setState((prev) => {
        const target = prev.inventory.find((i) => i.id === id);
        if (!target) return prev;
        const nextQty = Math.max(0, Number((target.quantity + delta).toFixed(2)));
        return {
          ...prev,
          inventory: prev.inventory.map((i) => (i.id === id ? { ...i, quantity: nextQty } : i)),
          movements: [
            {
              id: `mov_${Math.random().toString(36).slice(2, 9)}`,
              itemId: id,
              itemName: target.name,
              type: (delta >= 0 ? 'STOCK_IN' : 'STOCK_OUT') as 'STOCK_IN' | 'STOCK_OUT',
              quantityDelta: delta,
              unit: target.unit,
              timestampMillis: Date.now(),
              dateString: todayIsoDate(),
              note,
            },
            ...prev.movements,
          ].slice(0, 80),
        };
      }),
    logFoodWaste: (record, inventoryItemId) => {
      setState((prev) => ({
        ...prev,
        wasteRecords: [
          {
            ...record,
            id: `waste_${Math.random().toString(36).slice(2, 9)}`,
            dateString: todayIsoDate(),
          },
          ...prev.wasteRecords,
        ],
        inventory: inventoryItemId
          ? prev.inventory.map((i) =>
              i.id === inventoryItemId
                ? { ...i, quantity: Math.max(0, i.quantity - record.quantity) }
                : i
            )
          : prev.inventory,
      }));
      showBanner(`Logged waste event for ${record.itemName}`);
    },
    addGroceryItem: (item) =>
      setState((prev) => ({
        ...prev,
        groceryItems: [
          { ...item, id: `groc_${Math.random().toString(36).slice(2, 9)}` },
          ...prev.groceryItems,
        ],
      })),
    toggleGroceryPurchased: (id) =>
      setState((prev) => ({
        ...prev,
        groceryItems: prev.groceryItems.map((g) =>
          g.id === id ? { ...g, isPurchased: !g.isPurchased } : g
        ),
      })),
    deleteGroceryItem: (id) =>
      setState((prev) => ({
        ...prev,
        groceryItems: prev.groceryItems.filter((g) => g.id !== id),
      })),
    autoGenerateGroceriesFromPlan: () => {
      let addedCount = 0;
      setState((prev) => {
        const added = generateAutoGroceryList(
          prev.plannedMeals,
          prev.recipes,
          prev.inventory,
          prev.groceryItems
        );
        addedCount = added.length;
        return {
          ...prev,
          groceryItems: [...added, ...prev.groceryItems],
        };
      });
      showBanner(
        addedCount > 0
          ? `Added ${addedCount} missing ingredients & low-stock items to Grocery List`
          : 'Your pantry already covers all planned meals!'
      );
      return addedCount;
    },
    movePurchasedGroceriesToPantry: () => {
      let movedCount = 0;
      const today = todayIsoDate();
      setState((prev) => {
        const purchased = prev.groceryItems.filter((g) => g.isPurchased);
        movedCount = purchased.length;
        if (movedCount === 0) return prev;
        const nextInv = [...prev.inventory];
        for (const g of purchased) {
          const idx = nextInv.findIndex(
            (inv) => inv.name.toLowerCase() === g.name.toLowerCase()
          );
          if (idx >= 0) {
            nextInv[idx] = {
              ...nextInv[idx],
              quantity: Number((nextInv[idx].quantity + g.quantity).toFixed(2)),
              purchaseDate: today,
            };
          } else {
            nextInv.unshift({
              id: `inv_${Math.random().toString(36).slice(2, 9)}`,
              name: g.name,
              category: g.category,
              location: g.category === 'DAIRY_EGGS' || g.category === 'PRODUCE' || g.category === 'MEAT_SEAFOOD' ? 'FRIDGE' : 'PANTRY',
              quantity: g.quantity,
              unit: g.unit,
              minQuantity: 1,
              expirationDate: '',
              purchaseDate: today,
              priceCents: g.estimatedCostCents,
            });
          }
        }
        return {
          ...prev,
          inventory: nextInv,
          groceryItems: prev.groceryItems.filter((g) => !g.isPurchased),
        };
      });
      showBanner(
        movedCount > 0
          ? `Moved ${movedCount} purchased item(s) into Kitchen Inventory`
          : 'Check off purchased items first'
      );
      return movedCount;
    },
    clearPurchasedGroceries: () =>
      setState((prev) => ({
        ...prev,
        groceryItems: prev.groceryItems.filter((g) => !g.isPurchased),
      })),

    // Chores
    saveChore: (chore) =>
      setState((prev) => {
        const exists = prev.chores.some((c) => c.id === chore.id);
        return {
          ...prev,
          chores: exists
            ? prev.chores.map((c) => (c.id === chore.id ? chore : c))
            : [chore, ...prev.chores],
        };
      }),
    completeChoreAction: (choreId) => {
      setState((prev) => {
        const chore = prev.chores.find((c) => c.id === choreId);
        if (!chore) return prev;
        const { updatedChore, awardedPointsNow, logEntry } = completeChoreWithRotation(
          chore,
          activeMember,
          prev.members,
          prev.governancePolicy.requireApprovalForChildChores
        );
        return {
          ...prev,
          chores: prev.chores.map((c) => (c.id === choreId ? updatedChore : c)),
          members:
            awardedPointsNow > 0
              ? prev.members.map((m) =>
                  m.id === activeMember.id
                    ? { ...m, pointsBalance: m.pointsBalance + awardedPointsNow }
                    : m
                )
              : prev.members,
          choreLogs: [logEntry, ...prev.choreLogs].slice(0, 120),
        };
      });
      showBanner('Chore progress recorded!');
    },
    undoChoreCompletion: (choreId) => {
      setState((prev) => {
        const chore = prev.chores.find((c) => c.id === choreId);
        if (!chore || !chore.lastUndoSnapshot) return prev;
        const snap = chore.lastUndoSnapshot;
        return {
          ...prev,
          chores: prev.chores.map((c) =>
            c.id === choreId
              ? {
                  ...c,
                  status: 'PENDING',
                  dueDateString: snap.previousDueDateString,
                  rotationIndex: snap.previousRotationIndex,
                  assignedMemberId: snap.previousAssignedMemberId,
                  assignedMemberName: snap.previousAssignedMemberName,
                  lastUndoSnapshot: undefined,
                }
              : c
          ),
        };
      });
      showBanner('Undid last chore completion');
    },
    approveChoreAction: (choreId) => {
      setState((prev) => {
        const chore = prev.chores.find((c) => c.id === choreId);
        if (!chore) return prev;
        const completer =
          prev.members.find((m) => m.id === chore.completedByMemberId) || activeMember;
        const { updatedChore, awardedPointsNow, logEntry } = finalizeChoreCompletion(
          chore,
          completer,
          prev.members,
          activeMember.name
        );
        return {
          ...prev,
          chores: prev.chores.map((c) => (c.id === choreId ? updatedChore : c)),
          members: prev.members.map((m) =>
            m.id === completer.id
              ? { ...m, pointsBalance: m.pointsBalance + awardedPointsNow }
              : m
          ),
          choreLogs: [logEntry, ...prev.choreLogs].slice(0, 120),
        };
      });
      showBanner('Approved chore & awarded household points!');
    },
    claimChoreAction: (choreId) => {
      setState((prev) => ({
        ...prev,
        chores: prev.chores.map((c) =>
          c.id === choreId
            ? {
                ...c,
                assignedMemberId: activeMember.id,
                assignedMemberName: activeMember.name,
                assignedMemberIds: [activeMember.id],
                assignedMemberNames: [activeMember.name],
              }
            : c
        ),
      }));
      showBanner(`${activeMember.name} claimed this chore`);
    },
    toggleChoreChecklistItem: (choreId, itemId) =>
      setState((prev) => ({
        ...prev,
        chores: prev.chores.map((c) =>
          c.id === choreId
            ? {
                ...c,
                checklist: c.checklist.map((item) =>
                  item.id === itemId ? { ...item, isDone: !item.isDone } : item
                ),
              }
            : c
        ),
      })),
    softDeleteChore: (choreId) => {
      setState((prev) => ({
        ...prev,
        chores: prev.chores.map((c) =>
          c.id === choreId ? { ...c, isDeleted: true, deletedAtMillis: Date.now() } : c
        ),
      }));
      showBanner('Moved chore to Trash Bin');
    },
    restoreDeletedChore: (choreId) => {
      setState((prev) => ({
        ...prev,
        chores: prev.chores.map((c) =>
          c.id === choreId ? { ...c, isDeleted: false, deletedAtMillis: undefined } : c
        ),
      }));
      showBanner('Restored chore to active board');
    },
    saveChoreSupply: (supply) =>
      setState((prev) => {
        const exists = prev.choreSupplies.some((s) => s.id === supply.id);
        return {
          ...prev,
          choreSupplies: exists
            ? prev.choreSupplies.map((s) => (s.id === supply.id ? supply : s))
            : [supply, ...prev.choreSupplies],
        };
      }),
    restockSupplyToGrocery: (supply) => {
      setState((prev) => ({
        ...prev,
        groceryItems: [
          {
            id: `groc_sup_${Math.random().toString(36).slice(2, 9)}`,
            name: supply.name,
            category: 'HOUSEHOLD_SUPPLIES',
            quantity: Math.max(1, Math.ceil(supply.minQuantity - supply.quantity)),
            unit: supply.unit,
            estimatedCostCents: supply.estimatedCostCents,
            isPurchased: false,
            sourceLabel: 'Chore Supply Restock',
          },
          ...prev.groceryItems,
        ],
      }));
      showBanner(`Added ${supply.name} to Shopping List`);
    },
    redeemReward: (reward) => {
      if (activeMember.pointsBalance < reward.pointCost) {
        showBanner(`Need ${reward.pointCost - activeMember.pointsBalance} more points for "${reward.title}"`);
        return;
      }
      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === activeMember.id
            ? { ...m, pointsBalance: m.pointsBalance - reward.pointCost }
            : m
        ),
        choreLogs: [
          {
            id: `log_rew_${Math.random().toString(36).slice(2, 9)}`,
            choreId: '',
            rewardId: reward.id,
            memberId: activeMember.id,
            memberName: activeMember.name,
            entryType: 'REWARD_REDEEMED',
            title: `Redeemed "${reward.title}" (-${reward.pointCost} pts)`,
            pointsDelta: -reward.pointCost,
            dateString: todayIsoDate(),
            timestampMillis: Date.now(),
          },
          ...prev.choreLogs,
        ],
      }));
      showBanner(`${activeMember.name} redeemed "${reward.title}"!`);
    },
    saveChoreReward: (reward) =>
      setState((prev) => {
        const exists = prev.choreRewards.some((r) => r.id === reward.id);
        return {
          ...prev,
          choreRewards: exists
            ? prev.choreRewards.map((r) => (r.id === reward.id ? reward : r))
            : [reward, ...prev.choreRewards],
        };
      }),

    // Wardrobe & Body Care
    saveWardrobeItem: (item) =>
      setState((prev) => {
        const exists = prev.wardrobeItems.some((w) => w.id === item.id);
        return {
          ...prev,
          wardrobeItems: exists
            ? prev.wardrobeItems.map((w) => (w.id === item.id ? item : w))
            : [item, ...prev.wardrobeItems],
        };
      }),
    wearGarmentAction: (itemId) => {
      let movedNotice = false;
      setState((prev) => {
        const target = prev.wardrobeItems.find((w) => w.id === itemId);
        if (!target) return prev;
        const { updatedItem, movedToWash } = recordGarmentWear(target);
        movedNotice = movedToWash;
        let nextChores = prev.chores;
        if (movedToWash && !prev.chores.some((c) => !c.isDeleted && c.title.includes(target.name))) {
          nextChores = [
            {
              id: `chore_wash_${Math.random().toString(36).slice(2, 8)}`,
              title: `Wash & Care: ${target.name}`,
              description: `Garment reached ${target.maxWearsBeforeWash} wears (${target.fabricCareNotes || 'See care tag'}).`,
              zone: 'LAUNDRY',
              recurrence: 'ONCE',
              assignmentMode: 'OPEN_CLAIM',
              assignedMemberId: target.ownerMemberId,
              assignedMemberName: target.ownerMemberName,
              assignedMemberIds: [target.ownerMemberId],
              assignedMemberNames: [target.ownerMemberName],
              rotationMemberIds: prev.members.map((m) => m.id),
              rotationIndex: 0,
              points: 15,
              dueDateString: todayIsoDate(),
              dueTime: '18:00',
              reminderEnabled: true,
              status: 'PENDING',
              requiresApproval: false,
              timeBlock: 'EVENING',
              estimatedDurationMinutes: 15,
              requiredSupplyIds: ['supply_laundry_detergent'],
              scheduledDaysOfWeek: [],
              checklist: [
                { id: 'wchk_1', label: 'Pre-treat & wash on recommended cycle', isDone: false, isRequired: true, estimatedMinutes: 10 },
                { id: 'wchk_2', label: 'Dry & return to closet', isDone: false, isRequired: false, estimatedMinutes: 5 },
              ],
              attachments: [],
            },
            ...prev.chores,
          ];
        }
        return {
          ...prev,
          wardrobeItems: prev.wardrobeItems.map((w) => (w.id === itemId ? updatedItem : w)),
          chores: nextChores,
        };
      });
      showBanner(
        movedNotice
          ? 'Garment moved to In Wash & created laundry chore'
          : 'Logged garment wear count'
      );
    },
    markGarmentCleanAction: (itemId) => {
      setState((prev) => ({
        ...prev,
        wardrobeItems: prev.wardrobeItems.map((w) =>
          w.id === itemId ? markGarmentClean(w) : w
        ),
      }));
      showBanner('Garment marked Clean & ready to wear');
    },
    deleteWardrobeItem: (itemId) =>
      setState((prev) => ({
        ...prev,
        wardrobeItems: prev.wardrobeItems.filter((w) => w.id !== itemId),
      })),
    saveOutfitPlan: (plan) =>
      setState((prev) => {
        const exists = prev.outfitPlans.some((o) => o.id === plan.id);
        return {
          ...prev,
          outfitPlans: exists
            ? prev.outfitPlans.map((o) => (o.id === plan.id ? plan : o))
            : [plan, ...prev.outfitPlans],
        };
      }),
    deleteOutfitPlan: (planId) =>
      setState((prev) => ({
        ...prev,
        outfitPlans: prev.outfitPlans.filter((o) => o.id !== planId),
      })),
    saveWardrobeCapsule: (capsule) =>
      setState((prev) => {
        const exists = prev.wardrobeCapsules.some((c) => c.id === capsule.id);
        return {
          ...prev,
          wardrobeCapsules: exists
            ? prev.wardrobeCapsules.map((c) => (c.id === capsule.id ? capsule : c))
            : [capsule, ...prev.wardrobeCapsules],
        };
      }),
    toggleCapsuleChecklistItem: (capsuleId, entryId) =>
      setState((prev) => ({
        ...prev,
        wardrobeCapsules: prev.wardrobeCapsules.map((cap) =>
          cap.id === capsuleId
            ? {
                ...cap,
                checklist: cap.checklist.map((e) =>
                  e.id === entryId ? { ...e, isPacked: !e.isPacked } : e
                ),
              }
            : cap
        ),
      })),
    saveBodyCareRoutine: (routine) =>
      setState((prev) => {
        const exists = prev.bodyCareRoutines.some((r) => r.id === routine.id);
        return {
          ...prev,
          bodyCareRoutines: exists
            ? prev.bodyCareRoutines.map((r) => (r.id === routine.id ? routine : r))
            : [routine, ...prev.bodyCareRoutines],
        };
      }),
    completeBodyCareRoutineAction: (routineId) => {
      setState((prev) => {
        const target = prev.bodyCareRoutines.find((r) => r.id === routineId);
        if (!target) return prev;
        const updated = completeBodyCareRoutine(target);
        return {
          ...prev,
          bodyCareRoutines: prev.bodyCareRoutines.map((r) =>
            r.id === routineId ? updated : r
          ),
          bodyCareLogs: [
            {
              id: `bclog_${Math.random().toString(36).slice(2, 9)}`,
              routineId,
              routineTitle: target.title,
              memberId: activeMember.id,
              memberName: activeMember.name,
              dateString: todayIsoDate(),
              timestampMillis: Date.now(),
              pointsAwarded: 10,
            },
            ...prev.bodyCareLogs,
          ].slice(0, 100),
          members: prev.members.map((m) =>
            m.id === activeMember.id
              ? { ...m, pointsBalance: m.pointsBalance + 10 }
              : m
          ),
        };
      });
      showBanner('Completed Body Care ritual (+10 pts)');
    },
    saveBodyCareProduct: (product) =>
      setState((prev) => {
        const exists = prev.bodyCareProducts.some((p) => p.id === product.id);
        return {
          ...prev,
          bodyCareProducts: exists
            ? prev.bodyCareProducts.map((p) => (p.id === product.id ? product : p))
            : [product, ...prev.bodyCareProducts],
        };
      }),
    addBodyCareRefillToGrocery: (product) => {
      setState((prev) => ({
        ...prev,
        groceryItems: [
          {
            id: `groc_bc_${Math.random().toString(36).slice(2, 9)}`,
            name: `${product.brand ? `${product.brand} ` : ''}${product.name}`,
            category: 'HOUSEHOLD_SUPPLIES',
            quantity: 1,
            unit: 'bottle',
            estimatedCostCents: product.estimatedCostCents,
            isPurchased: false,
            sourceLabel: 'Body Care Refill',
          },
          ...prev.groceryItems,
        ],
      }));
      showBanner(`Added ${product.name} refill to Grocery List`);
    },

    // Library & Growth
    saveLibraryBook: (book) =>
      setState((prev) => {
        const exists = prev.libraryBooks.some((b) => b.id === book.id);
        return {
          ...prev,
          libraryBooks: exists
            ? prev.libraryBooks.map((b) => (b.id === book.id ? book : b))
            : [book, ...prev.libraryBooks],
        };
      }),
    updateBookPages: (bookId, delta) =>
      setState((prev) => ({
        ...prev,
        libraryBooks: prev.libraryBooks.map((b) => {
          if (b.id !== bookId) return b;
          const nextPage = Math.max(0, Math.min(b.totalPages, b.currentPage + delta));
          return {
            ...b,
            currentPage: nextPage,
            readingStatus:
              nextPage >= b.totalPages
                ? 'COMPLETED'
                : nextPage > 0 && b.readingStatus === 'TO_READ'
                ? 'READING'
                : b.readingStatus,
          };
        }),
      })),
    lendBookAction: (bookId, borrower, dueEpochDay) => {
      setState((prev) => ({
        ...prev,
        libraryBooks: prev.libraryBooks.map((b) =>
          b.id === bookId
            ? {
                ...b,
                borrowerName: borrower,
                borrowedDateEpochDay: Math.floor(Date.now() / 86_400_000),
                dueDateEpochDay: dueEpochDay,
              }
            : b
        ),
      }));
      showBanner(`Recorded loan to ${borrower}`);
    },
    returnLentBookAction: (bookId) => {
      setState((prev) => ({
        ...prev,
        libraryBooks: prev.libraryBooks.map((b) =>
          b.id === bookId
            ? { ...b, borrowerName: '', borrowedDateEpochDay: null, dueDateEpochDay: null }
            : b
        ),
      }));
      showBanner('Book returned to home shelf');
    },
    saveStudyArea: (area) =>
      setState((prev) => {
        const exists = prev.studyAreas.some((a) => a.id === area.id);
        return {
          ...prev,
          studyAreas: exists
            ? prev.studyAreas.map((a) => (a.id === area.id ? area : a))
            : [area, ...prev.studyAreas],
        };
      }),
    toggleStudyAreaCheckItem: (areaId, itemId) =>
      setState((prev) => ({
        ...prev,
        studyAreas: prev.studyAreas.map((a) =>
          a.id === areaId
            ? {
                ...a,
                equipmentChecklist: a.equipmentChecklist.map((eq) =>
                  eq.id === itemId ? { ...eq, isChecked: !eq.isChecked } : eq
                ),
              }
            : a
        ),
      })),
    saveGrowthGoal: (goal) =>
      setState((prev) => {
        const exists = prev.growthGoals.some((g) => g.id === goal.id);
        return {
          ...prev,
          growthGoals: exists
            ? prev.growthGoals.map((g) => (g.id === goal.id ? goal : g))
            : [goal, ...prev.growthGoals],
        };
      }),
    toggleGoalMilestoneAction: (goalId, milestoneId) =>
      setState((prev) => ({
        ...prev,
        growthGoals: prev.growthGoals.map((g) => {
          if (g.id !== goalId) return g;
          const nextMs = g.milestones.map((m) =>
            m.id === milestoneId
              ? {
                  ...m,
                  isCompleted: !m.isCompleted,
                  completedAtEpochDay: !m.isCompleted ? Math.floor(Date.now() / 86_400_000) : null,
                }
              : m
          );
          const allDone = nextMs.length > 0 && nextMs.every((m) => m.isCompleted);
          return {
            ...g,
            milestones: nextMs,
            status: allDone ? 'COMPLETED' : 'ACTIVE',
          };
        }),
      })),
    completeStudySessionAction: (params) => {
      setState((prev) => {
        const studyArea = prev.studyAreas.find((a) => a.id === params.studyAreaId);
        const linkedBook = prev.libraryBooks.find((b) => b.id === params.bookId);
        const linkedGoal = prev.growthGoals.find((g) => g.id === params.goalId);
        const res = completeFocusSession({
          memberId: activeMember.id,
          memberName: activeMember.name,
          preset: params.preset,
          customDurationMinutes: params.durationMinutes,
          sessionTitle: params.title,
          pagesRead: params.pagesRead,
          takeawayNote: params.takeawayNote,
          isPrivate: params.isPrivate,
          studyArea,
          linkedBook,
          linkedGoal,
        });
        return {
          ...prev,
          studySessions: [res.sessionLog, ...prev.studySessions],
          libraryBooks: res.updatedBook
            ? prev.libraryBooks.map((b) => (b.id === res.updatedBook!.id ? res.updatedBook! : b))
            : prev.libraryBooks,
          growthGoals: res.updatedGoal
            ? prev.growthGoals.map((g) => (g.id === res.updatedGoal!.id ? res.updatedGoal! : g))
            : prev.growthGoals,
          choreLogs: [res.pointsLedgerEntry, ...prev.choreLogs],
          members: prev.members.map((m) =>
            m.id === activeMember.id
              ? { ...m, pointsBalance: m.pointsBalance + res.pointsLedgerEntry.pointsDelta }
              : m
          ),
        };
      });
      showBanner('Logged Focus Session & awarded study points!');
    },
    saveStudyNote: (note) =>
      setState((prev) => ({
        ...prev,
        studyNotes: [note, ...prev.studyNotes],
      })),

    // Relationships
    saveRelationshipPerson: (person) =>
      setState((prev) => {
        const exists = prev.relationshipPeople.some((p) => p.id === person.id);
        return {
          ...prev,
          relationshipPeople: exists
            ? prev.relationshipPeople.map((p) => (p.id === person.id ? person : p))
            : [person, ...prev.relationshipPeople],
        };
      }),
    deleteRelationshipPerson: (id) =>
      setState((prev) => ({
        ...prev,
        relationshipPeople: prev.relationshipPeople.filter((p) => p.id !== id),
        relationshipLinks: prev.relationshipLinks.filter(
          (l) => l.sourcePersonId !== id && l.targetPersonId !== id
        ),
      })),
    saveRelationshipLink: (link) =>
      setState((prev) => ({
        ...prev,
        relationshipLinks: [link, ...prev.relationshipLinks],
      })),
    saveInteractionLog: (log) =>
      setState((prev) => ({
        ...prev,
        relationshipInteractions: [log, ...prev.relationshipInteractions],
        relationshipPeople: prev.relationshipPeople.map((p) =>
          p.id === log.personId ? { ...p, lastContactedDateString: log.dateString } : p
        ),
      })),
    saveRelationshipMilestone: (milestone) =>
      setState((prev) => ({
        ...prev,
        relationshipMilestones: [milestone, ...prev.relationshipMilestones],
      })),
    saveExternalContact: (contact) =>
      setState((prev) => {
        const exists = prev.externalContacts.some((c) => c.id === contact.id);
        return {
          ...prev,
          externalContacts: exists
            ? prev.externalContacts.map((c) => (c.id === contact.id ? contact : c))
            : [contact, ...prev.externalContacts],
        };
      }),
    deleteExternalContact: (id) =>
      setState((prev) => ({
        ...prev,
        externalContacts: prev.externalContacts.filter((c) => c.id !== id),
      })),
    quickLogCheckIn: (targetId, isExternal) => {
      const today = todayIsoDate();
      setState((prev) => {
        if (isExternal) {
          return {
            ...prev,
            externalContacts: prev.externalContacts.map((c) =>
              c.id === targetId ? { ...c, lastContactedDateString: today } : c
            ),
          };
        }
        const person = prev.relationshipPeople.find((p) => p.id === targetId);
        return {
          ...prev,
          relationshipPeople: prev.relationshipPeople.map((p) =>
            p.id === targetId ? { ...p, lastContactedDateString: today } : p
          ),
          relationshipInteractions: person
            ? [
                {
                  id: `int_${Math.random().toString(36).slice(2, 9)}`,
                  personId: person.id,
                  personName: person.displayName,
                  channel: 'CALL',
                  summary: `Quick warm check-in logged by ${activeMember.name}`,
                  dateString: today,
                  moodNote: 'Connected',
                  isPrivate: false,
                },
                ...prev.relationshipInteractions,
              ]
            : prev.relationshipInteractions,
        };
      });
      showBanner('Logged check-in today');
    },
    autoBalanceGifts: () => {
      setState((prev) => {
        const balanced = autoBalanceGiftShares(
          prev.relationshipPeople,
          prev.externalContacts
        );
        return {
          ...prev,
          relationshipPeople: balanced.people,
          externalContacts: balanced.contacts,
        };
      });
      showBanner('Auto-balanced gift budget shares to 100%');
    },
    splitGiftsEqually: () => {
      setState((prev) => {
        const split = splitGiftSharesEqually(
          prev.relationshipPeople,
          prev.externalContacts
        );
        return {
          ...prev,
          relationshipPeople: split.people,
          externalContacts: split.contacts,
        };
      });
      showBanner('Split gift budget equally among eligible recipients');
    },

    // Suite & Admin
    saveMaintenanceTask: (task) =>
      setState((prev) => {
        const exists = prev.maintenanceTasks.some((t) => t.id === task.id);
        return {
          ...prev,
          maintenanceTasks: exists
            ? prev.maintenanceTasks.map((t) => (t.id === task.id ? task : t))
            : [task, ...prev.maintenanceTasks],
        };
      }),
    completeMaintenanceTask: (id) => {
      setState((prev) => ({
        ...prev,
        maintenanceTasks: prev.maintenanceTasks.map((t) =>
          t.id === id
            ? { ...t, status: 'COMPLETED', lastCompletedDateString: todayIsoDate() }
            : t
        ),
      }));
      showBanner('Home maintenance task marked completed');
    },
    saveServiceLog: (log) =>
      setState((prev) => ({
        ...prev,
        serviceLogs: [log, ...prev.serviceLogs],
      })),
    saveHouseholdNote: (note) =>
      setState((prev) => {
        const exists = prev.householdNotes.some((n) => n.id === note.id);
        return {
          ...prev,
          householdNotes: exists
            ? prev.householdNotes.map((n) => (n.id === note.id ? note : n))
            : [note, ...prev.householdNotes],
        };
      }),
    toggleHouseholdNoteCompleted: (id) =>
      setState((prev) => ({
        ...prev,
        householdNotes: prev.householdNotes.map((n) =>
          n.id === id ? { ...n, completed: !n.completed } : n
        ),
      })),
    toggleHouseholdNotePinned: (id) =>
      setState((prev) => ({
        ...prev,
        householdNotes: prev.householdNotes.map((n) =>
          n.id === id ? { ...n, pinned: !n.pinned } : n
        ),
      })),
    deleteHouseholdNote: (id) =>
      setState((prev) => ({
        ...prev,
        householdNotes: prev.householdNotes.filter((n) => n.id !== id),
      })),
    saveCalendarEvent: (ev) =>
      setState((prev) => {
        const exists = prev.calendarEvents.some((e) => e.id === ev.id);
        return {
          ...prev,
          calendarEvents: exists
            ? prev.calendarEvents.map((e) => (e.id === ev.id ? ev : e))
            : [...prev.calendarEvents, ev],
        };
      }),
    deleteCalendarEvent: (id) =>
      setState((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
      })),
    saveWishlistItem: (item) =>
      setState((prev) => {
        const exists = prev.wishlistItems.some((w) => w.id === item.id);
        return {
          ...prev,
          wishlistItems: exists
            ? prev.wishlistItems.map((w) => (w.id === item.id ? item : w))
            : [item, ...prev.wishlistItems],
        };
      }),
    toggleWishlistPurchased: (id) =>
      setState((prev) => ({
        ...prev,
        wishlistItems: prev.wishlistItems.map((w) =>
          w.id === id ? { ...w, purchased: !w.purchased } : w
        ),
      })),
    deleteWishlistItem: (id) =>
      setState((prev) => ({
        ...prev,
        wishlistItems: prev.wishlistItems.filter((w) => w.id !== id),
      })),
    saveFamilyMember: (member) =>
      setState((prev) => {
        const exists = prev.members.some((m) => m.id === member.id);
        return {
          ...prev,
          members: exists
            ? prev.members.map((m) => (m.id === member.id ? member : m))
            : [...prev.members, member],
        };
      }),
    deleteFamilyMember: (id) =>
      setState((prev) => {
        if (prev.members.length <= 1) return prev;
        const remaining = prev.members.filter((m) => m.id !== id);
        return {
          ...prev,
          members: remaining,
          activeMemberId:
            prev.activeMemberId === id ? remaining[0].id : prev.activeMemberId,
        };
      }),
    giftBudgetPlan,
    upcomingRelationshipDates,
    overdueCheckIns,
    exportFullBackupJson: () => JSON.stringify(state, null, 2),
    importFullBackupJson: (jsonText) => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<PersistedFamilyOSState>;
        if (!parsed.members || !parsed.recipes) return false;
        setState((prev) => ({ ...prev, ...parsed }));
        showBanner('Restored household data from backup file');
        return true;
      } catch {
        showBanner('Invalid backup JSON format');
        return false;
      }
    },
    restoreStarterSeedData: () => {
      setState(buildInitialPersistedState());
      showBanner('Restored starter FamilyOS household data');
    },
    resetSpaceData: (space) => {
      setState((prev) => {
        if (space === 'KITCHEN') {
          return {
            ...prev,
            recipes: [],
            inventory: [],
            plannedMeals: [],
            groceryItems: [],
            wasteRecords: [],
            auditLogs: appendAudit(prev, 'Reset Kitchen Workspace', 'Kitchen', 'Cleared kitchen data cleanly.'),
          };
        }
        if (space === 'CHORES') {
          return {
            ...prev,
            chores: [],
            choreSupplies: [],
            choreLogs: [],
            auditLogs: appendAudit(prev, 'Reset Chores Workspace', 'Chores', 'Cleared chores and supplies.'),
          };
        }
        if (space === 'WARDROBE') {
          return {
            ...prev,
            wardrobeItems: [],
            outfitPlans: [],
            wardrobeCapsules: [],
            auditLogs: appendAudit(prev, 'Reset Wardrobe Workspace', 'Wardrobe', 'Cleared closet and outfits.'),
          };
        }
        if (space === 'BODY_CARE') {
          return {
            ...prev,
            bodyCareRoutines: [],
            bodyCareProducts: [],
            bodyCareLogs: [],
            auditLogs: appendAudit(prev, 'Reset Body Care Workspace', 'Body Care', 'Cleared routines and shelf.'),
          };
        }
        if (space === 'LIBRARY_GROWTH') {
          return {
            ...prev,
            libraryBooks: [],
            studyAreas: [],
            growthGoals: [],
            studySessions: [],
            studyNotes: [],
            auditLogs: appendAudit(prev, 'Reset Library & Growth Workspace', 'Library & Growth', 'Cleared library and study goals.'),
          };
        }
        const blank = buildInitialPersistedState();
        return {
          ...blank,
          recipes: [],
          inventory: [],
          plannedMeals: [],
          groceryItems: [],
          chores: [],
          choreSupplies: [],
          wardrobeItems: [],
          outfitPlans: [],
          bodyCareRoutines: [],
          bodyCareProducts: [],
          libraryBooks: [],
          growthGoals: [],
          relationshipPeople: [],
          externalContacts: [],
          wishlistItems: [],
          auditLogs: appendAudit(prev, 'Clean Slate Household Reset', 'All Spaces', 'Cleared all household items cleanly.'),
        };
      });
      showBanner(
        space === 'ALL' ? 'Completed Clean-Slate Reset' : `Cleared ${space} workspace`
      );
    },
  };

  return <FamilyOSContext.Provider value={value}>{children}</FamilyOSContext.Provider>;
};

export function useFamilyOS() {
  const ctx = useContext(FamilyOSContext);
  if (!ctx) throw new Error('useFamilyOS must be used inside FamilyOSProvider');
  return ctx;
}
