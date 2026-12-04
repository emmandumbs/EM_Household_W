import type {
  CalendarSyncModulePreferences,
  EmailTemplateType,
  FamilyCalendarEvent,
  FamilyMember,
  FoodBudget,
  GroceryItem,
  HouseholdChore,
  InventoryItem,
  MaintenanceTask,
  PlannedMeal,
  Recipe,
} from '../types';
import type { UpcomingRelationshipDate } from './relationshipEngine';
import { formatPriceCents, formatQuantity, todayIsoDate, addDaysToIsoDate } from './unitConverter';

export interface IcsExportResult {
  icsContent: string;
  eventCount: number;
  suggestedFileName: string;
}

export interface EmailDraftPreview {
  template: EmailTemplateType;
  subject: string;
  body: string;
  highlightsCount: number;
  suggestedSheetIds: string[];
}

function escapeIcs(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function basicDate(iso: string): string {
  return iso.replace(/-/g, '');
}

export function generateHouseholdIcs(params: {
  householdName: string;
  windowDays: number;
  prefs: CalendarSyncModulePreferences;
  calendarEvents: FamilyCalendarEvent[];
  plannedMeals: PlannedMeal[];
  recipes: Recipe[];
  upcomingRelationships: UpcomingRelationshipDate[];
  maintenanceTasks: MaintenanceTask[];
  chores: HouseholdChore[];
  groceryItems: GroceryItem[];
}): IcsExportResult {
  const today = todayIsoDate();
  const endDate = addDaysToIsoDate(today, params.windowDays);
  const recipeMap = new Map(params.recipes.map((r) => [r.id, r]));
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FamilyOS//Household Schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcs(`${params.householdName || 'FamilyOS'} Schedule`)}`,
  ];

  let eventCount = 0;

  if (params.prefs.syncFamilyEvents) {
    params.calendarEvents
      .filter((ev) => ev.dateString >= today && ev.dateString <= endDate)
      .forEach((ev) => {
        lines.push('BEGIN:VEVENT');
        lines.push(`UID:event-${ev.id}@familyos.app`);
        lines.push(`DTSTAMP:${dtStamp}`);
        if (ev.allDay) {
          lines.push(`DTSTART;VALUE=DATE:${basicDate(ev.dateString)}`);
          lines.push(`DTEND;VALUE=DATE:${basicDate(addDaysToIsoDate(ev.dateString, 1))}`);
        } else {
          const st = ev.startTime.replace(':', '') + '00';
          const et = ev.endTime.replace(':', '') + '00';
          lines.push(`DTSTART:${basicDate(ev.dateString)}T${st}`);
          lines.push(`DTEND:${basicDate(ev.dateString)}T${et}`);
        }
        lines.push(`SUMMARY:${escapeIcs(ev.title)}`);
        if (ev.locationOrNote) lines.push(`LOCATION:${escapeIcs(ev.locationOrNote)}`);
        lines.push('END:VEVENT');
        eventCount++;
      });
  }

  if (params.prefs.syncPlannedMeals) {
    params.plannedMeals
      .filter((m) => m.dateString >= today && m.dateString <= endDate)
      .forEach((m) => {
        const recipe = m.recipeId ? recipeMap.get(m.recipeId) : undefined;
        const title = m.customTitle || recipe?.title || 'Planned Meal';
        const st = (m.servingTime || '18:00').replace(':', '') + '00';
        lines.push('BEGIN:VEVENT');
        lines.push(`UID:meal-${m.id}@familyos.app`);
        lines.push(`DTSTAMP:${dtStamp}`);
        lines.push(`DTSTART:${basicDate(m.dateString)}T${st}`);
        lines.push(`SUMMARY:${escapeIcs(`${m.mealType}: ${title}`)}`);
        lines.push('END:VEVENT');
        eventCount++;
      });
  }

  if (params.prefs.syncRelationships) {
    params.upcomingRelationships
      .filter((r) => r.daysUntil >= 0 && r.daysUntil <= params.windowDays)
      .forEach((r) => {
        lines.push('BEGIN:VEVENT');
        lines.push(`UID:rel-${r.id}@familyos.app`);
        lines.push(`DTSTAMP:${dtStamp}`);
        lines.push(`DTSTART;VALUE=DATE:${basicDate(r.nextOccurrenceDateString)}`);
        lines.push(`DTEND;VALUE=DATE:${basicDate(addDaysToIsoDate(r.nextOccurrenceDateString, 1))}`);
        lines.push(`SUMMARY:${escapeIcs(r.title)}`);
        if (r.notes) lines.push(`DESCRIPTION:${escapeIcs(r.notes)}`);
        lines.push('END:VEVENT');
        eventCount++;
      });
  }

  if (params.prefs.syncHomeMaintenance) {
    params.maintenanceTasks
      .filter((t) => t.status !== 'COMPLETED' && t.dueDateString >= today && t.dueDateString <= endDate)
      .forEach((t) => {
        lines.push('BEGIN:VEVENT');
        lines.push(`UID:maint-${t.id}@familyos.app`);
        lines.push(`DTSTAMP:${dtStamp}`);
        lines.push(`DTSTART;VALUE=DATE:${basicDate(t.dueDateString)}`);
        lines.push(`SUMMARY:${escapeIcs(`Home Care: ${t.title}`)}`);
        lines.push('END:VEVENT');
        eventCount++;
      });
  }

  if (params.prefs.syncChores) {
    params.chores
      .filter((c) => !c.isDeleted && c.status === 'PENDING' && c.dueDateString >= today && c.dueDateString <= endDate)
      .forEach((c) => {
        lines.push('BEGIN:VEVENT');
        lines.push(`UID:chore-${c.id}@familyos.app`);
        lines.push(`DTSTAMP:${dtStamp}`);
        lines.push(`DTSTART;VALUE=DATE:${basicDate(c.dueDateString)}`);
        lines.push(`SUMMARY:${escapeIcs(`Chore: ${c.title}`)}`);
        lines.push('END:VEVENT');
        eventCount++;
      });
  }

  lines.push('END:VCALENDAR');
  return {
    icsContent: lines.join('\r\n'),
    eventCount,
    suggestedFileName: `familyos_schedule_${params.windowDays}d_${today}.ics`,
  };
}

export function buildHouseholdEmailDraft(
  template: EmailTemplateType,
  params: {
    householdName: string;
    members: FamilyMember[];
    calendarEvents: FamilyCalendarEvent[];
    plannedMeals: PlannedMeal[];
    recipes: Recipe[];
    groceryItems: GroceryItem[];
    inventory: InventoryItem[];
    chores: HouseholdChore[];
    maintenanceTasks: MaintenanceTask[];
    upcomingRelationships: UpcomingRelationshipDate[];
    foodBudget: FoodBudget;
    emergencyContactsSummary: string[];
  }
): EmailDraftPreview {
  const today = todayIsoDate();
  const weekEnd = addDaysToIsoDate(today, 7);
  const household = params.householdName || 'Our Family';
  const currency = params.foodBudget.currencySymbol || '$';
  const recipeMap = new Map(params.recipes.map((r) => [r.id, r]));

  switch (template) {
    case 'WEEKLY_FAMILY_BRIEFING': {
      const evs = params.calendarEvents.filter((e) => e.dateString >= today && e.dateString <= weekEnd);
      const meals = params.plannedMeals.filter((m) => m.dateString >= today && m.dateString <= weekEnd);
      const pendingChores = params.chores.filter((c) => !c.isDeleted && c.status === 'PENDING').slice(0, 8);
      const relSoon = params.upcomingRelationships.filter((r) => r.daysUntil <= 14).slice(0, 5);
      const body = [
        `Hi everyone,`,
        ``,
        `Here is our ${household} Weekly Briefing starting ${today}:`,
        ``,
        `CALENDAR EVENTS (${evs.length})`,
        ...(evs.length ? evs.map((e) => `• ${e.dateString} (${e.allDay ? 'All-day' : e.startTime}): ${e.title}`) : ['• Open schedule this week.']),
        ``,
        `MEAL PLAN (${meals.length})`,
        ...(meals.length
          ? meals.map((m) => `• ${m.dateString} ${m.mealType}: ${m.customTitle || recipeMap.get(m.recipeId || '')?.title || 'Planned Meal'}`)
          : ['• No meals planned yet.']),
        ``,
        `PRIORITY CHORES (${pendingChores.length})`,
        ...(pendingChores.length ? pendingChores.map((c) => `• ${c.title} (${c.assignedMemberName || 'Open Claim'})`) : ['• All chores caught up!']),
        ...(relSoon.length ? ['', 'UPCOMING CELEBRATIONS', ...relSoon.map((r) => `• ${r.title} (${r.nextOccurrenceDateString})`)] : []),
        ``,
        `Sent from FamilyOS`,
      ].join('\n');

      return {
        template,
        subject: `${household} Weekly Briefing — Week of ${today}`,
        body,
        highlightsCount: evs.length + meals.length + pendingChores.length,
        suggestedSheetIds: ['WEEKLY_MEAL_SCHEDULE', 'FAMILY_CALENDAR_NOTES', 'WEEKLY_CHORE_CHART'],
      };
    }

    case 'TODAY_SNAPSHOT': {
      const evs = params.calendarEvents.filter((e) => e.dateString === today);
      const meals = params.plannedMeals.filter((m) => m.dateString === today);
      const chores = params.chores.filter((c) => !c.isDeleted && c.status === 'PENDING' && c.dueDateString <= today);
      const body = [
        `Good morning ${household},`,
        ``,
        `Today's Schedule (${evs.length})`,
        ...(evs.length ? evs.map((e) => `• ${e.allDay ? 'All-day' : e.startTime}: ${e.title}`) : ['• No external events today.']),
        ``,
        `Today's Meals (${meals.length})`,
        ...(meals.length ? meals.map((m) => `• ${m.mealType} at ${m.servingTime}: ${m.customTitle || recipeMap.get(m.recipeId || '')?.title || 'Meal'}`) : ['• Meals flexible today.']),
        ``,
        `Today's Chores (${chores.length})`,
        ...(chores.length ? chores.map((c) => `• ${c.title} — ${c.assignedMemberName || 'Anyone'}`) : ['• All today chores done!']),
        ``,
        `Have a calm, coordinated day — FamilyOS`,
      ].join('\n');

      return {
        template,
        subject: `${household} Today's Plan — ${today}`,
        body,
        highlightsCount: evs.length + meals.length + chores.length,
        suggestedSheetIds: ['FAMILY_CALENDAR_NOTES', 'WEEKLY_MEAL_SCHEDULE'],
      };
    }

    case 'GROCERY_RESTOCK': {
      const needed = params.groceryItems.filter((g) => !g.isPurchased);
      const totalCents = needed.reduce((s, g) => s + g.estimatedCostCents, 0);
      const body = [
        `Hi ${household},`,
        ``,
        `Here is our Grocery & Pantry Restock List (${needed.length} items • Est. ${formatPriceCents(totalCents, currency)}):`,
        ``,
        ...(needed.length
          ? needed.map((g) => `[ ] ${g.name} — ${formatQuantity(g.quantity)} ${g.unit} (${formatPriceCents(g.estimatedCostCents, currency)})`)
          : ['All grocery items are stocked!']),
        ``,
        `Sent from FamilyOS`,
      ].join('\n');
      return {
        template,
        subject: `${household} Grocery List (${needed.length} items)`,
        body,
        highlightsCount: needed.length,
        suggestedSheetIds: ['SHOPPING_LIST'],
      };
    }

    case 'HOME_MAINTENANCE_REQUEST': {
      const openTasks = params.maintenanceTasks.filter((t) => t.status !== 'COMPLETED');
      const body = [
        `Hello,`,
        ``,
        `Home Maintenance & Service Checklist for ${household}:`,
        ``,
        ...openTasks.map((t) => `• ${t.title} (${t.systemCategory}) — Due ${t.dueDateString}${t.notes ? `\n  Notes: ${t.notes}` : ''}`),
        ``,
        `Best regards, ${household} (via FamilyOS)`,
      ].join('\n');
      return {
        template,
        subject: `${household} Home Maintenance Checklist (${openTasks.length} tasks)`,
        body,
        highlightsCount: openTasks.length,
        suggestedSheetIds: ['HOME_MAINTENANCE_CHECKLIST'],
      };
    }

    case 'RELATIONSHIPS_CARE': {
      const upcoming = params.upcomingRelationships.slice(0, 10);
      const body = [
        `Hi ${household},`,
        ``,
        `Upcoming Birthdays, Anniversaries & Care Moments:`,
        ``,
        ...upcoming.map((u) => `• ${u.title} — ${u.nextOccurrenceDateString} (${u.preferredCareChannel})`),
        ``,
        `Annual Gift Budget: ${formatPriceCents(params.foodBudget.annualGiftBudgetCents, currency)}`,
      ].join('\n');
      return {
        template,
        subject: `${household} Celebrations & Care Calendar`,
        body,
        highlightsCount: upcoming.length,
        suggestedSheetIds: ['RELATIONSHIPS_DATES_CALENDAR', 'GIFT_BUDGET_ALLOCATION'],
      };
    }

    case 'CAREGIVER_HANDOVER': {
      const body = [
        `Hi there,`,
        ``,
        `Thank you for helping care for ${household}! Here is our handover sheet:`,
        ``,
        `MEMBERS & ALLERGIES`,
        ...params.members.map(
          (m) =>
            `• ${m.name} (${m.role})${m.allergies.length ? ` • Allergies: ${m.allergies.join(', ')}` : ''}`
        ),
        ``,
        `EMERGENCY CONTACTS`,
        ...(params.emergencyContactsSummary.length
          ? params.emergencyContactsSummary.map((line) => `• ${line}`)
          : ['• Reach parents directly on mobile for any urgent question.']),
        ``,
        `Warmly, ${household}`,
      ].join('\n');
      return {
        template,
        subject: `${household} Caregiver & Babysitter Handover — ${today}`,
        body,
        highlightsCount: params.members.length + params.emergencyContactsSummary.length,
        suggestedSheetIds: ['EMERGENCY_EXTERNAL_CONTACTS', 'FAMILY_CALENDAR_NOTES'],
      };
    }
  }
}
