import type {
  ChoreActivityLog,
  FocusPreset,
  LibraryBook,
  PersonalGrowthGoal,
  StudyArea,
  StudySessionLog,
} from '../types';
import { currentEpochDay, todayIsoDate } from './unitConverter';

export const FOCUS_PRESETS: Record<
  FocusPreset,
  { label: string; durationMinutes: number; rewardPoints: number }
> = {
  POMODORO_25: { label: '25m Pomodoro', durationMinutes: 25, rewardPoints: 15 },
  DEEP_WORK_50: { label: '50m Deep Work', durationMinutes: 50, rewardPoints: 30 },
  READING_20: { label: '20m Reading Block', durationMinutes: 20, rewardPoints: 12 },
  QUICK_15: { label: '15m Quick Review', durationMinutes: 15, rewardPoints: 10 },
};

export function findOverdueLentBooks(
  books: LibraryBook[],
  todayEpoch = currentEpochDay()
): LibraryBook[] {
  return books.filter(
    (b) =>
      b.borrowerName.trim().length > 0 &&
      b.dueDateEpochDay != null &&
      b.dueDateEpochDay < todayEpoch
  );
}

export function completeFocusSession(params: {
  memberId: string;
  memberName: string;
  preset: FocusPreset;
  customDurationMinutes?: number;
  sessionTitle: string;
  pagesRead?: number;
  focusRating?: number;
  takeawayNote?: string;
  isPrivate?: boolean;
  studyArea?: StudyArea;
  linkedBook?: LibraryBook;
  linkedGoal?: PersonalGrowthGoal;
}): {
  sessionLog: StudySessionLog;
  updatedBook?: LibraryBook;
  updatedGoal?: PersonalGrowthGoal;
  pointsLedgerEntry: ChoreActivityLog;
} {
  const cfg = FOCUS_PRESETS[params.preset];
  const duration = Math.max(5, Math.min(240, params.customDurationMinutes || cfg.durationMinutes));
  const safePages = Math.max(0, params.pagesRead || 0);
  const pageBonus = safePages >= 20 ? 5 : safePages >= 10 ? 2 : 0;
  const totalPoints = Math.min(60, cfg.rewardPoints + pageBonus);
  const todayEpoch = currentEpochDay();
  const now = Date.now();
  const title =
    params.sessionTitle.trim() ||
    (params.linkedBook
      ? `Reading: ${params.linkedBook.title}`
      : params.linkedGoal
      ? `Focus: ${params.linkedGoal.title}`
      : cfg.label);

  const sessionLog: StudySessionLog = {
    id: `session_${Math.random().toString(36).slice(2, 9)}`,
    memberId: params.memberId,
    studyAreaId: params.studyArea?.id || '',
    bookId: params.linkedBook?.id || '',
    growthGoalId: params.linkedGoal?.id || '',
    title,
    durationMinutes: duration,
    pagesRead: safePages,
    focusRating: params.focusRating || 5,
    pointsAwarded: totalPoints,
    sessionEpochDay: todayEpoch,
    startTimeLabel: new Date().toTimeString().slice(0, 5),
    takeawayNote: (params.takeawayNote || '').trim(),
    isPrivate: Boolean(params.isPrivate),
    updatedAtEpochMillis: now,
  };

  let updatedBook: LibraryBook | undefined;
  if (params.linkedBook && safePages > 0) {
    const nextPage = Math.min(
      params.linkedBook.totalPages,
      params.linkedBook.currentPage + safePages
    );
    updatedBook = {
      ...params.linkedBook,
      currentPage: nextPage,
      readingStatus:
        nextPage >= params.linkedBook.totalPages
          ? 'COMPLETED'
          : params.linkedBook.readingStatus === 'TO_READ'
          ? 'READING'
          : params.linkedBook.readingStatus,
      updatedAtEpochMillis: now,
    };
  }

  let updatedGoal: PersonalGrowthGoal | undefined;
  if (params.linkedGoal) {
    const alreadyToday = params.linkedGoal.lastCompletedEpochDay === todayEpoch;
    updatedGoal = {
      ...params.linkedGoal,
      loggedMinutesThisWeek: params.linkedGoal.loggedMinutesThisWeek + duration,
      totalLoggedMinutes: params.linkedGoal.totalLoggedMinutes + duration,
      streakDays: alreadyToday
        ? Math.max(1, params.linkedGoal.streakDays)
        : params.linkedGoal.streakDays + 1,
      lastCompletedEpochDay: todayEpoch,
      updatedAtEpochMillis: now,
    };
  }

  const pointsLedgerEntry: ChoreActivityLog = {
    id: `log_study_${Math.random().toString(36).slice(2, 9)}`,
    choreId: sessionLog.id,
    rewardId: '',
    memberId: params.memberId,
    memberName: params.memberName || 'Family Member',
    entryType: 'BONUS_POINTS',
    title: `Study Milestone: ${title} (${duration}m)`,
    pointsDelta: totalPoints,
    dateString: todayIsoDate(),
    timestampMillis: now,
    approvedByName: 'Library & Growth Mentor',
  };

  return { sessionLog, updatedBook, updatedGoal, pointsLedgerEntry };
}
