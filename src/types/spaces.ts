// Chores, Wardrobe, Body Care, and Library & Growth models

export type ChoreZone =
  | 'KITCHEN'
  | 'DINING'
  | 'LIVING_ROOM'
  | 'BATHROOM'
  | 'BEDROOMS'
  | 'LAUNDRY'
  | 'OUTDOOR'
  | 'PETS'
  | 'WHOLE_HOME';

export const CHORE_ZONE_LABELS: Record<ChoreZone, string> = {
  KITCHEN: 'Kitchen',
  DINING: 'Dining',
  LIVING_ROOM: 'Living Room',
  BATHROOM: 'Bathroom',
  BEDROOMS: 'Bedrooms',
  LAUNDRY: 'Laundry',
  OUTDOOR: 'Outdoor / Yard',
  PETS: 'Pets',
  WHOLE_HOME: 'Whole Home',
};

export type ChoreRecurrence =
  | 'ONCE'
  | 'DAILY'
  | 'WEEKDAYS'
  | 'WEEKLY'
  | 'BIWEEKLY'
  | 'MONTHLY';

export type ChoreAssignmentMode =
  | 'SMART_ROTATION'
  | 'OPEN_CLAIM'
  | 'ASSIGNED_MEMBER';

export type ChoreStatus =
  | 'PENDING'
  | 'AWAITING_APPROVAL'
  | 'COMPLETED';

export type ChoreTimeBlock = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'ANYTIME';

export type ChoreSupplyCategory =
  | 'DISH_KITCHEN'
  | 'SURFACE_CLEANERS'
  | 'FLOOR_TOOLS'
  | 'BATH_SANITIZING'
  | 'LAUNDRY_CARE'
  | 'TRASH_BAGS_PAPER'
  | 'APPLIANCE_CARE'
  | 'OUTDOOR_PETS';

export type StockLevel = 'FULL' | 'HALF' | 'LOW' | 'EMPTY';

export type ChoreFileCategory =
  | 'INSTRUCTION_MANUAL'
  | 'SOP_GUIDE'
  | 'WARRANTY_PDF'
  | 'REPAIR_PHOTO';

export interface ChoreChecklistItem {
  id: string;
  label: string;
  isDone: boolean;
  isRequired: boolean;
  estimatedMinutes: number;
}

export interface ChoreAttachmentFile {
  id: string;
  title: string;
  category: ChoreFileCategory;
  fileUri?: string;
  mimeType?: string;
  applianceModel?: string;
  warrantyExpiryDate?: string;
  sopNotes?: string;
}

export interface HouseholdChore {
  id: string;
  title: string;
  description: string;
  zone: ChoreZone;
  recurrence: ChoreRecurrence;
  assignmentMode: ChoreAssignmentMode;
  assignedMemberId?: string | null;
  assignedMemberName: string;
  assignedMemberIds: string[];
  assignedMemberNames: string[];
  rotationMemberIds: string[];
  rotationIndex: number;
  points: number;
  dueDateString: string;
  dueTime: string;
  reminderEnabled: boolean;
  status: ChoreStatus;
  requiresApproval: boolean;
  requirePhotoProof?: boolean;
  proofPhotoUrl?: string;
  timeBlock: ChoreTimeBlock;
  estimatedDurationMinutes: number;
  requiredSupplyIds: string[];
  scheduledDaysOfWeek: string[];
  checklist: ChoreChecklistItem[];
  attachments: ChoreAttachmentFile[];
  linkedMealId?: string;
  isDeleted?: boolean;
  deletedAtMillis?: number;
  completedAtMillis?: number;
  completedByMemberId?: string;
  completedByMemberName?: string;
  lastUndoSnapshot?: {
    previousDueDateString: string;
    previousRotationIndex: number;
    previousAssignedMemberId?: string | null;
    previousAssignedMemberName: string;
  };
}

export interface ChoreSupplyItem {
  id: string;
  name: string;
  category: ChoreSupplyCategory;
  storageLocation: string;
  stockLevel: StockLevel;
  quantity: number;
  unit: string;
  minQuantity: number;
  estimatedCostCents: number;
  notes: string;
  updatedByMemberName: string;
}

export interface ChoreReward {
  id: string;
  title: string;
  description: string;
  pointCost: number;
  iconKey: string;
  isAvailable: boolean;
  createdByName: string;
}

export type ChoreLogEntryType =
  | 'CHORE_COMPLETED'
  | 'CHORE_APPROVED'
  | 'CHORE_CLAIMED'
  | 'REWARD_REDEEMED'
  | 'SUPPLY_RESTOCKED'
  | 'BONUS_POINTS';

export interface ChoreActivityLog {
  id: string;
  choreId: string;
  rewardId: string;
  memberId: string;
  memberName: string;
  entryType: ChoreLogEntryType;
  title: string;
  pointsDelta: number;
  dateString: string;
  timestampMillis: number;
  approvedByName?: string;
}

export interface MemberChoreStats {
  memberId: string;
  memberName: string;
  pointsBalance: number;
  completedCount: number;
  completedTodayCount: number;
  streakDays: number;
}

export interface ChoreTemplate {
  title: string;
  description: string;
  zone: ChoreZone;
  recurrence: ChoreRecurrence;
  assignmentMode: ChoreAssignmentMode;
  points: number;
  dueTime: string;
  requiresApproval: boolean;
  timeBlock: ChoreTimeBlock;
  estimatedDurationMinutes: number;
  requiredSupplyIds: string[];
  requirePhotoProof?: boolean;
  checklist: ChoreChecklistItem[];
  scheduledDaysOfWeek?: string[];
}

// Wardrobe Models
export type WardrobeCategory =
  | 'TOPS'
  | 'BOTTOMS'
  | 'DRESSES_SUITS'
  | 'OUTERWEAR'
  | 'CAPS'
  | 'SCARFS'
  | 'SHOES'
  | 'ACTIVEWEAR'
  | 'ACCESSORIES'
  | 'SLEEPWEAR';

export type OutfitSlotRole =
  | 'HEAD_CAP'
  | 'NECK_SCARF'
  | 'UPPER_TOP'
  | 'OUTER_LAYER'
  | 'FULL_DRESS'
  | 'LOWER_PANTS'
  | 'FEET_SHOES'
  | 'ACCENT_ACCESSORY';

export type WardrobeSeason = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER' | 'ALL_SEASON';
export type GarmentStatus = 'CLEAN' | 'WORN_READY' | 'IN_WASH' | 'DRY_CLEANING' | 'NEEDS_REPAIR' | 'STORED_SEASONAL';
export type OutfitCanvasMode = 'HEAD_TO_TOE_SLOTS' | 'FREEFORM_COLLAGE';

export interface OutfitCanvasPlacement {
  itemId: string;
  slotRole: OutfitSlotRole;
  normalizedX: number;
  normalizedY: number;
  scale: number;
  rotationDegrees: number;
  zIndex: number;
}

export interface WardrobeItem {
  id: string;
  name: string;
  category: WardrobeCategory;
  season: WardrobeSeason;
  color: string;
  colorHex: string;
  sizeLabel: string;
  brand: string;
  storageLocation: string;
  ownerMemberId: string;
  ownerMemberName: string;
  status: GarmentStatus;
  wearsSinceWash: number;
  maxWearsBeforeWash: number;
  totalWearsCount: number;
  fabricCareNotes: string;
  imageUri?: string;
  isFavorite: boolean;
  isPrivate: boolean;
}

export interface OutfitPlan {
  id: string;
  dateString: string;
  memberId: string;
  memberName: string;
  title: string;
  occasion: string;
  weatherTag: string;
  itemIds: string[];
  notes: string;
  season: WardrobeSeason;
  canvasMode: OutfitCanvasMode;
  canvasPlacements: OutfitCanvasPlacement[];
  colorHarmonyNote: string;
  aiStylistRationale: string;
  isPrivate?: boolean;
}

export interface PackingChecklistEntry {
  id: string;
  label: string;
  category: string;
  isPacked: boolean;
  wardrobeItemId?: string;
}

export interface WardrobeCapsule {
  id: string;
  title: string;
  season: WardrobeSeason;
  destination: string;
  itemIds: string[];
  checklist: PackingChecklistEntry[];
  isPrivate?: boolean;
}

// Body Care Models
export type BodyCarePeriod = 'MORNING' | 'EVENING' | 'WEEKLY' | 'AS_NEEDED';
export type BodyCareCategory = 'FACE' | 'BODY' | 'HAIR' | 'ORAL' | 'NAILS' | 'WELLNESS';

export interface BodyCareRoutineStep {
  id: string;
  title: string;
  productId?: string;
  waitSeconds?: number;
  note?: string;
}

export interface BodyCareRoutine {
  id: string;
  title: string;
  period: BodyCarePeriod;
  category: BodyCareCategory;
  ownerMemberId: string;
  ownerMemberName: string;
  steps: string[];
  structuredSteps?: BodyCareRoutineStep[];
  scheduledDaysOfWeek: string[];
  reminderTime: string;
  estimatedMinutes: number;
  streakDays: number;
  lastCompletedDateString: string;
  notes: string;
  isPrivate: boolean;
}

export type ProductExpiryState = 'FRESH' | 'EXPIRING_SOON' | 'EXPIRED';

export interface BodyCareProduct {
  id: string;
  name: string;
  brand: string;
  category: BodyCareCategory;
  ownerMemberId: string;
  ownerMemberName: string;
  storageLocation: string;
  stockLevel: StockLevel;
  openedDateString: string;
  paoMonths: number;
  expiryDateString: string;
  activeIngredients: string;
  estimatedCostCents: number;
  notes: string;
  isPrivate: boolean;
}

export interface BodyCareLog {
  id: string;
  routineId: string;
  routineTitle: string;
  memberId: string;
  memberName: string;
  dateString: string;
  timestampMillis: number;
  pointsAwarded: number;
}

// Library & Growth Models
export type BookCategory =
  | 'FICTION'
  | 'PERSONAL_GROWTH'
  | 'SCIENCE_TECH'
  | 'HISTORY_BIOGRAPHY'
  | 'PARENTING_FAMILY'
  | 'KIDS_YOUTH'
  | 'COOKING_HOME'
  | 'ACADEMIC_REFERENCE';

export type ReadingStatus = 'TO_READ' | 'READING' | 'COMPLETED' | 'PAUSED';
export type StudyAreaType =
  | 'HOME_OFFICE'
  | 'READING_NOOK'
  | 'KIDS_STUDY_DESK'
  | 'CRAFT_TABLE'
  | 'DIGITAL_CORNER';
export type StudyAreaStatus = 'AVAILABLE' | 'IN_FOCUS_SESSION' | 'NEEDS_TIDY';
export type GrowthPillar =
  | 'INTELLECTUAL'
  | 'CAREER_SKILLS'
  | 'CREATIVE_ARTS'
  | 'WELLNESS_MINDSET'
  | 'FAMILY_LEADERSHIP'
  | 'ACADEMIC_MASTERY';
export type GrowthGoalStatus = 'ACTIVE' | 'COMPLETED' | 'PAUSED';
export type FocusPreset = 'POMODORO_25' | 'DEEP_WORK_50' | 'READING_20' | 'QUICK_15';

export interface LibraryBook {
  id: string;
  title: string;
  author: string;
  category: BookCategory;
  shelfLocation: string;
  ownerMemberId: string;
  currentReaderMemberId: string;
  readingStatus: ReadingStatus;
  totalPages: number;
  currentPage: number;
  rating: number;
  keyTakeaways: string;
  borrowerName: string;
  borrowedDateEpochDay?: number | null;
  dueDateEpochDay?: number | null;
  isPrivate: boolean;
  createdByUid?: string;
  visibleToUids?: string[];
  updatedAtEpochMillis?: number;
}

export interface StudyAreaChecklistItem {
  id: string;
  label: string;
  isChecked: boolean;
}

export interface StudyArea {
  id: string;
  name: string;
  environmentType: StudyAreaType;
  roomZone: string;
  lightingProfile: string;
  ergonomicSetupNotes: string;
  quietHoursSchedule: string;
  status: StudyAreaStatus;
  assignedMemberId: string;
  currentSessionTopic: string;
  equipmentChecklist: StudyAreaChecklistItem[];
  updatedAtEpochMillis?: number;
}

export interface GrowthMilestoneStep {
  id: string;
  title: string;
  isCompleted: boolean;
  completedAtEpochDay?: number | null;
}

export interface PersonalGrowthGoal {
  id: string;
  memberId: string;
  title: string;
  pillar: GrowthPillar;
  targetDescription: string;
  weeklyTargetMinutes: number;
  loggedMinutesThisWeek: number;
  totalLoggedMinutes: number;
  streakDays: number;
  lastCompletedEpochDay?: number | null;
  linkedBookId: string;
  linkedStudyAreaId: string;
  status: GrowthGoalStatus;
  milestones: GrowthMilestoneStep[];
  isPrivate: boolean;
  createdByUid?: string;
  visibleToUids?: string[];
  updatedAtEpochMillis?: number;
}

export interface StudySessionLog {
  id: string;
  memberId: string;
  studyAreaId: string;
  bookId: string;
  growthGoalId: string;
  title: string;
  durationMinutes: number;
  pagesRead: number;
  focusRating: number;
  pointsAwarded: number;
  sessionEpochDay: number;
  startTimeLabel: string;
  takeawayNote: string;
  isPrivate: boolean;
  createdByUid?: string;
  visibleToUids?: string[];
  updatedAtEpochMillis?: number;
}

export interface StudyReflectionNote {
  id: string;
  memberId: string;
  bookId: string;
  growthGoalId: string;
  title: string;
  content: string;
  tags: string[];
  createdAtEpochDay: number;
  isPrivate: boolean;
  createdByUid?: string;
  visibleToUids?: string[];
  updatedAtEpochMillis?: number;
}

export interface AiLibraryBookRecommendation {
  recommendedTitle: string;
  author: string;
  category: BookCategory;
  targetMemberName: string;
  whyItFits: string;
  suggestedStudyAreaName: string;
  dailyReadingHabitMinutes: number;
  keySkillUnlocked: string;
}

export interface AiPersonalStudyPlan {
  planTitle: string;
  focusPillar: GrowthPillar;
  weeklyTargetMinutes: number;
  recommendedStudyArea: string;
  dailyHabitPrompt: string;
  suggestedBookTitle: string;
  milestones: string[];
  reflectionQuestion: string;
  mentorEncouragement: string;
}
