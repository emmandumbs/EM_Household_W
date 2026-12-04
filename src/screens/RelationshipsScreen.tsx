import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarHeart,
  CheckCircle2,
  Gift,
  HeartHandshake,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import {
  buildCareGreetingText,
  buildFamilyTreeGenerations,
  formatGiftAmount,
} from '../engines/relationshipEngine';
import { todayIsoDate } from '../engines/unitConverter';
import type { CareChannel, LoveLanguage, RelationshipCategory } from '../types';

type RelTab = 'PEOPLE' | 'TREE' | 'DATES_CARE' | 'DIRECTORY' | 'GIFT_BUDGET';

export const RelationshipsScreen: React.FC = () => {
  const {
    state,
    activeMember,
    giftBudgetPlan,
    upcomingRelationshipDates,
    overdueCheckIns,
    saveRelationshipPerson,
    deleteRelationshipPerson,
    saveExternalContact,
    deleteExternalContact,
    quickLogCheckIn,
    autoBalanceGifts,
    splitGiftsEqually,
    updateFoodBudget,
    showBanner,
  } = useFamilyOS();

  const [tab, setTab] = useState<RelTab>('PEOPLE');
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [pName, setPName] = useState('');
  const [pRole, setPRole] = useState('Extended Family');
  const [pCategory, setPCategory] = useState<RelationshipCategory>('EXTENDED_FAMILY');
  const [pBirthday, setPBirthday] = useState('--06-15');
  const [pChannel, setPChannel] = useState<CareChannel>('WHATSAPP');
  const [pLoveLang, setPLoveLang] = useState<LoveLanguage>('TIME');
  const [pGiftPct, setPGiftPct] = useState('15');
  const [pNotes, setPNotes] = useState('');

  const [showAddContact, setShowAddContact] = useState(false);
  const [cName, setCName] = useState('');
  const [cRole, setCRole] = useState('Pediatrician');
  const [cPhone, setCPhone] = useState('');
  const [cEmergency, setCEmergency] = useState(false);

  const [composeModal, setComposeModal] = useState<{
    name: string;
    message: string;
    email?: string;
    phone?: string;
  } | null>(null);

  const currency = state.foodBudget.currencySymbol || '$';
  const treeGenerations = useMemo(
    () => buildFamilyTreeGenerations(state.relationshipPeople, state.relationshipLinks),
    [state.relationshipPeople, state.relationshipLinks]
  );

  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    saveRelationshipPerson({
      id: `rel_p_${Math.random().toString(36).slice(2, 9)}`,
      displayName: pName.trim(),
      relationshipRole: pRole.trim() || 'Family',
      category: pCategory,
      phoneNumber: '',
      email: '',
      instagramHandle: '',
      birthdayDateString: pBirthday.trim(),
      anniversaryDateString: '',
      loveLanguage: pLoveLang,
      preferredCareChannel: pChannel,
      checkInCadenceDays: 14,
      lastContactedDateString: todayIsoDate(),
      giftIdeas: '',
      giftEligible: true,
      giftBudgetPercent: Math.max(0, Math.min(100, parseFloat(pGiftPct) || 0)),
      notes: pNotes.trim(),
      avatarColorHex: '#4A66F5',
      isFavorite: false,
      isPrivate: false,
    });
    setPName('');
    setPNotes('');
    setShowAddPerson(false);
    showBanner(`Added "${pName.trim()}" to Relationships`);
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    saveExternalContact({
      id: `ext_${Math.random().toString(36).slice(2, 9)}`,
      fullName: cName.trim(),
      organization: '',
      roleOrService: cRole.trim() || 'Care Provider',
      category: 'CARE_SERVICE',
      phoneNumber: cPhone.trim(),
      email: '',
      address: '',
      preferredChannel: 'CALL',
      tags: cEmergency ? ['Emergency'] : ['Care'],
      isEmergencyContact: cEmergency,
      checkInCadenceDays: 0,
      lastContactedDateString: todayIsoDate(),
      giftEligible: false,
      giftBudgetPercent: 0,
      notes: '',
      isPrivate: false,
    });
    setCName('');
    setCPhone('');
    setShowAddContact(false);
    showBanner(`Added "${cName.trim()}" to External Directory`);
  };

  const updateRecipientPercent = (targetId: string, isExternal: boolean, nextPct: number) => {
    const clamped = Math.max(0, Math.min(100, Number(nextPct.toFixed(1))));
    if (isExternal) {
      const target = state.externalContacts.find((c) => c.id === targetId);
      if (target) saveExternalContact({ ...target, giftBudgetPercent: clamped });
    } else {
      const target = state.relationshipPeople.find((p) => p.id === targetId);
      if (target) saveRelationshipPerson({ ...target, giftBudgetPercent: clamped });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sanctuary-card rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            Connections, Kinship & Annual Gifting
          </div>
          <h1 className="font-serif-display text-2xl font-bold">
            Family Relationships & Care Suite
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {state.relationshipPeople.length} people • {upcomingRelationshipDates.length} upcoming dates •{' '}
            {overdueCheckIns.length} check-ins due
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['PEOPLE', 'People & Bonds'],
              ['TREE', 'Family Tree'],
              ['DATES_CARE', 'Dates & Care'],
              ['DIRECTORY', 'Emergency & Care'],
              ['GIFT_BUDGET', 'Gift Budget %'],
            ] as Array<[RelTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                tab === id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                  : 'bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Overdue Alert Strip */}
      {overdueCheckIns.length > 0 && (
        <div className="sanctuary-card rounded-2xl p-4 border-l-4 border-amber-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
            <span>
              <strong>Overdue Care Check-In:</strong> {overdueCheckIns[0].displayName} (
              {overdueCheckIns[0].daysSinceLastContact}d since last contact; cadence{' '}
              {overdueCheckIns[0].cadenceDays}d)
            </span>
          </div>
          <button
            onClick={() => quickLogCheckIn(overdueCheckIns[0].id, overdueCheckIns[0].isExternalContact)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold shrink-0"
          >
            Log Check-In Today
          </button>
        </div>
      )}

      {tab === 'PEOPLE' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowAddPerson((v) => !v)}
              className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Loved One
            </button>
          </div>

          {showAddPerson && (
            <form onSubmit={handleAddPerson} className="sanctuary-card rounded-3xl p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Display Name"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <input
                  type="text"
                  value={pRole}
                  onChange={(e) => setPRole(e.target.value)}
                  placeholder="Role (e.g., Aunt, Best Friend)"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
                <select
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value as RelationshipCategory)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                >
                  <option value="IMMEDIATE_FAMILY">Immediate Family</option>
                  <option value="EXTENDED_FAMILY">Extended Family</option>
                  <option value="CLOSE_FRIEND">Close Friend</option>
                  <option value="NEIGHBOR">Neighbor</option>
                  <option value="WORK_COMMUNITY">Community</option>
                </select>
                <input
                  type="text"
                  value={pBirthday}
                  onChange={(e) => setPBirthday(e.target.value)}
                  placeholder="Birthday (--MM-DD or YYYY-MM-DD)"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <select
                  value={pChannel}
                  onChange={(e) => setPChannel(e.target.value as CareChannel)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                >
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="CALL">Call</option>
                  <option value="EMAIL">Email</option>
                  <option value="IN_PERSON">In Person</option>
                </select>
                <select
                  value={pLoveLang}
                  onChange={(e) => setPLoveLang(e.target.value as LoveLanguage)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                >
                  <option value="TIME">Quality Time</option>
                  <option value="WORDS">Words of Affirmation</option>
                  <option value="GIFTS">Thoughtful Gifts</option>
                  <option value="ACTS_OF_SERVICE">Acts of Service</option>
                </select>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={pGiftPct}
                  onChange={(e) => setPGiftPct(e.target.value)}
                  placeholder="Gift %"
                  className="w-24 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                />
                <input
                  type="text"
                  value={pNotes}
                  onChange={(e) => setPNotes(e.target.value)}
                  placeholder="Gift ideas or personal notes..."
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                >
                  Save Person
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.relationshipPeople.map((p) => (
              <div key={p.id} className="sanctuary-card rounded-3xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      style={{ backgroundColor: p.avatarColorHex || '#4A66F5' }}
                      className="w-11 h-11 rounded-2xl text-white font-bold flex items-center justify-center shrink-0"
                    >
                      {p.displayName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-base">{p.displayName}</h3>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {p.relationshipRole} • {p.loveLanguage.replace('_', ' ')} • Gift {p.giftBudgetPercent}%
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteRelationshipPerson(p.id)}
                    className="p-1.5 rounded-xl text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {(p.giftIdeas || p.notes) && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    {p.giftIdeas ? `Gift ideas: ${p.giftIdeas}. ` : ''}
                    {p.notes}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    onClick={() => quickLogCheckIn(p.id, false)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Log Check-In
                  </button>
                  <button
                    onClick={() =>
                      setComposeModal({
                        name: p.displayName,
                        message: buildCareGreetingText(p.displayName, 'thinking of you'),
                        email: p.email,
                        phone: p.phoneNumber,
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Care Note ({p.preferredCareChannel})
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'TREE' && (
        <div className="sanctuary-card rounded-3xl p-6 space-y-6">
          <div>
            <h2 className="font-serif-display text-xl font-bold">Generational Family Tree</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Automatically organized by generational links from elder loved ones to rising children.
            </p>
          </div>
          <div className="space-y-6">
            {treeGenerations.map((gen) => (
              <div key={gen.generationOffset} className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  {gen.label}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {gen.nodes.map((node) => (
                    <div
                      key={node.person.id}
                      className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-3"
                    >
                      <div
                        style={{ backgroundColor: node.person.avatarColorHex || '#4A66F5' }}
                        className="w-10 h-10 rounded-full text-white font-bold flex items-center justify-center shrink-0"
                      >
                        {node.person.displayName[0]}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">
                          {node.person.displayName}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] truncate">
                          {node.person.relationshipRole}
                        </div>
                        {node.connectedLabels.length > 0 && (
                          <div className="text-[10px] text-[var(--accent-primary)] truncate mt-0.5">
                            {node.connectedLabels[0]}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'DATES_CARE' && (
        <div className="space-y-4">
          <div className="sanctuary-card rounded-3xl p-5">
            <h2 className="font-serif-display text-xl font-bold">
              Upcoming Celebrations & Gift Prompts (Next 90 Days)
            </h2>
          </div>
          <div className="space-y-3">
            {upcomingRelationshipDates.map((d) => (
              <div
                key={d.id}
                className="sanctuary-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <CalendarHeart className="w-5 h-5 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-sm">{d.title}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {d.nextOccurrenceDateString} ({d.daysUntil === 0 ? 'Today!' : `in ${d.daysUntil} days`}) •{' '}
                      Suggested Gift: {formatGiftAmount(d.perGiftAmountCents, currency)}
                    </div>
                    {d.notes && <div className="text-xs italic text-[var(--text-secondary)] mt-1">{d.notes}</div>}
                  </div>
                </div>
                <button
                  onClick={() =>
                    setComposeModal({
                      name: d.personName,
                      message: buildCareGreetingText(d.personName, d.title),
                    })
                  }
                  className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold shrink-0"
                >
                  Send Care Greeting
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'DIRECTORY' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-xl font-bold">
              External & Emergency Directory
            </h2>
            <button
              onClick={() => setShowAddContact((v) => !v)}
              className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Contact
            </button>
          </div>

          {showAddContact && (
            <form onSubmit={handleAddContact} className="sanctuary-card rounded-3xl p-4 flex flex-wrap gap-3">
              <input
                type="text"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Contact / Provider name"
                className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <input
                type="text"
                value={cRole}
                onChange={(e) => setCRole(e.target.value)}
                placeholder="Role or service"
                className="w-44 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <input
                type="text"
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                placeholder="Phone number"
                className="w-44 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm"
              />
              <label className="flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={cEmergency}
                  onChange={(e) => setCEmergency(e.target.checked)}
                />
                Emergency Contact
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Save Contact
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.externalContacts.map((c) => (
              <div key={c.id} className="sanctuary-card rounded-3xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {c.isEmergencyContact && <ShieldAlert className="w-4 h-4 text-rose-500" />}
                      <h3 className="font-semibold text-sm">{c.fullName}</h3>
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {c.roleOrService} {c.organization ? `• ${c.organization}` : ''}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteExternalContact(c.id)}
                    className="p-1.5 rounded-xl text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-xs flex flex-wrap gap-3 pt-1">
                  {c.phoneNumber && (
                    <a
                      href={`tel:${c.phoneNumber}`}
                      className="inline-flex items-center gap-1 text-[var(--accent-primary)] font-semibold"
                    >
                      <Phone className="w-3.5 h-3.5" /> {c.phoneNumber}
                    </a>
                  )}
                  {c.email && (
                    <a
                      href={`mailto:${c.email}`}
                      className="inline-flex items-center gap-1 text-[var(--text-secondary)]"
                    >
                      <Mail className="w-3.5 h-3.5" /> {c.email}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'GIFT_BUDGET' && (
        <div className="space-y-5">
          <div className="sanctuary-card rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                100% Percentage Allocator
              </div>
              <h2 className="font-serif-display text-2xl font-bold">
                Annual Gift Budget: {formatGiftAmount(giftBudgetPlan.annualBudgetCents, currency)}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Allocated: <strong className="tabular-nums">{giftBudgetPlan.totalAllocatedPercent}%</strong> (
                {formatGiftAmount(giftBudgetPlan.totalAllocatedCents, currency)}) • Remaining:{' '}
                <strong className="tabular-nums">{giftBudgetPlan.unallocatedPercent}%</strong>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-[var(--bg-surface)] px-3 py-1.5 rounded-xl border border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-secondary)]">Annual ({currency}):</span>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={Math.round(state.foodBudget.annualGiftBudgetCents / 100)}
                  onChange={(e) =>
                    updateFoodBudget((b) => ({
                      ...b,
                      annualGiftBudgetCents: Math.max(0, Math.round((parseFloat(e.target.value) || 0) * 100)),
                    }))
                  }
                  className="w-20 bg-transparent text-sm font-bold tabular-nums focus:outline-none"
                />
              </div>
              <button
                onClick={autoBalanceGifts}
                className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Auto-Balance 100%
              </button>
              <button
                onClick={splitGiftsEqually}
                className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
              >
                Split Equally
              </button>
            </div>
          </div>

          {giftBudgetPlan.isOverAllocated && (
            <div className="p-3.5 rounded-2xl bg-rose-500/15 text-rose-600 text-xs font-semibold flex items-center gap-2">
              <Gift className="w-4 h-4" /> Total allocation exceeds 100%. Tap "Auto-Balance 100%" to normalize shares proportionally.
            </div>
          )}

          <div className="space-y-3">
            {giftBudgetPlan.allocations.map((alloc) => (
              <div
                key={alloc.targetId}
                className="sanctuary-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    style={{ backgroundColor: alloc.avatarColorHex }}
                    className="w-9 h-9 rounded-xl text-white text-xs font-bold flex items-center justify-center shrink-0"
                  >
                    {alloc.displayName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{alloc.displayName}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {alloc.roleLabel} • {formatGiftAmount(alloc.annualAmountCents, currency)} / yr (~
                      {formatGiftAmount(alloc.perGiftAmountCents, currency)} per gift)
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <input
                    type="range"
                    min="0"
                    max="60"
                    step="0.5"
                    value={alloc.percentage}
                    onChange={(e) =>
                      updateRecipientPercent(
                        alloc.targetId,
                        alloc.isExternalContact,
                        parseFloat(e.target.value)
                      )
                    }
                    className="w-32 accent-[var(--accent-primary)]"
                  />
                  <span className="w-14 text-right font-bold text-sm tabular-nums">
                    {alloc.percentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Care Greeting Compose Modal */}
      {composeModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold">
                <HeartHandshake className="w-5 h-5 text-[var(--accent-primary)]" />
                Care Note for {composeModal.name}
              </div>
              <button onClick={() => setComposeModal(null)} className="text-xs hover:underline">
                Close
              </button>
            </div>
            <textarea
              rows={4}
              value={composeModal.message}
              onChange={(e) => setComposeModal({ ...composeModal, message: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(composeModal.message);
                  showBanner(`Copied greeting for ${composeModal.name} by ${activeMember.name}`);
                  setComposeModal(null);
                }}
                className="flex-1 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
              >
                Copy Message
              </button>
              {composeModal.email && (
                <a
                  href={`mailto:${composeModal.email}?subject=${encodeURIComponent('Thinking of you')}&body=${encodeURIComponent(composeModal.message)}`}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
                >
                  Open Email
                </a>
              )}
              <Users className="hidden" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
