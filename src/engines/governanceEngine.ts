import type {
  ActorGovernanceContext,
  FamilyMember,
  GovernanceSpace,
  HouseholdMemberRole,
  SpacePermission,
} from '../types';

export const ALL_GOVERNANCE_SPACES: GovernanceSpace[] = [
  'KITCHEN',
  'CHORES',
  'WARDROBE',
  'BODY_CARE',
  'LIBRARY_GROWTH',
  'RELATIONSHIPS',
  'CALENDAR_EVENTS',
  'MAINTENANCE',
  'WISHLISTS',
  'BUDGET_FINANCE',
  'PRINT_EXPORT',
  'SETTINGS_ADMIN',
];

export function defaultPermissionsForRole(
  role: HouseholdMemberRole
): Record<GovernanceSpace, SpacePermission> {
  const full: SpacePermission = {
    canView: true,
    canCreate: true,
    canCheckOff: true,
    canEditOrDelete: true,
  };
  const contrib: SpacePermission = {
    canView: true,
    canCreate: true,
    canCheckOff: true,
    canEditOrDelete: false,
  };
  const checkOnly: SpacePermission = {
    canView: true,
    canCreate: false,
    canCheckOff: true,
    canEditOrDelete: false,
  };
  const viewOnly: SpacePermission = {
    canView: true,
    canCreate: false,
    canCheckOff: false,
    canEditOrDelete: false,
  };

  const out = {} as Record<GovernanceSpace, SpacePermission>;
  for (const space of ALL_GOVERNANCE_SPACES) {
    if (role === 'ADMIN') {
      out[space] = { ...full };
    } else if (role === 'MEMBER') {
      out[space] =
        space === 'SETTINGS_ADMIN' || space === 'BUDGET_FINANCE'
          ? { ...viewOnly }
          : { ...full };
    } else if (role === 'CHILD') {
      out[space] =
        space === 'CHORES' || space === 'LIBRARY_GROWTH' || space === 'WISHLISTS'
          ? { ...contrib }
          : space === 'SETTINGS_ADMIN' || space === 'BUDGET_FINANCE'
          ? { canView: false, canCreate: false, canCheckOff: false, canEditOrDelete: false }
          : { ...checkOnly };
    } else {
      out[space] =
        space === 'SETTINGS_ADMIN' || space === 'BUDGET_FINANCE' || space === 'RELATIONSHIPS'
          ? { canView: false, canCreate: false, canCheckOff: false, canEditOrDelete: false }
          : { ...viewOnly };
    }
  }
  return out;
}

export function inferRoleFromMember(member: FamilyMember | undefined, index: number): HouseholdMemberRole {
  if (!member) return 'GUEST';
  const lower = member.role.toLowerCase();
  if (lower.includes('admin') || lower.includes('parent') || index === 0) return 'ADMIN';
  if (lower.includes('child') || lower.includes('kid')) return 'CHILD';
  if (lower.includes('guest')) return 'GUEST';
  return 'MEMBER';
}

export function resolveActorGovernance(
  member: FamilyMember | undefined,
  memberIndex: number,
  overrides: Record<string, Partial<Record<GovernanceSpace, SpacePermission>>>
): ActorGovernanceContext {
  const role = inferRoleFromMember(member, memberIndex);
  const base = defaultPermissionsForRole(role);
  const memberOverrides = member ? overrides[member.id] : undefined;
  const merged = { ...base };
  if (memberOverrides) {
    for (const [sp, perm] of Object.entries(memberOverrides)) {
      if (perm) merged[sp as GovernanceSpace] = perm;
    }
  }
  return {
    memberId: member?.id || 'guest',
    memberName: member?.name || 'Household Guest',
    role,
    isFoundingCreator: memberIndex === 0 || role === 'ADMIN',
    permissions: merged,
  };
}
