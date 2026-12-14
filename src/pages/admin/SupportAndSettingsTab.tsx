import React, { useEffect, useMemo, useState } from 'react';
import { Lock, Save, Ticket } from 'lucide-react';
import { useNetwork } from '../../context/NetworkContext';
import { EmptyState, StatusIndicator } from '../../components/ui/Primitives';
import {
  addTicketMessage,
  fetchSupportTickets,
  fetchTicketMessages,
  updateSupportTicket,
} from '../../services/firestoreStore';
import type {
  PermissionKey,
  SupportMessage,
  SupportTicket,
  TicketStatus,
  WebsiteSettings,
} from '../../types/network';

const ALL_PERMISSIONS: Array<{ key: PermissionKey; label: string }> = [
  { key: 'view_dashboard', label: 'View Admin Dashboard' },
  { key: 'manage_visual_editor', label: 'Visual Website Editor' },
  { key: 'manage_game_modes', label: 'Game Modes CRUD' },
  { key: 'manage_server_config', label: 'Server Config & APIs' },
  { key: 'manage_players', label: 'Player Management' },
  { key: 'manage_leaderboards', label: 'Leaderboard Settings' },
  { key: 'manage_announcements', label: 'Announcements & News' },
  { key: 'manage_staff', label: 'Staff Roster' },
  { key: 'manage_events', label: 'Events & Winners' },
  { key: 'manage_support', label: 'Support Tickets' },
  { key: 'manage_global_settings', label: 'Global Settings' },
  { key: 'manage_rbac', label: 'Roles & Permissions (Super Admin)' },
];

type SettingsSubTab = 'support' | 'global' | 'rbac';

export const SupportAndSettingsTab: React.FC<{
  initialSection?: SettingsSubTab;
}> = ({ initialSection = 'support' }) => {
  const {
    user,
    isAdmin,
    hasPermission,
    settings,
    publishSettings,
    roles,
    saveRoleDefinition,
    auditLogs,
    showToast,
  } = useNetwork();

  const allowedTabs = useMemo(() => {
    const items: Array<{ id: SettingsSubTab; label: string; allowed: boolean }> = [
      { id: 'support', label: 'Support Management', allowed: !isAdmin || hasPermission('manage_support') },
      { id: 'global', label: 'Global Settings', allowed: !isAdmin || hasPermission('manage_global_settings') },
      { id: 'rbac', label: 'Roles, Permissions & Audit Log', allowed: !isAdmin || hasPermission('manage_rbac') },
    ];
    return items.filter((i) => i.allowed);
  }, [isAdmin, hasPermission]);

  const [subTab, setSubTab] = useState<SettingsSubTab>(initialSection);
  const [globalForm, setGlobalForm] = useState<WebsiteSettings>(settings);

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [staffReply, setStaffReply] = useState('');

  useEffect(() => {
    if (allowedTabs.some((t) => t.id === initialSection)) {
      setSubTab(initialSection);
    } else if (allowedTabs.length > 0) {
      setSubTab(allowedTabs[0].id);
    }
  }, [initialSection, allowedTabs]);

  useEffect(() => {
    setGlobalForm(settings);
  }, [settings]);

  const canManageSupport = Boolean(user && isAdmin && hasPermission('manage_support'));

  useEffect(() => {
    if (!canManageSupport || !user) {
      setTickets([]);
      return;
    }
    void fetchSupportTickets(true, user.uid)
      .then(setTickets)
      .catch(() => setTickets([]));
  }, [canManageSupport, user]);

  useEffect(() => {
    if (!selectedTicket) {
      setMessages([]);
      return;
    }
    void fetchTicketMessages(selectedTicket.id)
      .then(setMessages)
      .catch(() => setMessages([]));
  }, [selectedTicket]);

  const handleSaveGlobal = async (e: React.FormEvent) => {
    e.preventDefault();
    await publishSettings(globalForm);
  };

  const handleToggleRolePerm = async (roleId: string, perm: PermissionKey) => {
    const target = roles.find((r) => r.id === roleId);
    if (!target) return;
    if (target.name === 'Super Admin') {
      showToast('Super Admin always retains full permissions.');
      return;
    }
    const exists = target.permissions.includes(perm);
    const nextPerms = exists
      ? target.permissions.filter((p) => p !== perm)
      : [...target.permissions, perm];
    await saveRoleDefinition({ ...target, permissions: nextPerms });
  };

  const handleStaffReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedTicket || !staffReply.trim()) return;
    if (selectedTicket.status === 'Closed') {
      showToast('Reopen the ticket before sending a new reply.');
      return;
    }
    await addTicketMessage(
      selectedTicket.id,
      user.uid,
      user.displayName || user.email || 'Staff',
      true,
      staffReply.trim(),
    );
    setStaffReply('');
    const refreshed = await fetchTicketMessages(selectedTicket.id);
    setMessages(refreshed);
    showToast('Staff reply sent.');
  };

  const handleTicketStatus = async (ticket: SupportTicket, status: TicketStatus) => {
    await updateSupportTicket(ticket.id, { status });
    setTickets((prev) => prev.map((t) => (t.id === ticket.id ? { ...t, status } : t)));
    setSelectedTicket((prev) => (prev && prev.id === ticket.id ? { ...prev, status } : prev));
    showToast(`Ticket status updated to ${status}.`);
  };

  return (
    <div className="space-y-6">
      <nav aria-label="Support and settings subsections" className="flex overflow-x-auto border-b border-white/[0.08] gap-6">
        {allowedTabs.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              style={active ? { borderColor: 'var(--sc-primary)' } : undefined}
              className={`border-b-2 pb-3 pt-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-[#F8FAFC]' : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* Support Management */}
      {subTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
          <div className="lg:col-span-4 p-5 space-y-3">
            <div className="flex items-center gap-2 border-b border-white/[0.08] pb-2.5">
              <Ticket style={{ color: 'var(--sc-accent)' }} className="h-4 w-4" />
              <h2 className="font-display text-sm font-bold text-[#F8FAFC]">
                Support Queue ({tickets.length})
              </h2>
            </div>
            {tickets.length === 0 ? (
              <EmptyState
                title={canManageSupport ? 'Queue is clear' : 'Sign in for support queue'}
                description={
                  canManageSupport
                    ? 'No player support tickets have been opened yet.'
                    : 'Sign in with Support Staff or Super Admin permissions to view and reply to tickets.'
                }
              />
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {tickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicket(t)}
                    className={`w-full px-3 py-3 text-left transition-colors cursor-pointer ${
                      selectedTicket?.id === t.id ? 'bg-white/[0.05]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-2 text-xs text-[#94A3B8]">
                      <span>{t.category}</span>
                      <StatusIndicator label={t.status} />
                    </div>
                    <p className="mt-1 font-semibold text-xs text-[#F8FAFC] truncate">{t.subject}</p>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">By {t.ownerName}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-8 p-6 flex flex-col justify-between min-h-[320px]">
            {selectedTicket ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                      {selectedTicket.subject}
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      {selectedTicket.category} · Opened by {selectedTicket.ownerName}
                    </p>
                  </div>
                  <select
                    aria-label="Ticket status"
                    value={selectedTicket.status}
                    onChange={(e) =>
                      void handleTicketStatus(selectedTicket, e.target.value as TicketStatus)
                    }
                    className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-1.5 text-xs text-[#F8FAFC]"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <div className="my-4 space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-md border p-3 text-xs ${
                        m.isStaff
                          ? 'border-indigo-400/30 bg-indigo-500/10'
                          : 'border-white/[0.08] bg-[var(--sc-bg)]'
                      }`}
                    >
                      <p className="font-semibold text-[#F8FAFC]">
                        {m.authorName}{' '}
                        {m.isStaff && <span style={{ color: 'var(--sc-accent)' }}>(Staff)</span>}
                      </p>
                      <p className="text-[#CBD5E1] mt-1 leading-relaxed">{m.body}</p>
                    </div>
                  ))}
                </div>

                {selectedTicket.status === 'Closed' ? (
                  <p className="text-xs text-[#94A3B8]">
                    This ticket is closed. Change the status above to reopen replies.
                  </p>
                ) : (
                  <form onSubmit={handleStaffReply} className="flex gap-2">
                    <input
                      type="text"
                      value={staffReply}
                      onChange={(e) => setStaffReply(e.target.value)}
                      placeholder="Send official staff response..."
                      aria-label="Staff ticket reply"
                      className="flex-1 min-w-0 rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs text-[#F8FAFC]"
                    />
                    <button
                      type="submit"
                      style={{ backgroundColor: settings.primaryColor }}
                      className="rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Reply
                    </button>
                  </form>
                )}
              </>
            ) : (
              <p className="text-sm text-[#94A3B8] m-auto text-center">
                Select a ticket from the queue to inspect messages, assign status, and reply.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Global Settings */}
      {subTab === 'global' && (
        <form
          onSubmit={handleSaveGlobal}
          className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-6 space-y-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Global Network Settings</h2>
            <button
              type="submit"
              style={{ backgroundColor: globalForm.primaryColor }}
              className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer self-start sm:self-auto"
            >
              <Save className="h-3.5 w-3.5" />
              Save Global Settings
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="gs-tz" className="block text-xs text-[#94A3B8] mb-1">
                Website Timezone
              </label>
              <input
                id="gs-tz"
                type="text"
                value={globalForm.timezone}
                onChange={(e) => setGlobalForm({ ...globalForm, timezone: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="gs-email" className="block text-xs text-[#94A3B8] mb-1">
                Support Contact Email Display
              </label>
              <input
                id="gs-email"
                type="email"
                value={globalForm.integrations.emailSupportAddress}
                onChange={(e) =>
                  setGlobalForm({
                    ...globalForm,
                    integrations: { ...globalForm.integrations, emailSupportAddress: e.target.value },
                  })
                }
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="gs-ga" className="block text-xs text-[#94A3B8] mb-1">
                Analytics Measurement ID (optional)
              </label>
              <input
                id="gs-ga"
                type="text"
                value={globalForm.integrations.analyticsMeasurementId}
                onChange={(e) =>
                  setGlobalForm({
                    ...globalForm,
                    integrations: { ...globalForm.integrations, analyticsMeasurementId: e.target.value },
                  })
                }
                placeholder="G-XXXXXXXXXX"
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={globalForm.maintenanceMode}
                onChange={(e) => setGlobalForm({ ...globalForm, maintenanceMode: e.target.checked })}
              />
              Website Maintenance Mode
            </label>
            <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={globalForm.registrationEnabled}
                onChange={(e) =>
                  setGlobalForm({ ...globalForm, registrationEnabled: e.target.checked })
                }
              />
              Allow New Player Registrations
            </label>
          </div>
        </form>
      )}

      {/* Roles, Permissions & Audit Log */}
      {subTab === 'rbac' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
              <Lock style={{ color: 'var(--sc-accent)' }} className="h-4 w-4" />
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Role-Based Access Control (RBAC) Matrix
              </h2>
            </div>
            <p className="text-xs text-[#94A3B8]">
              Configure granular permissions per staff tier. Server-side Firestore Security Rules enforce verified Super Admin &amp; assigned staff capabilities on every write.
            </p>

            <div className="grid grid-cols-1 gap-px rounded-lg border border-white/[0.08] bg-white/[0.06] overflow-hidden lg:grid-cols-2">
              {roles.map((role) => (
                <div
                  key={role.id}
                  className="bg-[var(--sc-bg)]/70 p-5 space-y-3"
                >
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#F8FAFC]">{role.name}</h3>
                    <p className="text-xs text-[#94A3B8]">{role.description}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {ALL_PERMISSIONS.map((p) => {
                      const checked = role.permissions.includes(p.key);
                      return (
                        <label
                          key={p.key}
                          className="flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={role.name === 'Super Admin'}
                            onChange={() => void handleToggleRolePerm(role.id, p.key)}
                          />
                          <span>{p.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-6 space-y-3">
            <h3 className="font-display text-base font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-2.5">
              Immutable Audit Log
            </h3>
            {auditLogs.length === 0 ? (
              <EmptyState
                title="No audit entries loaded"
                description="Published admin edits create tamper-proof audit logs automatically."
              />
            ) : (
              <div className="divide-y divide-white/[0.06] text-xs">
                {auditLogs.map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <span className="font-semibold text-[#F8FAFC]">{log.action}</span>
                      <span className="text-[#94A3B8]"> — {log.target}</span>
                      {log.details && (
                        <span style={{ color: 'var(--sc-accent)' }}> ({log.details})</span>
                      )}
                    </div>
                    <span className="font-mono text-[#94A3B8] tabular-nums">
                      {log.actorEmail} · {log.createdAt?.slice(0, 19).replace('T', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
