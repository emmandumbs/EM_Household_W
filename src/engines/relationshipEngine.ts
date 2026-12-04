import type {
  CareChannel,
  ExternalContact,
  MilestoneType,
  RelationshipInteractionLog,
  RelationshipLink,
  RelationshipMilestone,
  RelationshipPerson,
} from '../types';
import { daysBetweenDates, formatPriceCents, todayIsoDate } from './unitConverter';

export interface PersonGiftAllocation {
  targetId: string;
  isExternalContact: boolean;
  displayName: string;
  roleLabel: string;
  giftEligible: boolean;
  percentage: number;
  annualAmountCents: number;
  upcomingEventCount: number;
  perGiftAmountCents: number;
  avatarColorHex: string;
}

export interface GiftBudgetPlan {
  annualBudgetCents: number;
  totalAllocatedPercent: number;
  unallocatedPercent: number;
  totalAllocatedCents: number;
  unallocatedCents: number;
  isOverAllocated: boolean;
  allocations: PersonGiftAllocation[];
}

export interface UpcomingRelationshipDate {
  id: string;
  personId: string;
  personName: string;
  title: string;
  milestoneType: MilestoneType;
  nextOccurrenceDateString: string;
  daysUntil: number;
  preferredCareChannel: CareChannel;
  includeGift: boolean;
  perGiftAmountCents: number;
  notes: string;
}

export interface OverdueCheckInAlert {
  id: string;
  isExternalContact: boolean;
  displayName: string;
  roleLabel: string;
  daysSinceLastContact: number;
  cadenceDays: number;
  preferredChannel: CareChannel;
  phoneNumber: string;
  email: string;
}

export interface FamilyTreeNode {
  person: RelationshipPerson;
  generationOffset: number;
  connectedLabels: string[];
}

export interface GenerationGroup {
  generationOffset: number;
  label: string;
  nodes: FamilyTreeNode[];
}

export function normalizeMonthDay(rawDate: string): { month: number; day: number } | null {
  const clean = rawDate.trim();
  if (!clean) return null;
  if (clean.startsWith('--')) {
    const parts = clean.slice(2).split('-').map(Number);
    if (parts.length === 2 && !parts.some(Number.isNaN)) {
      return { month: parts[0], day: parts[1] };
    }
  }
  const parts = clean.split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return { month: parts[1], day: parts[2] };
  }
  return null;
}

export function nextOccurrenceIso(rawDate: string, today = todayIsoDate()): { iso: string; daysUntil: number } | null {
  const md = normalizeMonthDay(rawDate);
  if (!md) return null;
  const [ty] = today.split('-').map(Number);
  const candidateThisYear = `${ty}-${String(md.month).padStart(2, '0')}-${String(md.day).padStart(2, '0')}`;
  let diff = daysBetweenDates(today, candidateThisYear);
  if (diff !== null && diff >= 0) {
    return { iso: candidateThisYear, daysUntil: diff };
  }
  const candidateNextYear = `${ty + 1}-${String(md.month).padStart(2, '0')}-${String(md.day).padStart(2, '0')}`;
  diff = daysBetweenDates(today, candidateNextYear);
  if (diff !== null) {
    return { iso: candidateNextYear, daysUntil: diff };
  }
  return null;
}

export function computeGiftBudgetPlan(
  annualBudgetCents: number,
  people: RelationshipPerson[],
  contacts: ExternalContact[],
  milestones: RelationshipMilestone[]
): GiftBudgetPlan {
  const activePeople = people.filter((p) => !p.isDeleted && p.giftEligible);
  const activeContacts = contacts.filter((c) => !c.isDeleted && c.giftEligible);

  const countEventsFor = (id: string, hasBday: boolean, hasAnniv: boolean) => {
    const mCount = milestones.filter((m) => m.personId === id).length;
    return Math.max(1, mCount + (hasBday ? 1 : 0) + (hasAnniv ? 1 : 0));
  };

  const allocations: PersonGiftAllocation[] = [
    ...activePeople.map((p) => {
      const pct = Math.max(0, p.giftBudgetPercent);
      const annualAmt = Math.round((annualBudgetCents * pct) / 100);
      const evCount = countEventsFor(p.id, Boolean(p.birthdayDateString), Boolean(p.anniversaryDateString));
      return {
        targetId: p.id,
        isExternalContact: false,
        displayName: p.displayName,
        roleLabel: p.relationshipRole,
        giftEligible: p.giftEligible,
        percentage: pct,
        annualAmountCents: annualAmt,
        upcomingEventCount: evCount,
        perGiftAmountCents: Math.round(annualAmt / evCount),
        avatarColorHex: p.avatarColorHex || '#4A66F5',
      };
    }),
    ...activeContacts.map((c) => {
      const pct = Math.max(0, c.giftBudgetPercent);
      const annualAmt = Math.round((annualBudgetCents * pct) / 100);
      const evCount = countEventsFor(c.id, false, false);
      return {
        targetId: c.id,
        isExternalContact: true,
        displayName: c.fullName,
        roleLabel: c.roleOrService,
        giftEligible: c.giftEligible,
        percentage: pct,
        annualAmountCents: annualAmt,
        upcomingEventCount: evCount,
        perGiftAmountCents: Math.round(annualAmt / evCount),
        avatarColorHex: '#64748B',
      };
    }),
  ];

  const totalAllocatedPercent = Number(
    allocations.reduce((sum, a) => sum + a.percentage, 0).toFixed(1)
  );
  const totalAllocatedCents = allocations.reduce((sum, a) => sum + a.annualAmountCents, 0);

  return {
    annualBudgetCents,
    totalAllocatedPercent,
    unallocatedPercent: Number((100 - totalAllocatedPercent).toFixed(1)),
    totalAllocatedCents,
    unallocatedCents: annualBudgetCents - totalAllocatedCents,
    isOverAllocated: totalAllocatedPercent > 100.05,
    allocations,
  };
}

export function autoBalanceGiftShares(
  people: RelationshipPerson[],
  contacts: ExternalContact[]
): { people: RelationshipPerson[]; contacts: ExternalContact[] } {
  const eligPeople = people.filter((p) => !p.isDeleted && p.giftEligible);
  const eligContacts = contacts.filter((c) => !c.isDeleted && c.giftEligible);
  const totalCount = eligPeople.length + eligContacts.length;
  if (totalCount === 0) return { people, contacts };

  const currentSum =
    eligPeople.reduce((s, p) => s + Math.max(0, p.giftBudgetPercent), 0) +
    eligContacts.reduce((s, c) => s + Math.max(0, c.giftBudgetPercent), 0);

  if (currentSum <= 0.01) {
    return splitGiftSharesEqually(people, contacts);
  }

  const factor = 100 / currentSum;
  return {
    people: people.map((p) =>
      p.giftEligible && !p.isDeleted
        ? { ...p, giftBudgetPercent: Number((p.giftBudgetPercent * factor).toFixed(1)) }
        : p
    ),
    contacts: contacts.map((c) =>
      c.giftEligible && !c.isDeleted
        ? { ...c, giftBudgetPercent: Number((c.giftBudgetPercent * factor).toFixed(1)) }
        : c
    ),
  };
}

export function splitGiftSharesEqually(
  people: RelationshipPerson[],
  contacts: ExternalContact[]
): { people: RelationshipPerson[]; contacts: ExternalContact[] } {
  const eligCount =
    people.filter((p) => !p.isDeleted && p.giftEligible).length +
    contacts.filter((c) => !c.isDeleted && c.giftEligible).length;
  if (eligCount === 0) return { people, contacts };
  const evenPct = Number((100 / eligCount).toFixed(1));
  return {
    people: people.map((p) =>
      p.giftEligible && !p.isDeleted ? { ...p, giftBudgetPercent: evenPct } : { ...p, giftBudgetPercent: 0 }
    ),
    contacts: contacts.map((c) =>
      c.giftEligible && !c.isDeleted ? { ...c, giftBudgetPercent: evenPct } : { ...c, giftBudgetPercent: 0 }
    ),
  };
}

export function computeUpcomingRelationshipDates(
  people: RelationshipPerson[],
  milestones: RelationshipMilestone[],
  giftPlan: GiftBudgetPlan,
  windowDays = 90,
  today = todayIsoDate()
): UpcomingRelationshipDate[] {
  const allocById = new Map(giftPlan.allocations.map((a) => [a.targetId, a]));
  const items: UpcomingRelationshipDate[] = [];

  for (const p of people) {
    if (p.isDeleted) continue;
    const alloc = allocById.get(p.id);
    if (p.birthdayDateString) {
      const occ = nextOccurrenceIso(p.birthdayDateString, today);
      if (occ && occ.daysUntil <= windowDays) {
        items.push({
          id: `bday_${p.id}`,
          personId: p.id,
          personName: p.displayName,
          title: `${p.displayName}'s Birthday`,
          milestoneType: 'BIRTHDAY',
          nextOccurrenceDateString: occ.iso,
          daysUntil: occ.daysUntil,
          preferredCareChannel: p.preferredCareChannel,
          includeGift: p.giftEligible,
          perGiftAmountCents: alloc?.perGiftAmountCents || 0,
          notes: p.giftIdeas || `Love language: ${p.loveLanguage}`,
        });
      }
    }
    if (p.anniversaryDateString) {
      const occ = nextOccurrenceIso(p.anniversaryDateString, today);
      if (occ && occ.daysUntil <= windowDays) {
        items.push({
          id: `anniv_${p.id}`,
          personId: p.id,
          personName: p.displayName,
          title: `${p.displayName} Anniversary`,
          milestoneType: 'ANNIVERSARY',
          nextOccurrenceDateString: occ.iso,
          daysUntil: occ.daysUntil,
          preferredCareChannel: p.preferredCareChannel,
          includeGift: p.giftEligible,
          perGiftAmountCents: alloc?.perGiftAmountCents || 0,
          notes: p.notes,
        });
      }
    }
  }

  for (const m of milestones) {
    const occ = m.recurAnnual
      ? nextOccurrenceIso(m.dateString, today)
      : (() => {
          const d = daysBetweenDates(today, m.dateString);
          return d !== null && d >= 0 ? { iso: m.dateString, daysUntil: d } : null;
        })();
    if (occ && occ.daysUntil <= windowDays) {
      const person = people.find((p) => p.id === m.personId);
      const alloc = allocById.get(m.personId);
      items.push({
        id: m.id,
        personId: m.personId,
        personName: m.personName,
        title: m.title,
        milestoneType: m.type,
        nextOccurrenceDateString: occ.iso,
        daysUntil: occ.daysUntil,
        preferredCareChannel: person?.preferredCareChannel || 'CALL',
        includeGift: m.giftBudgetCents > 0 || Boolean(person?.giftEligible),
        perGiftAmountCents: m.giftBudgetCents > 0 ? m.giftBudgetCents : alloc?.perGiftAmountCents || 0,
        notes: m.notes,
      });
    }
  }

  return items.sort((a, b) => a.daysUntil - b.daysUntil);
}

export function computeOverdueCheckIns(
  people: RelationshipPerson[],
  contacts: ExternalContact[],
  today = todayIsoDate()
): OverdueCheckInAlert[] {
  const alerts: OverdueCheckInAlert[] = [];

  for (const p of people) {
    if (p.isDeleted || p.checkInCadenceDays <= 0 || !p.lastContactedDateString) continue;
    const diff = daysBetweenDates(p.lastContactedDateString, today);
    if (diff !== null && diff > p.checkInCadenceDays) {
      alerts.push({
        id: p.id,
        isExternalContact: false,
        displayName: p.displayName,
        roleLabel: p.relationshipRole,
        daysSinceLastContact: diff,
        cadenceDays: p.checkInCadenceDays,
        preferredChannel: p.preferredCareChannel,
        phoneNumber: p.phoneNumber,
        email: p.email,
      });
    }
  }

  for (const c of contacts) {
    if (c.isDeleted || c.checkInCadenceDays <= 0 || !c.lastContactedDateString) continue;
    const diff = daysBetweenDates(c.lastContactedDateString, today);
    if (diff !== null && diff > c.checkInCadenceDays) {
      alerts.push({
        id: c.id,
        isExternalContact: true,
        displayName: c.fullName,
        roleLabel: c.roleOrService,
        daysSinceLastContact: diff,
        cadenceDays: c.checkInCadenceDays,
        preferredChannel: c.preferredChannel,
        phoneNumber: c.phoneNumber,
        email: c.email,
      });
    }
  }

  return alerts.sort((a, b) => b.daysSinceLastContact - a.daysSinceLastContact);
}

export function buildFamilyTreeGenerations(
  people: RelationshipPerson[],
  links: RelationshipLink[]
): GenerationGroup[] {
  const active = people.filter((p) => !p.isDeleted);
  if (active.length === 0) return [];

  const genMap = new Map<string, number>();
  const root =
    active.find((p) => p.category === 'IMMEDIATE_FAMILY') || active[0];
  genMap.set(root.id, 0);

  const queue: string[] = [root.id];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const currGen = genMap.get(curr) ?? 0;

    for (const link of links) {
      if (link.sourcePersonId === curr && !genMap.has(link.targetPersonId)) {
        const delta = link.linkType === 'PARENT_CHILD' ? 1 : 0;
        genMap.set(link.targetPersonId, currGen + delta);
        queue.push(link.targetPersonId);
      } else if (link.targetPersonId === curr && !genMap.has(link.sourcePersonId)) {
        const delta = link.linkType === 'PARENT_CHILD' ? -1 : 0;
        genMap.set(link.sourcePersonId, currGen + delta);
        queue.push(link.sourcePersonId);
      }
    }
  }

  // Assign any unlinked family members to generation 0 or 1 based on role
  for (const p of active) {
    if (!genMap.has(p.id)) {
      const role = p.relationshipRole.toLowerCase();
      if (/grand|mama|nana|papa|grandfather|grandmother/.test(role)) genMap.set(p.id, -1);
      else if (/child|son|daughter|kid|niece|nephew/.test(role)) genMap.set(p.id, 1);
      else genMap.set(p.id, 0);
    }
  }

  const grouped = new Map<number, FamilyTreeNode[]>();
  for (const p of active) {
    const gen = genMap.get(p.id) ?? 0;
    const connectedLabels = links
      .filter((l) => l.sourcePersonId === p.id || l.targetPersonId === p.id)
      .map((l) => l.label);
    const list = grouped.get(gen) || [];
    list.push({ person: p, generationOffset: gen, connectedLabels });
    grouped.set(gen, list);
  }

  return Array.from(grouped.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([offset, nodes]) => ({
      generationOffset: offset,
      label:
        offset < 0
          ? 'Elder Generation'
          : offset === 0
          ? 'Household & Sibling Peers'
          : 'Rising Generation',
      nodes,
    }));
}

export function buildCareGreetingText(personName: string, title: string): string {
  return `Thinking of you on ${title}, ${personName}! Wishing you warmth, health, and a joyful day ahead.`;
}

export function formatGiftAmount(cents: number, currencySymbol = '$'): string {
  return formatPriceCents(cents, currencySymbol);
}
