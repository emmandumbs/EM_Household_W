import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { SpaceWishlistView } from './SpaceWishlistScreen';
import { FOCUS_PRESETS, findOverdueLentBooks } from '../engines/libraryGrowthEngine';
import { runAiLibraryBooks, runAiStudyPlan } from '../engines/aiClients';
import { currentEpochDay } from '../engines/unitConverter';
import type {
  AiLibraryBookRecommendation,
  AiPersonalStudyPlan,
  BookCategory,
  FocusPreset,
  GrowthPillar,
  StudyAreaType,
} from '../types';

export const LibraryGrowthWorkspace: React.FC = () => {
  const {
    state,
    spaceTabs,
    activeMember,
    saveLibraryBook,
    updateBookPages,
    lendBookAction,
    returnLentBookAction,
    saveStudyArea,
    toggleStudyAreaCheckItem,
    saveGrowthGoal,
    toggleGoalMilestoneAction,
    completeStudySessionAction,
    saveStudyNote,
    showBanner,
  } = useFamilyOS();

  const activeTab = spaceTabs.LIBRARY_GROWTH;
  const todayEpoch = currentEpochDay();
  const overdueBooks = useMemo(
    () => findOverdueLentBooks(state.libraryBooks, todayEpoch),
    [state.libraryBooks, todayEpoch]
  );

  // Add Book Form
  const [showAddBook, setShowAddBook] = useState(false);
  const [bTitle, setBTitle] = useState('');
  const [bAuthor, setBAuthor] = useState('');
  const [bCategory, setBCategory] = useState<BookCategory>('PERSONAL_GROWTH');
  const [bPages, setBPages] = useState('280');
  const [bShelf, setBShelf] = useState('Living Room Built-In');
  const [lendBookId, setLendBookId] = useState<string | null>(null);
  const [borrowerInput, setBorrowerInput] = useState('');
  const [lendDays, setLendDays] = useState('14');

  // Study Focus Timer
  const [focusPreset, setFocusPreset] = useState<FocusPreset>('POMODORO_25');
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_PRESETS.POMODORO_25.durationMinutes * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [sessionTitle, setSessionTitle] = useState('');
  const [selectedAreaId, setSelectedAreaId] = useState(state.studyAreas[0]?.id || '');
  const [selectedBookId, setSelectedBookId] = useState(state.libraryBooks[0]?.id || '');
  const [selectedGoalId, setSelectedGoalId] = useState(state.growthGoals[0]?.id || '');
  const [pagesReadInput, setPagesReadInput] = useState('12');
  const [takeawayInput, setTakeawayInput] = useState('');

  // Study Area Form
  const [showAddArea, setShowAddArea] = useState(false);
  const [areaName, setAreaName] = useState('');
  const [areaType, setAreaType] = useState<StudyAreaType>('READING_NOOK');
  const [areaRoom, setAreaRoom] = useState('Sunroom');

  // Goal Form
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [gTitle, setGTitle] = useState('');
  const [gPillar, setGPillar] = useState<GrowthPillar>('INTELLECTUAL');
  const [gTargetMin, setGTargetMin] = useState('120');

  // Notes & AI Mentor
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [aiInterest, setAiInterest] = useState('');
  const [isFetchingBooks, setIsFetchingBooks] = useState(false);
  const [bookRecs, setBookRecs] = useState<AiLibraryBookRecommendation[]>([]);
  const [planTopic, setPlanTopic] = useState('');
  const [planPillar, setPlanPillar] = useState<GrowthPillar>('INTELLECTUAL');
  const [isBuildingPlan, setIsBuildingPlan] = useState(false);
  const [studyPlan, setStudyPlan] = useState<AiPersonalStudyPlan | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const selectPreset = (preset: FocusPreset) => {
    setTimerRunning(false);
    setFocusPreset(preset);
    setSecondsLeft(FOCUS_PRESETS[preset].durationMinutes * 60);
  };

  const formattedClock = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60
  ).padStart(2, '0')}`;

  const handleCompleteFocusSession = () => {
    setTimerRunning(false);
    completeStudySessionAction({
      preset: focusPreset,
      durationMinutes: FOCUS_PRESETS[focusPreset].durationMinutes,
      title: sessionTitle,
      pagesRead: Math.max(0, parseInt(pagesReadInput, 10) || 0),
      takeawayNote: takeawayInput,
      studyAreaId: selectedAreaId,
      bookId: selectedBookId,
      goalId: selectedGoalId,
      isPrivate: false,
    });
    setSessionTitle('');
    setTakeawayInput('');
    setSecondsLeft(FOCUS_PRESETS[focusPreset].durationMinutes * 60);
  };

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    saveLibraryBook({
      id: `book_${Math.random().toString(36).slice(2, 9)}`,
      title: bTitle.trim(),
      author: bAuthor.trim() || 'Unknown Author',
      category: bCategory,
      shelfLocation: bShelf.trim() || 'Home Shelf',
      ownerMemberId: activeMember.id,
      currentReaderMemberId: activeMember.id,
      readingStatus: 'TO_READ',
      totalPages: Math.max(10, parseInt(bPages, 10) || 250),
      currentPage: 0,
      rating: 0,
      keyTakeaways: '',
      borrowerName: '',
      isPrivate: false,
    });
    setBTitle('');
    setBAuthor('');
    setShowAddBook(false);
    showBanner(`Added "${bTitle.trim()}" to Home Library`);
  };

  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!areaName.trim()) return;
    saveStudyArea({
      id: `area_${Math.random().toString(36).slice(2, 9)}`,
      name: areaName.trim(),
      environmentType: areaType,
      roomZone: areaRoom.trim() || 'Main Floor',
      lightingProfile: 'Warm Reading Light',
      ergonomicSetupNotes: 'Clean desk, water carafe, timer ready.',
      quietHoursSchedule: '19:00 - 21:00',
      status: 'AVAILABLE',
      assignedMemberId: activeMember.id,
      currentSessionTopic: '',
      equipmentChecklist: [
        { id: `eq_${Date.now()}_1`, label: 'Clear desk surface & charge lamp', isChecked: false },
        { id: `eq_${Date.now()}_2`, label: 'Silence non-urgent notifications', isChecked: false },
      ],
    });
    setAreaName('');
    setShowAddArea(false);
    showBanner(`Created study zone "${areaName.trim()}"`);
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim()) return;
    saveGrowthGoal({
      id: `goal_${Math.random().toString(36).slice(2, 9)}`,
      memberId: activeMember.id,
      title: gTitle.trim(),
      pillar: gPillar,
      targetDescription: 'Consistent weekly practice & reflection',
      weeklyTargetMinutes: Math.max(15, parseInt(gTargetMin, 10) || 120),
      loggedMinutesThisWeek: 0,
      totalLoggedMinutes: 0,
      streakDays: 0,
      linkedBookId: state.libraryBooks[0]?.id || '',
      linkedStudyAreaId: state.studyAreas[0]?.id || '',
      status: 'ACTIVE',
      milestones: [
        { id: `ms_${Date.now()}_1`, title: 'Complete initial 3 focus sessions', isCompleted: false },
        { id: `ms_${Date.now()}_2`, title: 'Write synthesis reflection note', isCompleted: false },
      ],
      isPrivate: false,
    });
    setGTitle('');
    setShowAddGoal(false);
    showBanner(`Added goal "${gTitle.trim()}"`);
  };

  const handleFetchAiBooks = async () => {
    setIsFetchingBooks(true);
    try {
      const recs = await runAiLibraryBooks({
        householdName: state.householdName,
        activeMemberName: activeMember.name,
        focusInterest: aiInterest,
        books: state.libraryBooks,
        studyAreas: state.studyAreas,
        goals: state.growthGoals,
      });
      setBookRecs(recs);
    } finally {
      setIsFetchingBooks(false);
    }
  };

  const handleBuildStudyPlan = async () => {
    setIsBuildingPlan(true);
    try {
      const res = await runAiStudyPlan({
        memberName: activeMember.name,
        pillar: planPillar,
        topic: planTopic,
        books: state.libraryBooks,
        studyAreas: state.studyAreas,
      });
      setStudyPlan(res);
    } finally {
      setIsBuildingPlan(false);
    }
  };

  return (
    <div className="space-y-6">
      {activeTab === 0 && (
        <div className="space-y-5">
          <div className="sanctuary-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif-display text-2xl font-bold">Home Library & Lending</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {state.libraryBooks.length} cataloged books • Track reading progress and borrowed copies.
              </p>
            </div>
            <button
              onClick={() => setShowAddBook((v) => !v)}
              className="px-4 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Catalog Book
            </button>
          </div>

          {overdueBooks.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center gap-3 text-xs">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                <strong>{overdueBooks.length} overdue lent book(s):</strong>{' '}
                {overdueBooks.map((b) => `${b.title} (${b.borrowerName})`).join(', ')}
              </span>
            </div>
          )}

          {showAddBook && (
            <form onSubmit={handleAddBook} className="sanctuary-card rounded-3xl p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  type="text"
                  required
                  value={bTitle}
                  onChange={(e) => setBTitle(e.target.value)}
                  placeholder="Book title"
                  className="lg:col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <input
                  type="text"
                  value={bAuthor}
                  onChange={(e) => setBAuthor(e.target.value)}
                  placeholder="Author"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <select
                  value={bCategory}
                  onChange={(e) => setBCategory(e.target.value as BookCategory)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                >
                  <option value="PERSONAL_GROWTH">Personal Growth</option>
                  <option value="FICTION">Fiction</option>
                  <option value="SCIENCE_TECH">Science & Tech</option>
                  <option value="HISTORY_BIOGRAPHY">History & Bio</option>
                  <option value="PARENTING_FAMILY">Parenting</option>
                  <option value="KIDS_YOUTH">Kids & Youth</option>
                  <option value="COOKING_HOME">Cooking & Home</option>
                  <option value="ACADEMIC_REFERENCE">Reference</option>
                </select>
                <input
                  type="number"
                  min="10"
                  value={bPages}
                  onChange={(e) => setBPages(e.target.value)}
                  placeholder="Total pages"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
              </div>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={bShelf}
                  onChange={(e) => setBShelf(e.target.value)}
                  placeholder="Shelf location"
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                >
                  Save Book
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.libraryBooks.map((book) => {
              const pct = Math.min(
                100,
                Math.round((book.currentPage / Math.max(1, book.totalPages)) * 100)
              );
              const isOverdue = overdueBooks.some((o) => o.id === book.id);
              return (
                <div key={book.id} className="sanctuary-card rounded-3xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase text-[var(--accent-primary)]">
                        {book.category.replace('_', ' ')} • {book.shelfLocation}
                      </div>
                      <h3 className="font-serif-display text-lg font-bold truncate">{book.title}</h3>
                      <div className="text-xs text-[var(--text-secondary)]">by {book.author}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-[var(--bg-surface-variant)] text-[10px] font-bold shrink-0">
                      {book.readingStatus.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">
                        Page {book.currentPage} of {book.totalPages}
                      </span>
                      <span className="font-bold tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-surface-variant)] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-[var(--accent-primary)] rounded-full transition-all"
                      />
                    </div>
                  </div>

                  {book.borrowerName && (
                    <div
                      className={`p-2 rounded-xl text-xs flex items-center justify-between ${
                        isOverdue ? 'bg-amber-500/15 text-amber-700' : 'bg-[var(--bg-surface-variant)]'
                      }`}
                    >
                      <span>Lent to {book.borrowerName}</span>
                      <button
                        onClick={() => returnLentBookAction(book.id)}
                        className="font-semibold underline"
                      >
                        Mark Returned
                      </button>
                    </div>
                  )}

                  {lendBookId === book.id ? (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={borrowerInput}
                        onChange={(e) => setBorrowerInput(e.target.value)}
                        placeholder="Borrower name"
                        className="flex-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                      />
                      <input
                        type="number"
                        min="1"
                        value={lendDays}
                        onChange={(e) => setLendDays(e.target.value)}
                        className="w-16 px-2 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                      />
                      <button
                        onClick={() => {
                          if (!borrowerInput.trim()) return;
                          lendBookAction(
                            book.id,
                            borrowerInput.trim(),
                            todayEpoch + (parseInt(lendDays, 10) || 14)
                          );
                          setLendBookId(null);
                          setBorrowerInput('');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                      >
                        Lend
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <button
                        onClick={() => updateBookPages(book.id, 10)}
                        className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold"
                      >
                        +10 Pages
                      </button>
                      {!book.borrowerName && (
                        <button
                          onClick={() => setLendBookId(book.id)}
                          className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
                        >
                          Lend Copy
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 1 && (
        <div className="space-y-6">
          {/* Live Focus Timer */}
          <div className="sanctuary-card rounded-3xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 text-center space-y-4 p-5 rounded-2xl bg-[var(--bg-surface-variant)]">
              <div className="flex flex-wrap justify-center gap-1.5">
                {(Object.keys(FOCUS_PRESETS) as FocusPreset[]).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => selectPreset(preset)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold ${
                      focusPreset === preset
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                        : 'bg-[var(--bg-surface)]'
                    }`}
                  >
                    {FOCUS_PRESETS[preset].label}
                  </button>
                ))}
              </div>
              <div className="font-serif-display text-5xl font-bold tabular-nums tracking-tight">
                {formattedClock}
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={() => setTimerRunning((v) => !v)}
                  className="px-5 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
                >
                  {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {timerRunning ? 'Pause' : 'Start Focus'}
                </button>
                <button
                  onClick={() => selectPreset(focusPreset)}
                  className="p-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  aria-label="Reset timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                Log Focus Session (+{FOCUS_PRESETS[focusPreset].rewardPoints} pts)
              </div>
              <input
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="Focus topic or chapter..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  value={selectedAreaId}
                  onChange={(e) => setSelectedAreaId(e.target.value)}
                  className="px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                >
                  <option value="">No Study Zone</option>
                  {state.studyAreas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedBookId}
                  onChange={(e) => setSelectedBookId(e.target.value)}
                  className="px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                >
                  <option value="">No Book Linked</option>
                  {state.libraryBooks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedGoalId}
                  onChange={(e) => setSelectedGoalId(e.target.value)}
                  className="px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                >
                  <option value="">No Goal Linked</option>
                  {state.growthGoals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <input
                  type="number"
                  min="0"
                  value={pagesReadInput}
                  onChange={(e) => setPagesReadInput(e.target.value)}
                  placeholder="Pages read"
                  className="w-28 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                />
                <input
                  type="text"
                  value={takeawayInput}
                  onChange={(e) => setTakeawayInput(e.target.value)}
                  placeholder="Key takeaway note..."
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                />
                <button
                  onClick={handleCompleteFocusSession}
                  className="px-4 py-2 rounded-xl bg-[var(--accent-secondary)] text-white text-xs font-semibold"
                >
                  Log Session & Claim Points
                </button>
              </div>
            </div>
          </div>

          {/* Study Areas */}
          <div className="flex items-center justify-between">
            <h3 className="font-serif-display text-xl font-bold">Household Study Zones</h3>
            <button
              onClick={() => setShowAddArea((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Zone
            </button>
          </div>

          {showAddArea && (
            <form onSubmit={handleAddArea} className="sanctuary-card rounded-3xl p-4 flex flex-wrap gap-3">
              <input
                type="text"
                required
                value={areaName}
                onChange={(e) => setAreaName(e.target.value)}
                placeholder="Zone name (e.g., Quiet Window Nook)"
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <input
                type="text"
                value={areaRoom}
                onChange={(e) => setAreaRoom(e.target.value)}
                placeholder="Room"
                className="w-40 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <select
                value={areaType}
                onChange={(e) => setAreaType(e.target.value as StudyAreaType)}
                className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="READING_NOOK">Reading Nook</option>
                <option value="HOME_OFFICE">Home Office</option>
                <option value="KIDS_STUDY_DESK">Kids Study Desk</option>
                <option value="CRAFT_TABLE">Craft Table</option>
                <option value="DIGITAL_CORNER">Digital Corner</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Save Zone
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.studyAreas.map((area) => (
              <div key={area.id} className="sanctuary-card rounded-3xl p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[var(--accent-primary)]">
                      {area.roomZone} • {area.lightingProfile}
                    </div>
                    <h4 className="font-semibold text-base">{area.name}</h4>
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-[var(--bg-surface-variant)]">
                    Quiet: {area.quietHoursSchedule}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {area.equipmentChecklist.map((eq) => (
                    <button
                      key={eq.id}
                      onClick={() => toggleStudyAreaCheckItem(area.id, eq.id)}
                      className="w-full p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2.5 text-left text-xs"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          eq.isChecked
                            ? 'text-[var(--accent-secondary)]'
                            : 'text-[var(--text-secondary)] opacity-40'
                        }`}
                      />
                      <span className={eq.isChecked ? 'line-through text-[var(--text-secondary)]' : ''}>
                        {eq.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 2 && (
        <div className="space-y-5">
          <div className="sanctuary-card rounded-3xl p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-serif-display text-2xl font-bold">Personal Growth Goals</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Track weekly focus minutes, learning streaks, and step-by-step milestones.
              </p>
            </div>
            <button
              onClick={() => setShowAddGoal((v) => !v)}
              className="px-4 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Target className="w-4 h-4" /> New Goal
            </button>
          </div>

          {showAddGoal && (
            <form onSubmit={handleAddGoal} className="sanctuary-card rounded-3xl p-5 flex flex-wrap gap-3">
              <input
                type="text"
                required
                value={gTitle}
                onChange={(e) => setGTitle(e.target.value)}
                placeholder="Goal title"
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <select
                value={gPillar}
                onChange={(e) => setGPillar(e.target.value as GrowthPillar)}
                className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="INTELLECTUAL">Intellectual</option>
                <option value="CAREER_SKILLS">Career Skills</option>
                <option value="CREATIVE_ARTS">Creative Arts</option>
                <option value="WELLNESS_MINDSET">Wellness & Mindset</option>
                <option value="FAMILY_LEADERSHIP">Family Leadership</option>
                <option value="ACADEMIC_MASTERY">Academic Mastery</option>
              </select>
              <input
                type="number"
                min="15"
                value={gTargetMin}
                onChange={(e) => setGTargetMin(e.target.value)}
                placeholder="Weekly mins"
                className="w-28 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Save Goal
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.growthGoals.map((goal) => {
              const pct = Math.min(
                100,
                Math.round((goal.loggedMinutesThisWeek / Math.max(1, goal.weeklyTargetMinutes)) * 100)
              );
              return (
                <div key={goal.id} className="sanctuary-card rounded-3xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[var(--accent-primary)]">
                        {goal.pillar.replace('_', ' ')} • {goal.streakDays}d streak
                      </div>
                      <h3 className="font-serif-display text-lg font-bold">{goal.title}</h3>
                    </div>
                    <span className="text-xs font-bold tabular-nums px-2.5 py-1 rounded-xl bg-[var(--bg-surface-variant)]">
                      {goal.loggedMinutesThisWeek}/{goal.weeklyTargetMinutes}m
                    </span>
                  </div>

                  <div className="h-2 rounded-full bg-[var(--bg-surface-variant)] overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full bg-[var(--accent-secondary)] rounded-full transition-all"
                    />
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {goal.milestones.map((ms) => (
                      <button
                        key={ms.id}
                        onClick={() => toggleGoalMilestoneAction(goal.id, ms.id)}
                        className="w-full p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2 text-left text-xs"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            ms.isCompleted
                              ? 'text-[var(--accent-secondary)]'
                              : 'text-[var(--text-secondary)] opacity-40'
                          }`}
                        />
                        <span className={ms.isCompleted ? 'line-through text-[var(--text-secondary)]' : ''}>
                          {ms.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 3 && (
        <div className="space-y-6">
          {/* AI Book Recommender */}
          <div className="sanctuary-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-[var(--accent-primary)]" />
                <div>
                  <h3 className="font-semibold text-base">AI Library Book Recommender</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Suggests books complementary to your existing shelves and study areas.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiInterest}
                  onChange={(e) => setAiInterest(e.target.value)}
                  placeholder="Interest (e.g., culinary science, parenting)..."
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                />
                <button
                  onClick={handleFetchAiBooks}
                  disabled={isFetchingBooks}
                  className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5 shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  {isFetchingBooks ? 'Thinking...' : 'Recommend'}
                </button>
              </div>
            </div>

            {bookRecs.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                {bookRecs.map((rec, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold text-sm">{rec.recommendedTitle}</div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        by {rec.author} • {rec.dailyReadingHabitMinutes} min/day • {rec.suggestedStudyAreaName}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-1.5">{rec.whyItFits}</p>
                    </div>
                    <button
                      onClick={() => {
                        saveLibraryBook({
                          id: `book_${Math.random().toString(36).slice(2, 9)}`,
                          title: rec.recommendedTitle,
                          author: rec.author,
                          category: rec.category,
                          shelfLocation: rec.suggestedStudyAreaName || 'Reading Nook',
                          ownerMemberId: activeMember.id,
                          currentReaderMemberId: activeMember.id,
                          readingStatus: 'TO_READ',
                          totalPages: 280,
                          currentPage: 0,
                          rating: 0,
                          keyTakeaways: rec.keySkillUnlocked,
                          borrowerName: '',
                          isPrivate: false,
                        });
                        showBanner(`Added "${rec.recommendedTitle}" to Home Library`);
                      }}
                      className="w-full py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold"
                    >
                      + Add to Home Library
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Personal Study Plan Architect */}
          <div className="sanctuary-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Wand2 className="w-5 h-5 text-[var(--accent-primary)]" />
                <div>
                  <h3 className="font-semibold text-base">AI Personal Study Plan Architect</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Builds a 4-milestone habit roadmap linked to your study zones.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={planPillar}
                  onChange={(e) => setPlanPillar(e.target.value as GrowthPillar)}
                  className="px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                >
                  <option value="INTELLECTUAL">Intellectual</option>
                  <option value="CAREER_SKILLS">Career Skills</option>
                  <option value="CREATIVE_ARTS">Creative Arts</option>
                  <option value="WELLNESS_MINDSET">Wellness & Mindset</option>
                  <option value="FAMILY_LEADERSHIP">Family Leadership</option>
                </select>
                <input
                  type="text"
                  value={planTopic}
                  onChange={(e) => setPlanTopic(e.target.value)}
                  placeholder="Topic (e.g., Piano, Python)..."
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                />
                <button
                  onClick={handleBuildStudyPlan}
                  disabled={isBuildingPlan}
                  className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                >
                  {isBuildingPlan ? 'Designing...' : 'Design Plan'}
                </button>
              </div>
            </div>

            {studyPlan && (
              <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-serif-display text-lg font-bold">{studyPlan.planTitle}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {studyPlan.weeklyTargetMinutes} min/wk • {studyPlan.recommendedStudyArea} • Book:{' '}
                      {studyPlan.suggestedBookTitle}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      saveGrowthGoal({
                        id: `goal_${Math.random().toString(36).slice(2, 9)}`,
                        memberId: activeMember.id,
                        title: studyPlan.planTitle,
                        pillar: studyPlan.focusPillar,
                        targetDescription: studyPlan.dailyHabitPrompt,
                        weeklyTargetMinutes: studyPlan.weeklyTargetMinutes,
                        loggedMinutesThisWeek: 0,
                        totalLoggedMinutes: 0,
                        streakDays: 0,
                        linkedBookId: state.libraryBooks[0]?.id || '',
                        linkedStudyAreaId: state.studyAreas[0]?.id || '',
                        status: 'ACTIVE',
                        milestones: studyPlan.milestones.map((m, idx) => ({
                          id: `ms_${Date.now()}_${idx}`,
                          title: m,
                          isCompleted: false,
                        })),
                        isPrivate: false,
                      });
                      showBanner(`Saved "${studyPlan.planTitle}" to Growth Goals`);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold shrink-0"
                  >
                    + Save to Goals
                  </button>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{studyPlan.dailyHabitPrompt}</p>
                <ul className="space-y-1 text-xs list-disc pl-5">
                  {studyPlan.milestones.map((ms, i) => (
                    <li key={i}>{ms}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Reflection Notes */}
          <div className="sanctuary-card rounded-3xl p-5 space-y-4">
            <h3 className="font-semibold text-base">Study Reflection Notes ({state.studyNotes.length})</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!noteTitle.trim() || !noteContent.trim()) return;
                saveStudyNote({
                  id: `note_${Math.random().toString(36).slice(2, 9)}`,
                  memberId: activeMember.id,
                  bookId: '',
                  growthGoalId: '',
                  title: noteTitle.trim(),
                  content: noteContent.trim(),
                  tags: ['Reflection'],
                  createdAtEpochDay: todayEpoch,
                  isPrivate: false,
                });
                setNoteTitle('');
                setNoteContent('');
                showBanner('Saved study reflection note');
              }}
              className="space-y-2.5"
            >
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note headline..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <textarea
                rows={2}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Key insight or reflection..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Save Reflection
              </button>
            </form>

            <div className="space-y-2.5">
              {state.studyNotes.map((n) => (
                <div
                  key={n.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                >
                  <div className="font-semibold text-sm">{n.title}</div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">{n.content}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Study Sessions */}
          {state.studySessions.length > 0 && (
            <div className="sanctuary-card rounded-3xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Clock className="w-4 h-4 text-[var(--accent-primary)]" /> Recent Focus Sessions
              </div>
              {state.studySessions.slice(0, 6).map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold">{s.title}</div>
                    <div className="text-[var(--text-secondary)]">
                      {s.durationMinutes} min {s.pagesRead > 0 ? `• ${s.pagesRead} pages` : ''}
                    </div>
                  </div>
                  <span className="font-bold text-[var(--accent-secondary)]">+{s.pointsAwarded} pts</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 4 && <SpaceWishlistView space="LIBRARY_GROWTH" />}
    </div>
  );
};
