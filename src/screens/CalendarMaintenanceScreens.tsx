import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Mail,
  Pin,
  Plus,
  StickyNote,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { buildHouseholdEmailDraft, generateHouseholdIcs } from '../engines/calendarEmailEngines';
import { formatPriceCents, todayIsoDate } from '../engines/unitConverter';
import type {
  CalendarEventCategory,
  EmailTemplateType,
  HomeSystemCategory,
  HouseholdNoteCategory,
  MaintenancePriority,
} from '../types';

export const RemindersCalendarScreen: React.FC = () => {
  const {
    state,
    upcomingRelationshipDates,
    saveCalendarEvent,
    deleteCalendarEvent,
    updateCalendarSyncPrefs,
    showBanner,
  } = useFamilyOS();

  const [showAddEvent, setShowAddEvent] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState(todayIsoDate());
  const [evTime, setEvTime] = useState('16:00');
  const [evCategory, setEvCategory] = useState<CalendarEventCategory>('FAMILY_EVENT');
  const [evNote, setEvNote] = useState('');

  const [emailTemplate, setEmailTemplate] = useState<EmailTemplateType>('WEEKLY_FAMILY_BRIEFING');
  const [icsWindowDays, setIcsWindowDays] = useState<14 | 30 | 90>(30);

  const emailDraft = useMemo(
    () =>
      buildHouseholdEmailDraft(emailTemplate, {
        householdName: state.householdName,
        members: state.members,
        calendarEvents: state.calendarEvents,
        plannedMeals: state.plannedMeals,
        recipes: state.recipes,
        groceryItems: state.groceryItems,
        inventory: state.inventory,
        chores: state.chores,
        maintenanceTasks: state.maintenanceTasks,
        upcomingRelationships: upcomingRelationshipDates,
        foodBudget: state.foodBudget,
        emergencyContactsSummary: state.externalContacts
          .filter((c) => c.isEmergencyContact)
          .map((c) => `${c.fullName} (${c.roleOrService}): ${c.phoneNumber}`),
      }),
    [emailTemplate, state, upcomingRelationshipDates]
  );

  const handleDownloadIcs = () => {
    const res = generateHouseholdIcs({
      householdName: state.householdName,
      windowDays: icsWindowDays,
      prefs: state.calendarSyncPrefs,
      calendarEvents: state.calendarEvents,
      plannedMeals: state.plannedMeals,
      recipes: state.recipes,
      upcomingRelationships: upcomingRelationshipDates,
      maintenanceTasks: state.maintenanceTasks,
      chores: state.chores,
      groceryItems: state.groceryItems,
    });
    const blob = new Blob([res.icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = res.suggestedFileName;
    a.click();
    URL.revokeObjectURL(url);
    showBanner(`Exported ${res.eventCount} events to ${res.suggestedFileName}`);
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    saveCalendarEvent({
      id: `cal_${Math.random().toString(36).slice(2, 9)}`,
      title: evTitle.trim(),
      category: evCategory,
      dateString: evDate,
      startTime: evTime,
      endTime: evTime,
      allDay: false,
      locationOrNote: evNote.trim(),
      memberIds: state.members.map((m) => m.id),
      memberNamesSummary: 'Whole Family',
      reminderMinutesBefore: 30,
      isCompleted: false,
    });
    setEvTitle('');
    setEvNote('');
    setShowAddEvent(false);
    showBanner(`Added "${evTitle.trim()}" to Family Calendar`);
  };

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            Unified Household Agenda & Dispatch
          </div>
          <h1 className="font-serif-display text-2xl font-bold">
            Family Calendar, .ICS Sync & Email Hub
          </h1>
        </div>
        <button
          onClick={() => setShowAddEvent((v) => !v)}
          className="px-4 py-2.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add Family Event
        </button>
      </div>

      {showAddEvent && (
        <form onSubmit={handleAddEvent} className="sanctuary-card rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={evTitle}
            onChange={(e) => setEvTitle(e.target.value)}
            placeholder="Event title"
            className="lg:col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
          />
          <input
            type="date"
            value={evDate}
            onChange={(e) => setEvDate(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
          />
          <input
            type="time"
            value={evTime}
            onChange={(e) => setEvTime(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
          />
          <select
            value={evCategory}
            onChange={(e) => setEvCategory(e.target.value as CalendarEventCategory)}
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
          >
            <option value="FAMILY_EVENT">Family Event</option>
            <option value="APPOINTMENT">Appointment</option>
            <option value="SCHOOL_ACTIVITY">School Activity</option>
            <option value="CELEBRATION">Celebration</option>
            <option value="TRAVEL">Travel</option>
          </select>
          <input
            type="text"
            value={evNote}
            onChange={(e) => setEvNote(e.target.value)}
            placeholder="Location or note"
            className="lg:col-span-4 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
          >
            Save Event
          </button>
        </form>
      )}

      {/* Calendar Events List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2 font-semibold text-base">
            <Calendar className="w-5 h-5 text-[var(--accent-primary)]" />
            Upcoming Family Events ({state.calendarEvents.length})
          </div>
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {state.calendarEvents
              .slice()
              .sort((a, b) => a.dateString.localeCompare(b.dateString))
              .map((ev) => (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[var(--accent-primary)]">
                      {ev.dateString} • {ev.allDay ? 'All-Day' : ev.startTime} • {ev.category.replace('_', ' ')}
                    </div>
                    <div className="font-semibold text-sm">{ev.title}</div>
                    {ev.locationOrNote && (
                      <div className="text-xs text-[var(--text-secondary)] mt-0.5">{ev.locationOrNote}</div>
                    )}
                  </div>
                  <button
                    onClick={() => deleteCalendarEvent(ev.id)}
                    className="p-1.5 rounded-xl text-red-500 hover:bg-red-500/10 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
          </div>
        </div>

        {/* .ICS Calendar Export */}
        <div className="sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-base">Universal .ICS Calendar Export</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Sync meals, chores, maintenance, relationships, and events to Apple/Google Calendar.
              </p>
            </div>
            <select
              value={icsWindowDays}
              onChange={(e) => setIcsWindowDays(Number(e.target.value) as 14 | 30 | 90)}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
            >
              <option value={14}>Next 14 Days</option>
              <option value={30}>Next 30 Days</option>
              <option value={90}>Next 90 Days</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {(
              [
                ['syncFamilyEvents', 'Family Events'],
                ['syncPlannedMeals', 'Planned Meals'],
                ['syncChores', 'Chores Due'],
                ['syncHomeMaintenance', 'Home Maintenance'],
                ['syncRelationships', 'Birthdays & Dates'],
                ['syncGroceryTrip', 'Grocery Trip'],
              ] as Array<[keyof typeof state.calendarSyncPrefs, string]>
            ).map(([key, label]) => (
              <label
                key={key}
                className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={state.calendarSyncPrefs[key]}
                  onChange={(e) =>
                    updateCalendarSyncPrefs({
                      ...state.calendarSyncPrefs,
                      [key]: e.target.checked,
                    })
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <button
            onClick={handleDownloadIcs}
            className="w-full py-2.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" /> Download Household .ICS File
          </button>
        </div>
      </div>

      {/* Smart Email Composer Hub */}
      <div className="sanctuary-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Mail className="w-5 h-5 text-[var(--accent-primary)]" />
            <div>
              <h3 className="font-semibold text-base">Smart Household Email Composer</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Auto-populates live household data into ready-to-send briefings & handover emails.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['WEEKLY_FAMILY_BRIEFING', 'Weekly Briefing'],
                ['TODAY_SNAPSHOT', 'Today Snapshot'],
                ['GROCERY_RESTOCK', 'Grocery List'],
                ['HOME_MAINTENANCE_REQUEST', 'Maintenance'],
                ['RELATIONSHIPS_CARE', 'Celebrations'],
                ['CAREGIVER_HANDOVER', 'Caregiver Handover'],
              ] as Array<[EmailTemplateType, string]>
            ).map(([tpl, label]) => (
              <button
                key={tpl}
                onClick={() => setEmailTemplate(tpl)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  emailTemplate === tpl
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'bg-[var(--bg-surface-variant)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
          <div className="text-xs font-bold text-[var(--text-secondary)]">
            Subject: <span className="text-[var(--text-primary)]">{emailDraft.subject}</span>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs text-[var(--text-secondary)] leading-relaxed max-h-60 overflow-y-auto">
            {emailDraft.body}
          </pre>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              onClick={() => {
                navigator.clipboard?.writeText(`${emailDraft.subject}\n\n${emailDraft.body}`);
                showBanner('Copied email briefing to clipboard');
              }}
              className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Email Draft
            </button>
            <a
              href={`mailto:?subject=${encodeURIComponent(emailDraft.subject)}&body=${encodeURIComponent(emailDraft.body)}`}
              className="px-4 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" /> Open in Mail App
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export const HomeMaintenanceScreen: React.FC = () => {
  const {
    state,
    activeMember,
    saveMaintenanceTask,
    completeMaintenanceTask,
    saveHouseholdNote,
    toggleHouseholdNoteCompleted,
    toggleHouseholdNotePinned,
    deleteHouseholdNote,
    showBanner,
  } = useFamilyOS();

  const [mTitle, setMTitle] = useState('');
  const [mCat, setMCat] = useState<HomeSystemCategory>('GENERAL');
  const [mPriority, setMPriority] = useState<MaintenancePriority>('ROUTINE');
  const [mDue, setMDue] = useState(todayIsoDate());

  const [nTitle, setNTitle] = useState('');
  const [nContent, setNContent] = useState('');
  const [nCat, setNCat] = useState<HouseholdNoteCategory>('QUICK_REMINDER');

  const currency = state.foodBudget.currencySymbol || '$';

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    saveMaintenanceTask({
      id: `maint_${Math.random().toString(36).slice(2, 9)}`,
      title: mTitle.trim(),
      systemCategory: mCat,
      priority: mPriority,
      dueDateString: mDue,
      recurrenceDays: 90,
      assignedMemberId: activeMember.id,
      assignedMemberName: activeMember.name,
      estimatedCostCents: 0,
      status: 'UPCOMING',
      notes: '',
      lastCompletedDateString: '',
    });
    setMTitle('');
    showBanner(`Added maintenance task "${mTitle.trim()}"`);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nTitle.trim()) return;
    saveHouseholdNote({
      id: `hnote_${Math.random().toString(36).slice(2, 9)}`,
      title: nTitle.trim(),
      content: nContent.trim(),
      category: nCat,
      pinned: false,
      completed: false,
      dueDateString: todayIsoDate(),
      authorMemberName: activeMember.name,
      colorHex: '#FEF3C7',
      updatedAtMillis: Date.now(),
    });
    setNTitle('');
    setNContent('');
    showBanner('Pinned note to Household Pinboard');
  };

  return (
    <div className="space-y-6">
      <div className="sanctuary-card rounded-3xl p-5">
        <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
          Preventive Care, Warranties & Pinboard
        </div>
        <h1 className="font-serif-display text-2xl font-bold">
          Home Maintenance & Household Pinboard
        </h1>
      </div>

      {/* Maintenance Tasks + Quick Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2 font-semibold text-base">
            <Wrench className="w-5 h-5 text-[var(--accent-primary)]" />
            Maintenance Schedule ({state.maintenanceTasks.length})
          </div>

          <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              required
              value={mTitle}
              onChange={(e) => setMTitle(e.target.value)}
              placeholder="New maintenance task..."
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
            />
            <select
              value={mCat}
              onChange={(e) => setMCat(e.target.value as HomeSystemCategory)}
              className="px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
            >
              <option value="HVAC">HVAC</option>
              <option value="PLUMBING">Plumbing</option>
              <option value="ELECTRICAL">Electrical</option>
              <option value="APPLIANCES">Appliances</option>
              <option value="SAFETY_ALARMS">Safety Alarms</option>
              <option value="EXTERIOR_GARDEN">Exterior</option>
              <option value="GENERAL">General</option>
            </select>
            <div className="flex gap-1.5">
              <input
                type="date"
                value={mDue}
                onChange={(e) => setMDue(e.target.value)}
                className="flex-1 px-2 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
              />
              <button
                type="submit"
                onClick={() => setMPriority(mPriority)}
                className="px-3 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Add
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {state.maintenanceTasks.map((t) => (
              <div
                key={t.id}
                className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[10px] font-bold uppercase text-[var(--accent-primary)]">
                    {t.systemCategory} • Due {t.dueDateString} • {t.status}
                  </div>
                  <div
                    className={`font-semibold text-sm ${
                      t.status === 'COMPLETED' ? 'line-through text-[var(--text-secondary)]' : ''
                    }`}
                  >
                    {t.title}
                  </div>
                  {t.notes && <div className="text-xs text-[var(--text-secondary)]">{t.notes}</div>}
                </div>
                {t.status !== 'COMPLETED' && (
                  <button
                    onClick={() => completeMaintenanceTask(t.id)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold shrink-0 flex items-center gap-1"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" /> Done
                  </button>
                )}
              </div>
            ))}
          </div>

          {state.serviceLogs.length > 0 && (
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Worker Service Logs & Warranties
              </div>
              {state.serviceLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-2xl bg-[var(--bg-surface-variant)] text-xs flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold">{log.title}</div>
                    <div className="text-[var(--text-secondary)]">
                      {log.providerOrWorkerName} ({log.providerCompany}) • Warranty until{' '}
                      {log.warrantyUntilDateString || 'N/A'}
                    </div>
                  </div>
                  <span className="font-bold tabular-nums">
                    {formatPriceCents(log.costCents, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Household Pinboard Notes */}
        <div className="lg:col-span-5 sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2 font-semibold text-base">
            <StickyNote className="w-5 h-5 text-[var(--accent-warm)]" />
            Household Pinboard ({state.householdNotes.length})
          </div>

          <form onSubmit={handleAddNote} className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={nTitle}
                onChange={(e) => setNTitle(e.target.value)}
                placeholder="Note title..."
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
              />
              <select
                value={nCat}
                onChange={(e) => setNCat(e.target.value as HouseholdNoteCategory)}
                className="px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
              >
                <option value="QUICK_REMINDER">Reminder</option>
                <option value="WORKER_CALLBACK">Worker Callback</option>
                <option value="SHOPPING_MEMO">Shopping Memo</option>
                <option value="FAMILY_MESSAGE">Family Message</option>
                <option value="URGENT_FLAG">Urgent Flag</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={nContent}
                onChange={(e) => setNContent(e.target.value)}
                placeholder="Details..."
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Pin
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {state.householdNotes
              .slice()
              .sort((a, b) => Number(b.pinned) - Number(a.pinned))
              .map((note) => (
                <div
                  key={note.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        onClick={() => toggleHouseholdNoteCompleted(note.id)}
                        className="shrink-0"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 ${
                            note.completed
                              ? 'text-[var(--accent-secondary)]'
                              : 'text-[var(--text-secondary)] opacity-40'
                          }`}
                        />
                      </button>
                      <span
                        className={`font-semibold text-sm truncate ${
                          note.completed ? 'line-through text-[var(--text-secondary)]' : ''
                        }`}
                      >
                        {note.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => toggleHouseholdNotePinned(note.id)}
                        className={`p-1 rounded-lg ${
                          note.pinned ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteHouseholdNote(note.id)}
                        className="p-1 rounded-lg text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {note.content && (
                    <p className="text-xs text-[var(--text-secondary)] pl-6">{note.content}</p>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
