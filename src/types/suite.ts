import type { SpaceWorkspace } from './core';

// Relationships, Calendar, Home Maintenance, Notes, Wishlists, Governance, Alerts, Print Center

export type RelationshipCategory =
  | 'IMMEDIATE_FAMILY'
  | 'EXTENDED_FAMILY'
  | 'CLOSE_FRIEND'
  | 'CARE_SERVICE'
  | 'WORK_COMMUNITY'
  | 'NEIGHBOR';

export type KinshipLinkType =
  | 'PARENT_CHILD'
  | 'SPOUSE_PARTNER'
  | 'SIBLING'
  | 'FRIEND_MENTOR';

export type LoveLanguage =
  | 'WORDS'
  | 'TIME'
  | 'GIFTS'
  | 'ACTS_OF_SERVICE'
  | 'PHYSICAL_TOUCH';

export type CareChannel = 'CALL' | 'WHATSAPP' | 'EMAIL' | 'INSTAGRAM' | 'IN_PERSON';
export type InteractionChannel = 'CALL' | 'MESSAGE' | 'VISIT' | 'GIFT' | 'VIDEO_CALL' | 'EMAIL';

export type MilestoneType =
  | 'BIRTHDAY'
  | 'ANNIVERSARY'
  | 'GRADUATION'
  | 'MEMORIAL'
  | 'FAMILY_TRADITION'
  | 'CHECK_IN';

export interface RelationshipPerson {
  id: string;
  displayName: string;
  relationshipRole: string;
  category: RelationshipCategory;
  phoneNumber: string;
  email: string;
  instagramHandle: string;
  birthdayDateString: string; // YYYY-MM-DD or --MM-DD
  anniversaryDateString: string;
  loveLanguage: LoveLanguage;
  preferredCareChannel: CareChannel;
  checkInCadenceDays: number;
  lastContactedDateString: string;
  giftIdeas: string;
  giftEligible: boolean;
  giftBudgetPercent: number;
  notes: string;
  avatarColorHex: string;
  isFavorite: boolean;
  isPrivate: boolean;
  isDeleted?: boolean;
}

export interface RelationshipLink {
  id: string;
  sourcePersonId: string;
  targetPersonId: string;
  linkType: KinshipLinkType;
  label: string;
}

export interface RelationshipInteractionLog {
  id: string;
  personId: string;
  personName: string;
  channel: InteractionChannel;
  summary: string;
  dateString: string;
  moodNote: string;
  isPrivate: boolean;
}

export interface RelationshipMilestone {
  id: string;
  personId: string;
  personName: string;
  title: string;
  type: MilestoneType;
  dateString: string;
  recurAnnual: boolean;
  giftBudgetCents: number;
  notes: string;
  isPrivate: boolean;
}

export interface ExternalContact {
  id: string;
  fullName: string;
  organization: string;
  roleOrService: string;
  category: RelationshipCategory;
  phoneNumber: string;
  email: string;
  address: string;
  preferredChannel: CareChannel;
  tags: string[];
  isEmergencyContact: boolean;
  checkInCadenceDays: number;
  lastContactedDateString: string;
  giftEligible: boolean;
  giftBudgetPercent: number;
  notes: string;
  isPrivate: boolean;
  isDeleted?: boolean;
}

// Household Suite Models (Maintenance, Notes, Calendar Events)
export type HomeSystemCategory =
  | 'HVAC'
  | 'PLUMBING'
  | 'ELECTRICAL'
  | 'APPLIANCES'
  | 'SAFETY_ALARMS'
  | 'EXTERIOR_GARDEN'
  | 'GENERAL';

export type MaintenanceTaskStatus = 'UPCOMING' | 'DUE_SOON' | 'OVERDUE' | 'COMPLETED';
export type MaintenancePriority = 'ROUTINE' | 'IMPORTANT' | 'URGENT';

export interface MaintenanceTask {
  id: string;
  title: string;
  systemCategory: HomeSystemCategory;
  priority: MaintenancePriority;
  dueDateString: string;
  recurrenceDays: number;
  assignedMemberId: string;
  assignedMemberName: string;
  estimatedCostCents: number;
  status: MaintenanceTaskStatus;
  notes: string;
  lastCompletedDateString: string;
}

export interface MaintenanceServiceLog {
  id: string;
  taskId?: string;
  title: string;
  providerOrWorkerName: string;
  providerCompany: string;
  providerPhone: string;
  systemCategory: HomeSystemCategory;
  serviceDateString: string;
  costCents: number;
  warrantyUntilDateString: string;
  nextFollowUpDateString: string;
  notes: string;
}

export type HouseholdNoteCategory =
  | 'QUICK_REMINDER'
  | 'WORKER_CALLBACK'
  | 'SHOPPING_MEMO'
  | 'FAMILY_MESSAGE'
  | 'URGENT_FLAG';

export interface HouseholdNote {
  id: string;
  title: string;
  content: string;
  category: HouseholdNoteCategory;
  pinned: boolean;
  completed: boolean;
  dueDateString: string;
  authorMemberName: string;
  colorHex: string;
  updatedAtMillis: number;
}

export type CalendarEventCategory =
  | 'FAMILY_EVENT'
  | 'APPOINTMENT'
  | 'SCHOOL_ACTIVITY'
  | 'CELEBRATION'
  | 'TRAVEL'
  | 'REMINDER';

export interface FamilyCalendarEvent {
  id: string;
  title: string;
  category: CalendarEventCategory;
  dateString: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  locationOrNote: string;
  memberIds: string[];
  memberNamesSummary: string;
  linkedSpace?: SpaceWorkspace | null;
  reminderMinutesBefore: number;
  isCompleted: boolean;
}

// Wishlist Models
export type WishlistGoalPillar =
  | 'BEAUTY'
  | 'ORGANIZATION'
  | 'EFFICIENCY'
  | 'EFFECTIVENESS';

export type WishlistPriority = 'ESSENTIAL' | 'HIGH_IMPACT' | 'NICE_TO_HAVE';

export interface WishlistItem {
  id: string;
  space: SpaceWorkspace;
  title: string;
  categoryTag: string;
  goalPillars: WishlistGoalPillar[];
  priority: WishlistPriority;
  estimatedCostCents: number;
  notes: string;
  purchased: boolean;
  isPrivate: boolean;
  aiGenerated: boolean;
  aiRationale: string;
  ownerMemberName: string;
  updatedAtMillis: number;
}

export interface AiWishlistSuggestion {
  id: string;
  space: SpaceWorkspace;
  title: string;
  categoryTag: string;
  goalPillars: WishlistGoalPillar[];
  priority: WishlistPriority;
  estimatedCostCents: number;
  rationale: string;
  evidenceTag: string;
}

// Governance, Roles & Permissions, Branding
export type HouseholdMemberRole = 'ADMIN' | 'MEMBER' | 'CHILD' | 'GUEST';

export type GovernanceSpace =
  | 'KITCHEN'
  | 'CHORES'
  | 'WARDROBE'
  | 'BODY_CARE'
  | 'LIBRARY_GROWTH'
  | 'RELATIONSHIPS'
  | 'CALENDAR_EVENTS'
  | 'MAINTENANCE'
  | 'WISHLISTS'
  | 'BUDGET_FINANCE'
  | 'PRINT_EXPORT'
  | 'SETTINGS_ADMIN';

export interface SpacePermission {
  canView: boolean;
  canCreate: boolean;
  canCheckOff: boolean;
  canEditOrDelete: boolean;
}

export interface QuietHoursConfig {
  enabled: boolean;
  startHour: number;
  endHour: number;
  allowUrgentAlerts: boolean;
}

export interface GovernancePolicy {
  requireApprovalForChildChores: boolean;
  allowGuestsToEditRecipes: boolean;
  allowMembersToInvite: boolean;
  restrictGiftBudgetToAdmins: boolean;
  quietHours: QuietHoursConfig;
  houseRules: string[];
}

export interface AppBrandingConfig {
  customAppName: string;
  customTagline: string;
  monogramInitials: string;
  showFamilyCrestBadge: boolean;
}

export interface AdminAuditEntry {
  id: string;
  actorName: string;
  actorRole: HouseholdMemberRole;
  actionTitle: string;
  targetSpace: string;
  timestampMillis: number;
  details: string;
}

export interface ActorGovernanceContext {
  memberId: string;
  memberName: string;
  role: HouseholdMemberRole;
  isFoundingCreator: boolean;
  permissions: Record<GovernanceSpace, SpacePermission>;
}

// Notification, Email & Print Center
export interface ReminderSettings {
  enableMealReminders: boolean;
  defaultMealLeadMinutes: number;
  enableExpiringAlerts: boolean;
  expiryWarningHours: number;
  enableChoreReminders: boolean;
  enableCalendarAlerts: boolean;
  calendarEventLeadMinutes: number;
  enableRelationshipReminders: boolean;
  groceryTripDay: string;
  groceryTripTime: string;
}

export interface AppNotificationItem {
  id: string;
  title: string;
  message: string;
  space: string;
  severity: 'INFO' | 'WARNING' | 'URGENT';
  timestampMillis: number;
  isRead: boolean;
}

export type EmailTemplateType =
  | 'WEEKLY_FAMILY_BRIEFING'
  | 'TODAY_SNAPSHOT'
  | 'GROCERY_RESTOCK'
  | 'HOME_MAINTENANCE_REQUEST'
  | 'RELATIONSHIPS_CARE'
  | 'CAREGIVER_HANDOVER';

export type PrintableSheetType =
  | 'WEEKLY_MEAL_SCHEDULE'
  | 'MONTHLY_MEAL_SCHEDULE'
  | 'SHOPPING_LIST'
  | 'KITCHEN_INVENTORY'
  | 'RECIPE_BOOK_CARDS'
  | 'WEEKLY_CHORE_CHART'
  | 'BODY_CARE_RITUALS'
  | 'WARDROBE_OUTFITS_CAPSULE'
  | 'HOME_LIBRARY_CATALOG'
  | 'STUDY_GROWTH_PLANNER'
  | 'RELATIONSHIPS_DATES_CALENDAR'
  | 'GIFT_BUDGET_ALLOCATION'
  | 'EMERGENCY_EXTERNAL_CONTACTS'
  | 'FAMILY_CALENDAR_NOTES'
  | 'HOME_MAINTENANCE_CHECKLIST'
  | 'HOUSEHOLD_BUDGET_SUMMARY';

export type PaperSizeOption = 'A4' | 'US_LETTER';
export type PrintInkMode = 'COLOR' | 'INK_SAVER';

export interface PrintRenderOptions {
  paperSize: PaperSizeOption;
  inkMode: PrintInkMode;
  includePrivateNotes: boolean;
  dateWindowDays: number;
}

export interface CalendarSyncModulePreferences {
  syncFamilyEvents: boolean;
  syncPlannedMeals: boolean;
  syncRelationships: boolean;
  syncHomeMaintenance: boolean;
  syncChores: boolean;
  syncGroceryTrip: boolean;
}

export type SubScreen =
  | 'NONE'
  | 'NUTRITION'
  | 'BUDGET'
  | 'FOOD_WASTE'
  | 'AI_ASSISTANT'
  | 'FAMILY_PROFILES'
  | 'REPORTS'
  | 'COOKING_MODE'
  | 'RECIPE_DETAIL'
  | 'REMINDERS_CALENDAR'
  | 'SETTINGS'
  | 'SYNC_CENTER'
  | 'HOME_MAINTENANCE'
  | 'OUTFIT_PLANNER'
  | 'SPACE_WISHLIST'
  | 'RELATIONSHIPS'
  | 'PRINT_CENTER';

export interface LocalAccountRecord {
  id: string;
  username: string;
  displayName: string;
  email: string;
  role: HouseholdMemberRole;
  pinHash: string;
  createdAtMillis: number;
}
