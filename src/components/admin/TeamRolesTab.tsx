import React, { useEffect, useState } from 'react';
import { AdminInviteRecord, AdminRole, AdminUserRecord } from '../../types';
import {
  addAdminMemberOrInvite,
  ADMIN_ROLE_DEFINITIONS,
  deleteAdminInviteFromSupabase,
  deleteAdminUserFromSupabase,
  fetchAdminDirectorySnapshot,
  PRIMARY_ADMIN_EMAIL,
  updateAdminInvite,
  updateAdminUserRoleOrStatus,
  VALID_ADMIN_ROLES
} from '../../services/supabaseService';
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  MailPlus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX
} from 'lucide-react';

interface TeamRolesTabProps {
  currentUserUid: string;
  currentUserRole: AdminRole;
  initialUsers?: AdminUserRecord[];
  initialInvites?: AdminInviteRecord[];
  onRefreshTeam?: () => Promise<void> | void;
}

export const TeamRolesTab: React.FC<TeamRolesTabProps> = ({
  currentUserUid,
  currentUserRole,
  initialUsers,
  initialInvites,
  onRefreshTeam
}) => {
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>(initialUsers || []);
  const [invites, setInvites] = useState<AdminInviteRecord[]>(initialInvites || []);
  const [loading, setLoading] = useState(!(initialUsers && initialUsers.length > 0));
  const [loadError, setLoadError] = useState('');

  // Add Member Form
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [roleInput, setRoleInput] = useState<AdminRole>('catalog_manager');
  const [uidInput, setUidInput] = useState('');
  const [showUidField, setShowUidField] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Feedback & Filtering
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | AdminRole>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialUsers) setAdminUsers(initialUsers);
  }, [initialUsers]);

  useEffect(() => {
    if (initialInvites) setInvites(initialInvites);
  }, [initialInvites]);

  const reloadTeamFromServer = async () => {
    if (currentUserRole !== 'admin') {
      setLoading(false);
      return;
    }
    try {
      setLoadError('');
      const snap = await fetchAdminDirectorySnapshot();
      setAdminUsers(snap.admins || []);
      setInvites(snap.invites || []);
      await onRefreshTeam?.();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load team directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reloadTeamFromServer();
  }, [currentUserRole]);

  const handleCopyUid = (uid: string) => {
    navigator.clipboard?.writeText(uid);
    setCopiedId(uid);
    setTimeout(() => setCopiedId((prev) => (prev === uid ? null : prev)), 1500);
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const cleanEmail = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setNotice({ type: 'error', text: 'Please enter a valid Google email address.' });
      return;
    }

    setSubmitting(true);
    try {
      // If member already has an active/suspended UID doc by that email and no explicit UID entered, update it directly too
      const existingByEmail = adminUsers.find(
        (u) => u.email.trim().toLowerCase() === cleanEmail
      );

      if (existingByEmail && !uidInput.trim()) {
        if (
          (existingByEmail.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() ||
          existingByEmail.uid === currentUserUid
        ) {
          throw new Error('The active primary Super Admin role cannot be downgraded.');
        }
        await updateAdminUserRoleOrStatus(existingByEmail.uid, {
          role: roleInput,
          active: true,
          ...(nameInput.trim() ? { displayName: nameInput.trim() } : {})
        });
        setNotice({
          type: 'success',
          text: `Updated existing team account (${cleanEmail}) to ${ADMIN_ROLE_DEFINITIONS[roleInput].label}.`
        });
      } else {
        const res = await addAdminMemberOrInvite({
          email: cleanEmail,
          displayName: nameInput.trim() || undefined,
          role: roleInput,
          uid: uidInput.trim() || undefined
        });

        setNotice({
          type: 'success',
          text:
            res.mode === 'direct_uid'
              ? `Added ${cleanEmail} (${ADMIN_ROLE_DEFINITIONS[roleInput].label}) directly by User ID. They can sign in at /admin using their email and password.`
              : `Role saved for ${cleanEmail} (${ADMIN_ROLE_DEFINITIONS[roleInput].label}). To give them a password right away without email links, create this email + password in Supabase Dashboard → Authentication → Users (with Auto Confirm User enabled) and share those credentials.`
        });
      }

      await reloadTeamFromServer();
      setEmailInput('');
      setNameInput('');
      setUidInput('');
      setShowUidField(false);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to add team member.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateUserRole = async (member: AdminUserRecord, nextRole: AdminRole) => {
    setNotice(null);
    setBusyId(member.uid);
    try {
      await updateAdminUserRoleOrStatus(member.uid, { role: nextRole });
      await reloadTeamFromServer();
      setNotice({
        type: 'success',
        text: `${member.email} role changed to ${ADMIN_ROLE_DEFINITIONS[nextRole].label}.`
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update role.'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleUserActive = async (member: AdminUserRecord) => {
    setNotice(null);
    setBusyId(member.uid);
    try {
      await updateAdminUserRoleOrStatus(member.uid, { active: !member.active });
      await reloadTeamFromServer();
      setNotice({
        type: 'success',
        text: `${member.email} access ${!member.active ? 'activated' : 'suspended'}.`
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update account status.'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveUser = async (member: AdminUserRecord) => {
    setNotice(null);
    setBusyId(member.uid);
    try {
      await deleteAdminUserFromSupabase(member.uid);
      await reloadTeamFromServer();
      setNotice({
        type: 'success',
        text: `Removed admin access for ${member.email}.`
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to remove team member.'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateInviteRole = async (invite: AdminInviteRecord, nextRole: AdminRole) => {
    setNotice(null);
    setBusyId(invite.id);
    try {
      await updateAdminInvite(invite.id, { role: nextRole });
      if (invite.claimedByUid) {
        await updateAdminUserRoleOrStatus(invite.claimedByUid, { role: nextRole });
      }
      await reloadTeamFromServer();
      setNotice({
        type: 'success',
        text: `Updated ${invite.email} to ${ADMIN_ROLE_DEFINITIONS[nextRole].label}.`
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update invitation.'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleInviteActive = async (invite: AdminInviteRecord) => {
    setNotice(null);
    setBusyId(invite.id);
    try {
      await updateAdminInvite(invite.id, { active: !invite.active });
      await reloadTeamFromServer();
      setNotice({
        type: 'success',
        text: `Invitation for ${invite.email} ${!invite.active ? 'reactivated' : 'revoked'}.`
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update invitation status.'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteInvite = async (invite: AdminInviteRecord) => {
    setNotice(null);
    setBusyId(invite.id);
    try {
      await deleteAdminInviteFromSupabase(invite.id);
      await reloadTeamFromServer();
      setNotice({
        type: 'success',
        text: `Deleted invitation for ${invite.email}.`
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete invitation.'
      });
    } finally {
      setBusyId(null);
    }
  };

  if (currentUserRole !== 'admin') {
    return (
      <div className="p-6 rounded-2xl bg-[#121214] border border-[#26272B] text-xs text-[#A8AAB0]">
        Team &amp; Roles administration is reserved for Super Admin accounts.
      </div>
    );
  }

  const queryText = searchTerm.trim().toLowerCase();
  const filteredUsers = adminUsers.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (!queryText) return true;
    return (
      u.email.toLowerCase().includes(queryText) ||
      (u.displayName || '').toLowerCase().includes(queryText) ||
      u.uid.toLowerCase().includes(queryText)
    );
  });

  const pendingOrUnclaimedInvites = invites.filter((inv) => {
    if (roleFilter !== 'all' && inv.role !== roleFilter) return false;
    if (!queryText) return true;
    return (
      inv.email.toLowerCase().includes(queryText) ||
      (inv.displayName || '').toLowerCase().includes(queryText)
    );
  });

  return (
    <div className="space-y-6 text-left text-[#F8F8F7]">
      {/* Role Capability Reference Grid */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="font-cinzel text-base font-semibold text-[#FFFFFF]">
              PERZAURA Access Roles
            </h3>
            <p className="text-xs text-[#A8AAB0]">
              Permissions are enforced in both the Admin Portal interface and Supabase Row Level Security (RLS).
            </p>
          </div>
          <span className="text-xs text-[#A8AAB0] tabular-nums">
            {adminUsers.filter((u) => u.active).length} active accounts · {invites.filter((i) => i.active && !i.claimedByUid).length} pending invites
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {VALID_ADMIN_ROLES.map((rKey) => {
            const meta = ADMIN_ROLE_DEFINITIONS[rKey];
            const count = adminUsers.filter((u) => u.role === rKey && u.active).length;
            const isSelectedForNew = roleInput === rKey;
            return (
              <button
                key={rKey}
                type="button"
                onClick={() => setRoleInput(rKey)}
                className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between space-y-3 ${
                  isSelectedForNew
                    ? 'bg-[#17171A] border-[#C5A059]'
                    : 'bg-[#121214] border-[#26272B] hover:border-[#C5A059]/60'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-cinzel font-semibold text-[#FFFFFF]">
                      {meta.label}
                    </span>
                    <span className="text-[11px] text-[#A8AAB0] tabular-nums">
                      {count} active
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A8AAB0] leading-relaxed">
                    {meta.summary}
                  </p>
                </div>

                <ul className="space-y-1 pt-2 border-t border-[#26272B] text-[11px] text-[#F8F8F7]/85">
                  {meta.permissions.map((perm, idx) => (
                    <li key={idx} className="leading-snug">
                      · {perm}
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>
      </section>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
            notice.type === 'success'
              ? 'bg-[#121214] border-[#C5A059] text-[#FFFFFF]'
              : 'bg-red-950/40 border-red-700/50 text-red-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs underline ml-4 cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {loadError && (
        <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-700/50 text-xs text-red-200">
          {loadError}
        </div>
      )}

      {/* Add New Team Member Form */}
      <form
        onSubmit={handleAddMember}
        className="p-5 sm:p-6 rounded-2xl bg-[#121214] border border-[#26272B] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#26272B] pb-3">
          <div className="flex items-center space-x-2">
            <UserPlus className="w-4 h-4 text-[#C5A059]" />
            <h4 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
              Add Admin User or Assign Role
            </h4>
          </div>
          <button
            type="button"
            onClick={() => setShowUidField((v) => !v)}
            className="text-[11px] text-[#A8AAB0] hover:text-[#FFFFFF] hover:underline inline-flex items-center space-x-1 cursor-pointer self-start sm:self-auto"
          >
            <KeyRound className="w-3 h-3" />
            <span>{showUidField ? 'Hide Optional UUID Field' : 'Know Supabase User ID? Bind Directly'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          <div className="md:col-span-4">
            <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
              Staff Email Address *
            </label>
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="colleague@gmail.com"
              className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-xl px-3.5 py-2.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
              Name / Title (Optional)
            </label>
            <input
              type="text"
              maxLength={80}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="e.g. Nadia Perera"
              className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-xl px-3.5 py-2.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
              Assigned Role
            </label>
            <select
              value={roleInput}
              onChange={(e) => setRoleInput(e.target.value as AdminRole)}
              className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-xl px-3.5 py-2.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
            >
              {VALID_ADMIN_ROLES.map((rKey) => (
                <option key={rKey} value={rKey}>
                  {ADMIN_ROLE_DEFINITIONS[rKey].label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-semibold text-xs uppercase tracking-[0.14em] inline-flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap transition-colors"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <MailPlus className="w-3.5 h-3.5 text-[#C5A059]" />
              )}
              <span>{submitting ? 'Saving...' : 'Grant Access'}</span>
            </button>
          </div>
        </div>

        {showUidField && (
          <div className="pt-2">
            <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
              Supabase Auth User UUID (Optional — Leave Empty to Auto-Claim on First Sign-In)
            </label>
            <input
              type="text"
              value={uidInput}
              onChange={(e) => setUidInput(e.target.value)}
              placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
              className="w-full max-w-md bg-[#0B0B0C] border border-[#26272B] rounded-xl px-3.5 py-2 text-xs font-mono text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
            />
          </div>
        )}

        <p className="text-[11px] text-[#A8AAB0] leading-relaxed">
          Fastest setup (no Google OAuth or email links needed): click <span className="text-[#FFFFFF]">Grant Access</span> here, then create the same email and a password in{' '}
          <span className="text-[#FFFFFF]">Supabase Dashboard → Authentication → Users → Add user</span> with{' '}
          <span className="text-[#FFFFFF]">Auto Confirm User</span> turned on. Share those credentials and they can sign in immediately at <span className="font-mono text-[#FFFFFF]">/admin</span>.
        </p>
      </form>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#A8AAB0]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter team by email, name, or UID..."
            className="w-full bg-[#121214] border border-[#26272B] rounded-xl pl-9 pr-4 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#121214] border border-[#26272B] overflow-x-auto">
          <button
            type="button"
            onClick={() => setRoleFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-[11px] whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
              roleFilter === 'all'
                ? 'bg-[#0B0B0C] border-[#C5A059] text-[#FFFFFF] font-semibold'
                : 'border-transparent text-[#A8AAB0] hover:text-[#FFFFFF]'
            }`}
          >
            All Roles
          </button>
          {VALID_ADMIN_ROLES.map((rKey) => (
            <button
              key={rKey}
              type="button"
              onClick={() => setRoleFilter(rKey)}
              className={`px-3 py-1.5 rounded-lg text-[11px] whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                roleFilter === rKey
                  ? 'bg-[#0B0B0C] border-[#C5A059] text-[#FFFFFF] font-semibold'
                  : 'border-transparent text-[#A8AAB0] hover:text-[#FFFFFF]'
              }`}
            >
              {ADMIN_ROLE_DEFINITIONS[rKey].label}
            </button>
          ))}
        </div>
      </div>

      {/* Active Team Accounts Table */}
      <section className="rounded-2xl bg-[#121214] border border-[#26272B] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#26272B] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-[#C5A059]" />
            <h4 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
              Registered Admin Accounts ({filteredUsers.length})
            </h4>
          </div>
          <span className="text-[11px] text-[#A8AAB0]">Table: admins</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#A8AAB0] space-y-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#C5A059] mx-auto" />
            <p>Loading team directory...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-6 text-xs text-[#A8AAB0]">
            No registered admin accounts match the current filter.
          </div>
        ) : (
          <div className="divide-y divide-[#26272B]">
            {filteredUsers.map((member) => {
              const isPrimaryOwner =
                (member.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
              const isSelf = member.uid === currentUserUid;
              const isProtected = isPrimaryOwner || isSelf;
              const isBusy = busyId === member.uid;

              return (
                <div
                  key={member.uid}
                  className="px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#17171A] transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#FFFFFF]">
                        {member.displayName || member.email}
                      </span>
                      {member.displayName && (
                        <>
                          <span aria-hidden="true" className="text-[#26272B]">
                            ·
                          </span>
                          <span className="text-[#A8AAB0]">{member.email}</span>
                        </>
                      )}
                      {isPrimaryOwner && (
                        <>
                          <span aria-hidden="true" className="text-[#26272B]">
                            ·
                          </span>
                          <span className="text-[#C5A059]">Primary Owner</span>
                        </>
                      )}
                      {isSelf && !isPrimaryOwner && (
                        <>
                          <span aria-hidden="true" className="text-[#26272B]">
                            ·
                          </span>
                          <span className="text-[#FFFFFF]">Current Session</span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#A8AAB0]">
                      <button
                        type="button"
                        onClick={() => handleCopyUid(member.uid)}
                        className="font-mono hover:text-[#FFFFFF] inline-flex items-center space-x-1 cursor-pointer"
                        title="Copy User ID"
                      >
                        <span>UID: {member.uid}</span>
                        {copiedId === member.uid ? (
                          <Check className="w-3 h-3 text-[#C5A059]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span className={member.active ? 'text-[#FFFFFF]' : 'text-red-400'}>
                        {member.active ? 'Active' : 'Suspended'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={member.role}
                      disabled={isProtected || isBusy}
                      onChange={(e) => handleUpdateUserRole(member, e.target.value as AdminRole)}
                      aria-label={`Role for ${member.email}`}
                      className="bg-[#0B0B0C] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF] disabled:opacity-50"
                    >
                      {VALID_ADMIN_ROLES.map((rKey) => (
                        <option key={rKey} value={rKey}>
                          {ADMIN_ROLE_DEFINITIONS[rKey].label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={isProtected || isBusy}
                      onClick={() => handleToggleUserActive(member)}
                      className="px-3 py-1.5 rounded-lg bg-[#0B0B0C] border border-[#26272B] text-xs text-[#FFFFFF] hover:border-[#C5A059] inline-flex items-center space-x-1.5 disabled:opacity-40 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      {member.active ? (
                        <>
                          <UserX className="w-3.5 h-3.5 text-[#A8AAB0]" />
                          <span>Suspend</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-[#C5A059]" />
                          <span>Activate</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isProtected || isBusy}
                      onClick={() => handleRemoveUser(member)}
                      aria-label={`Remove ${member.email}`}
                      className="p-2 rounded-lg bg-[#0B0B0C] border border-[#26272B] text-red-400 hover:text-red-300 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Email Invitations Section */}
      <section className="rounded-2xl bg-[#121214] border border-[#26272B] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#26272B] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MailPlus className="w-4 h-4 text-[#C5A059]" />
            <h4 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
              Email Role Invitations ({pendingOrUnclaimedInvites.length})
            </h4>
          </div>
          <span className="text-[11px] text-[#A8AAB0]">Table: admin_invites</span>
        </div>

        {pendingOrUnclaimedInvites.length === 0 ? (
          <div className="p-6 text-xs text-[#A8AAB0]">
            No email invitations created yet. Add a colleague&apos;s email above to invite them with a specific role.
          </div>
        ) : (
          <div className="divide-y divide-[#26272B]">
            {pendingOrUnclaimedInvites.map((inv) => {
              const isBusy = busyId === inv.id;
              return (
                <div
                  key={inv.id}
                  className="px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#17171A] transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#FFFFFF]">
                        {inv.displayName ? `${inv.displayName} · ${inv.email}` : inv.email}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#A8AAB0]">
                      <span className={inv.active ? 'text-[#FFFFFF]' : 'text-red-400'}>
                        {inv.active ? 'Invite Active' : 'Revoked'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {inv.claimedByUid
                          ? `Claimed (UID: ${inv.claimedByUid.slice(0, 10)}…)`
                          : 'Awaiting first admin sign-in'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={inv.role}
                      disabled={isBusy}
                      onChange={(e) => handleUpdateInviteRole(inv, e.target.value as AdminRole)}
                      aria-label={`Invite role for ${inv.email}`}
                      className="bg-[#0B0B0C] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF]"
                    >
                      {VALID_ADMIN_ROLES.map((rKey) => (
                        <option key={rKey} value={rKey}>
                          {ADMIN_ROLE_DEFINITIONS[rKey].label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleInviteActive(inv)}
                      className="px-3 py-1.5 rounded-lg bg-[#0B0B0C] border border-[#26272B] text-xs text-[#FFFFFF] hover:border-[#C5A059] cursor-pointer whitespace-nowrap transition-colors"
                    >
                      {inv.active ? 'Revoke' : 'Reactivate'}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteInvite(inv)}
                      aria-label={`Delete invite for ${inv.email}`}
                      className="p-2 rounded-lg bg-[#0B0B0C] border border-[#26272B] text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
