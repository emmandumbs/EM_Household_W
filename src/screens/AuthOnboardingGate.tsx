import React, { useState } from 'react';
import { ArrowRight, KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { useFamilyOS } from '../store/FamilyOSContext';
import type { HouseholdMemberRole } from '../types';

export const AuthOnboardingGate: React.FC = () => {
  const { state, signInAccount, setLaunchStage, showBanner } = useFamilyOS();
  const [mode, setMode] = useState<'GUEST' | 'CREATE_LOCAL' | 'JOIN_HOUSEHOLD'>('GUEST');
  const [displayName, setDisplayName] = useState('');
  const [householdName, setHouseholdName] = useState(state.householdName);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [role, setRole] = useState<HouseholdMemberRole>('ADMIN');

  const handleGuestContinue = () => {
    setLaunchStage('WORKSPACE');
    showBanner(`Entered ${state.householdName}`);
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    signInAccount(
      {
        id: `acc_${Date.now()}`,
        username: displayName.trim().toLowerCase().replace(/\s+/g, '_'),
        displayName: displayName.trim(),
        email: `${displayName.trim().toLowerCase().replace(/\s+/g, '.')}@familyos.local`,
        role,
        pinHash: '',
        createdAtMillis: Date.now(),
      },
      householdName
    );
  };

  const handleJoinCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput.trim()) return;
    setLaunchStage('WORKSPACE');
    showBanner(`Joined household workspace (${inviteCodeInput.trim().toUpperCase()})`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-lg w-full sanctuary-card rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <img
            src="/assets/images/royal_indigo_sanctuary_icon_1795903993901.webp"
            alt="FamilyOS"
            className="w-12 h-12 rounded-2xl shadow-md object-cover"
          />
          <div>
            <h1 className="font-serif-display text-2xl font-bold">
              Welcome to {state.appBranding.customAppName}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Local Household Sanctuary • {state.householdName}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setMode('GUEST')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold ${
              mode === 'GUEST'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                : 'bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]'
            }`}
          >
            Quick Local
          </button>
          <button
            onClick={() => setMode('CREATE_LOCAL')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold ${
              mode === 'CREATE_LOCAL'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                : 'bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]'
            }`}
          >
            New Account
          </button>
          <button
            onClick={() => setMode('JOIN_HOUSEHOLD')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold ${
              mode === 'JOIN_HOUSEHOLD'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                : 'bg-[var(--bg-surface-variant)] text-[var(--text-secondary)]'
            }`}
          >
            Invite Code
          </button>
        </div>

        {mode === 'GUEST' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[var(--bg-surface-variant)] space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>Private On-Device Sanctuary Mode</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                All recipes, pantry inventory, chores, wardrobe, body care routines, library books,
                and family budgets persist securely in your browser storage with instant JSON backup.
              </p>
            </div>
            <button
              onClick={handleGuestContinue}
              className="w-full py-3 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90"
            >
              <span>Continue to {state.householdName}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {mode === 'CREATE_LOCAL' && (
          <form onSubmit={handleCreateAccount} className="space-y-3">
            <div>
              <label className="block text-xs font-medium mb-1">Your Display Name</label>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Maya Chen"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Household Name</label>
              <input
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Household Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as HouseholdMemberRole)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="ADMIN">Admin / Parent</option>
                <option value="MEMBER">Adult Member</option>
                <option value="CHILD">Child Member</option>
                <option value="GUEST">Caregiver / Guest</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-sm font-semibold flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Local Profile & Enter</span>
            </button>
          </form>
        )}

        {mode === 'JOIN_HOUSEHOLD' && (
          <form onSubmit={handleJoinCode} className="space-y-3">
            <div>
              <label className="block text-xs font-medium mb-1">8-Character Invite Code</label>
              <input
                required
                value={inviteCodeInput}
                onChange={(e) => setInviteCodeInput(e.target.value)}
                placeholder={`Try ${state.householdInviteCode}`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-variant)] border border-[var(--border-subtle)] text-sm uppercase tracking-wider"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-sm font-semibold flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              <span>Join Household Sanctuary</span>
            </button>
          </form>
        )}

        <button
          onClick={() => setLaunchStage('COVER')}
          className="w-full text-center text-xs text-[var(--text-secondary)] hover:underline"
        >
          Back to Sanctuary Portal
        </button>
      </div>
    </div>
  );
};
