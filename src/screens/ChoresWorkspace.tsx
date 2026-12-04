import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpenText,
  Check,
  CheckCircle2,
  Package,
  Plus,
  RotateCcw,
  ShoppingCart,
  Trash2,
  Trophy,
  Undo2,
} from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import { SpaceWishlistView } from './SpaceWishlistScreen';
import {
  ALL_WEEKDAYS,
  CHORE_TEMPLATES,
  computeMemberChoreStats,
  nextStockLevel,
} from '../engines/choreEngine';
import { todayIsoDate } from '../engines/unitConverter';
import type { ChoreAssignmentMode, ChoreRecurrence, ChoreZone } from '../types';

export const ChoresWorkspace: React.FC = () => {
  const {
    state,
    spaceTabs,
    activeMember,
    actorGovernance,
    saveChore,
    completeChoreAction,
    undoChoreCompletion,
    approveChoreAction,
    claimChoreAction,
    toggleChoreChecklistItem,
    softDeleteChore,
    restoreDeletedChore,
    saveChoreSupply,
    restockSupplyToGrocery,
    redeemReward,
    saveChoreReward,
    showBanner,
  } = useFamilyOS();

  const activeTab = spaceTabs.CHORES ?? 0;
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newZone, setNewZone] = useState<ChoreZone>('KITCHEN');
  const [newRecurrence, setNewRecurrence] = useState<ChoreRecurrence>('DAILY');
  const [newMode, setNewMode] = useState<ChoreAssignmentMode>('SMART_ROTATION');
  const [newPoints, setNewPoints] = useState('20');
  const [rewardTitle, setRewardTitle] = useState('');
  const [rewardCost, setRewardCost] = useState('75');

  const activeChores = state.chores.filter((c) => !c.isDeleted);
  const deletedChores = state.chores.filter((c) => c.isDeleted);
  const awaitingApproval = activeChores.filter((c) => c.status === 'AWAITING_APPROVAL');
  const leaderboard = useMemo(
    () => computeMemberChoreStats(state.members, state.choreLogs).sort((a, b) => b.pointsBalance - a.pointsBalance),
    [state.members, state.choreLogs]
  );

  if (activeTab === 4) return <SpaceWishlistView space="CHORES" />;

  // Tab 0: Today & Board
  if (activeTab === 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-2xl font-bold">Household Chores Board</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Smart member rotations, interactive checklists, undo completion, and points rewards
            </p>
          </div>
          <div className="flex gap-2">
            {deletedChores.length > 0 && (
              <button
                onClick={() => setShowTrash((v) => !v)}
                className="px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Trash ({deletedChores.length})
              </button>
            )}
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Chore
            </button>
          </div>
        </div>

        {/* Quick Templates Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-bold text-[var(--text-secondary)] shrink-0">Quick Templates:</span>
          {CHORE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.title}
              onClick={() => {
                saveChore({
                  id: `chore_${Date.now()}`,
                  title: tpl.title,
                  description: tpl.description,
                  zone: tpl.zone,
                  recurrence: tpl.recurrence,
                  assignmentMode: tpl.assignmentMode,
                  assignedMemberId: activeMember.id,
                  assignedMemberName: activeMember.name,
                  assignedMemberIds: [activeMember.id],
                  assignedMemberNames: [activeMember.name],
                  rotationMemberIds: state.members.map((m) => m.id),
                  rotationIndex: 0,
                  points: tpl.points,
                  dueDateString: todayIsoDate(),
                  dueTime: tpl.dueTime,
                  reminderEnabled: true,
                  status: 'PENDING',
                  requiresApproval: tpl.requiresApproval,
                  requirePhotoProof: tpl.requirePhotoProof,
                  timeBlock: tpl.timeBlock,
                  estimatedDurationMinutes: tpl.estimatedDurationMinutes,
                  requiredSupplyIds: tpl.requiredSupplyIds,
                  scheduledDaysOfWeek: tpl.scheduledDaysOfWeek || ALL_WEEKDAYS,
                  checklist: tpl.checklist,
                  attachments: [],
                });
                showBanner(`Added "${tpl.title}" from template`);
              }}
              className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface-variant)] hover:bg-[var(--accent-primary-soft)] text-xs font-medium whitespace-nowrap"
            >
              + {tpl.title}
            </button>
          ))}
        </div>

        {showTrash && deletedChores.length > 0 && (
          <div className="sanctuary-card rounded-2xl p-4 space-y-2 border-dashed">
            <div className="text-xs font-bold">Trash Bin (Restore Deleted Chores)</div>
            {deletedChores.map((c) => (
              <div key={c.id} className="flex items-center justify-between text-xs p-2 rounded-xl bg-[var(--bg-surface-variant)]">
                <span>{c.title}</span>
                <button
                  onClick={() => restoreDeletedChore(c.id)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Restore
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeChores.map((chore) => (
            <div key={chore.id} className="sanctuary-card rounded-3xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                      {chore.zone.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]">
                      {chore.recurrence} • {chore.dueTime}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      +{chore.points} pts
                    </span>
                  </div>
                  <h3 className="font-serif-display text-lg font-bold mt-1.5">{chore.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Assigned: <strong>{chore.assignedMemberName || 'Open for anyone to claim'}</strong> • Due {chore.dueDateString}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {chore.lastUndoSnapshot && (
                    <button
                      onClick={() => undoChoreCompletion(chore.id)}
                      title="Undo last completion"
                      className="p-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs hover:opacity-80"
                    >
                      <Undo2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => softDeleteChore(chore.id)}
                    title="Move to trash"
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {chore.checklist.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {chore.checklist.map((step) => (
                    <button
                      key={step.id}
                      onClick={() => toggleChoreChecklistItem(chore.id, step.id)}
                      className={`w-full flex items-center gap-2.5 p-2 rounded-xl text-left text-xs ${
                        step.isDone
                          ? 'bg-emerald-500/10 line-through opacity-75'
                          : 'bg-[var(--bg-surface-variant)]'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                          step.isDone ? 'bg-emerald-600 text-white' : 'border border-[var(--text-secondary)]'
                        }`}
                      >
                        {step.isDone && <Check className="w-3 h-3" />}
                      </div>
                      <span className="flex-1">{step.label}</span>
                      <span className="text-[10px] text-[var(--text-secondary)]">
                        {step.estimatedMinutes}m
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                {chore.assignmentMode === 'OPEN_CLAIM' && !chore.assignedMemberId ? (
                  <button
                    onClick={() => claimChoreAction(chore.id)}
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
                  >
                    Claim Chore
                  </button>
                ) : (
                  <span className="text-xs text-[var(--text-secondary)]">
                    ~{chore.estimatedDurationMinutes} min
                  </span>
                )}

                {chore.status === 'PENDING' && (
                  <button
                    onClick={() => completeChoreAction(chore.id)}
                    className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Complete & Rotate</span>
                  </button>
                )}
                {chore.status === 'AWAITING_APPROVAL' && (
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                    ⏳ Awaiting Parent Approval
                  </span>
                )}
                {chore.status === 'COMPLETED' && (
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    ✓ Completed
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTitle.trim()) return;
                saveChore({
                  id: `chore_${Date.now()}`,
                  title: newTitle.trim(),
                  description: '',
                  zone: newZone,
                  recurrence: newRecurrence,
                  assignmentMode: newMode,
                  assignedMemberId: newMode === 'OPEN_CLAIM' ? null : activeMember.id,
                  assignedMemberName: newMode === 'OPEN_CLAIM' ? '' : activeMember.name,
                  assignedMemberIds: newMode === 'OPEN_CLAIM' ? [] : [activeMember.id],
                  assignedMemberNames: newMode === 'OPEN_CLAIM' ? [] : [activeMember.name],
                  rotationMemberIds: state.members.map((m) => m.id),
                  rotationIndex: 0,
                  points: Number(newPoints) || 15,
                  dueDateString: todayIsoDate(),
                  dueTime: '19:00',
                  reminderEnabled: true,
                  status: 'PENDING',
                  requiresApproval: false,
                  timeBlock: 'EVENING',
                  estimatedDurationMinutes: 15,
                  requiredSupplyIds: [],
                  scheduledDaysOfWeek: ALL_WEEKDAYS,
                  checklist: [],
                  attachments: [],
                });
                setNewTitle('');
                setShowAddModal(false);
                showBanner('Created household chore');
              }}
              className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-6 space-y-4 shadow-2xl"
            >
              <h3 className="font-serif-display text-lg font-bold">New Household Chore</h3>
              <input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Chore title (e.g., Vacuum Staircase)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-variant)] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newZone}
                  onChange={(e) => setNewZone(e.target.value as ChoreZone)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
                >
                  <option value="KITCHEN">Kitchen</option>
                  <option value="DINING">Dining</option>
                  <option value="LIVING_ROOM">Living Room</option>
                  <option value="BATHROOM">Bathroom</option>
                  <option value="BEDROOMS">Bedrooms</option>
                  <option value="LAUNDRY">Laundry</option>
                  <option value="OUTDOOR">Outdoor</option>
                </select>
                <select
                  value={newRecurrence}
                  onChange={(e) => setNewRecurrence(e.target.value as ChoreRecurrence)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
                >
                  <option value="DAILY">Daily</option>
                  <option value="WEEKDAYS">Weekdays</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="ONCE">Once</option>
                </select>
                <select
                  value={newMode}
                  onChange={(e) => setNewMode(e.target.value as ChoreAssignmentMode)}
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
                >
                  <option value="SMART_ROTATION">Smart Rotation</option>
                  <option value="OPEN_CLAIM">Open Claim</option>
                  <option value="ASSIGNED_MEMBER">Fixed Member</option>
                </select>
                <input
                  type="number"
                  value={newPoints}
                  onChange={(e) => setNewPoints(e.target.value)}
                  placeholder="Points"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                >
                  Save Chore
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Tab 1: Schedule & Rotations
  if (activeTab === 1) {
    return (
      <div className="space-y-4">
        <h2 className="font-serif-display text-2xl font-bold">Weekly Chore Rotation Schedule</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ALL_WEEKDAYS.map((day) => {
            const matching = activeChores.filter((c) =>
              c.scheduledDaysOfWeek.length === 0 ? c.recurrence === 'DAILY' : c.scheduledDaysOfWeek.includes(day)
            );
            return (
              <div key={day} className="sanctuary-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-serif-display font-bold text-base">{day}</span>
                  <span className="text-xs text-[var(--text-secondary)]">{matching.length} tasks</span>
                </div>
                {matching.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-xl bg-[var(--bg-surface-variant)] text-xs">
                    <div className="font-semibold">{c.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {c.dueTime} • {c.assignedMemberName || 'Open Claim'}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Tab 2: Supplies & Manuals
  if (activeTab === 2) {
    const manualFiles = activeChores.flatMap((c) =>
      c.attachments.map((att) => ({ choreTitle: c.title, ...att }))
    );

    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-serif-display text-2xl font-bold">Cleaning Supplies & Appliance Manuals</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Tap stock badges to cycle levels, restock low supplies straight to Grocery List, and review appliance SOPs
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.choreSupplies.map((sup) => (
            <div key={sup.id} className="sanctuary-card rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span className="text-sm font-bold">{sup.name}</span>
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {sup.storageLocation} • {sup.quantity} {sup.unit}
                </div>
                {sup.notes && <div className="text-[11px] text-[var(--text-secondary)] mt-1">{sup.notes}</div>}
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <button
                  onClick={() =>
                    saveChoreSupply({ ...sup, stockLevel: nextStockLevel(sup.stockLevel) })
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    sup.stockLevel === 'LOW' || sup.stockLevel === 'EMPTY'
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {sup.stockLevel}
                </button>
                <button
                  onClick={() => restockSupplyToGrocery(sup)}
                  className="text-[11px] font-semibold text-[var(--accent-primary)] flex items-center gap-1 hover:underline"
                >
                  <ShoppingCart className="w-3 h-3" /> + Grocery
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="sanctuary-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpenText className="w-5 h-5 text-[var(--accent-primary)]" />
            <h3 className="font-serif-display text-lg font-bold">Home Appliance Manuals & SOP Vault</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {manualFiles.map((m) => (
              <div key={m.id} className="p-4 rounded-2xl bg-[var(--bg-surface-variant)] space-y-1.5">
                <div className="text-xs font-bold">{m.title}</div>
                <div className="text-[11px] text-[var(--accent-primary)] font-semibold">
                  {m.applianceModel || m.choreTitle}
                  {m.warrantyExpiryDate ? ` • Warranty thru ${m.warrantyExpiryDate}` : ''}
                </div>
                {m.sopNotes && (
                  <p className="text-xs text-[var(--text-secondary)] whitespace-pre-line">{m.sopNotes}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Tab 3: Review & Rewards
  return (
    <div className="space-y-6">
      {awaitingApproval.length > 0 && (
        <div className="sanctuary-card rounded-3xl p-5 space-y-3 border-amber-500/30">
          <h3 className="font-serif-display text-lg font-bold">
            Parent Approval Queue ({awaitingApproval.length})
          </h3>
          {awaitingApproval.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-surface-variant)]"
            >
              <div>
                <div className="text-sm font-bold">{c.title}</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Submitted by {c.completedByMemberName || 'Member'} • +{c.points} pts
                </div>
              </div>
              {actorGovernance.isFoundingCreator && (
                <button
                  onClick={() => approveChoreAction(c.id)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  Approve & Award Points
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sanctuary-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <h3 className="font-serif-display text-lg font-bold">Household Leaderboard</h3>
          </div>
          <div className="space-y-2">
            {leaderboard.map((stat, idx) => (
              <div
                key={stat.memberId}
                className="flex items-center justify-between p-3 rounded-2xl bg-[var(--bg-surface-variant)]"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="text-sm font-bold">{stat.memberName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {stat.completedCount} completed • {stat.streakDays}d streak
                    </div>
                  </div>
                </div>
                <span className="text-sm font-bold tabular-nums text-[var(--accent-primary)]">
                  {stat.pointsBalance} pts
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="sanctuary-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[var(--accent-primary)]" />
              <h3 className="font-serif-display text-lg font-bold">Family Reward Catalog</h3>
            </div>
            <span className="text-xs font-bold text-[var(--accent-primary)]">
              {activeMember.name}: {activeMember.pointsBalance} pts
            </span>
          </div>

          <div className="space-y-2">
            {state.choreRewards.map((rew) => (
              <div
                key={rew.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-surface-variant)]"
              >
                <div>
                  <div className="text-sm font-bold">{rew.title}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{rew.description}</div>
                </div>
                <button
                  onClick={() => redeemReward(rew)}
                  className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold shrink-0"
                >
                  {rew.pointCost} pts
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!rewardTitle.trim()) return;
              saveChoreReward({
                id: `rew_${Date.now()}`,
                title: rewardTitle.trim(),
                description: 'Custom family reward',
                pointCost: Number(rewardCost) || 50,
                iconKey: 'star',
                isAvailable: true,
                createdByName: activeMember.name,
              });
              setRewardTitle('');
            }}
            className="flex gap-2 pt-1"
          >
            <input
              value={rewardTitle}
              onChange={(e) => setRewardTitle(e.target.value)}
              placeholder="New reward..."
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
            />
            <input
              type="number"
              value={rewardCost}
              onChange={(e) => setRewardCost(e.target.value)}
              className="w-20 px-3 py-2 rounded-xl bg-[var(--bg-surface-variant)] text-xs"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
            >
              Add
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
