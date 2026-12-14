import React, { useEffect, useState } from 'react';
import { Award, Bell, Link2, LogOut, MessageCircle, Shield, Ticket, User as UserIcon } from 'lucide-react';
import { useNetwork } from '../context/NetworkContext';
import { MinecraftAvatarHead } from '../components/MinecraftVisuals';
import { EmptyState, PageSkeleton, StatusIndicator } from '../components/ui/Primitives';
import {
  addTicketMessage,
  createSupportTicket,
  fetchSupportTickets,
  fetchTicketMessages,
  updateSupportTicket,
} from '../services/firestoreStore';
import type { SupportMessage, SupportTicket, TicketCategory } from '../types/network';
import { validateMinecraftUsername } from '../utils/networkLogic';

interface PlayerDashboardPageProps {
  onNavigate: (path: string) => void;
}

export const PlayerDashboardPage: React.FC<PlayerDashboardPageProps> = ({ onNavigate }) => {
  const {
    authReady,
    user,
    userPrivate,
    isAdmin,
    activeSettings,
    players,
    events,
    signIn,
    signOut,
    updateMyProfile,
    showToast,
  } = useNetwork();

  const [displayName, setDisplayName] = useState('');
  const [mcUsername, setMcUsername] = useState('');
  const [mcUuid, setMcUuid] = useState('');
  const [profileVisible, setProfileVisible] = useState(true);
  const [verifyingMc, setVerifyingMc] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [newSubject, setNewSubject] = useState('');
  const [newCategory, setNewCategory] = useState<TicketCategory>('General');
  const [newBody, setNewBody] = useState('');
  const [replyText, setReplyText] = useState('');
  const [creatingTicket, setCreatingTicket] = useState(false);

  useEffect(() => {
    if (userPrivate) {
      setDisplayName(userPrivate.displayName || '');
      setMcUsername(userPrivate.minecraftUsername || '');
      setMcUuid(userPrivate.minecraftUuid || '');
      setProfileVisible(userPrivate.profileVisible ?? true);
    }
  }, [userPrivate]);

  useEffect(() => {
    if (!user) {
      setTickets([]);
      return;
    }
    void fetchSupportTickets(false, user.uid)
      .then(setTickets)
      .catch(() => setTickets([]));
  }, [user]);

  useEffect(() => {
    if (!activeTicketId) {
      setMessages([]);
      return;
    }
    void fetchTicketMessages(activeTicketId)
      .then(setMessages)
      .catch(() => setMessages([]));
  }, [activeTicketId]);

  const handleLookupMc = async () => {
    const clean = mcUsername.trim();
    if (!validateMinecraftUsername(clean)) {
      showToast('Enter a valid Minecraft username (3-16 alphanumeric/underscore chars).');
      return;
    }
    setVerifyingMc(true);
    try {
      const res = await fetch(`/api/mc-player/${encodeURIComponent(clean)}`);
      const data = (await res.json()) as { username?: string; uuid?: string; error?: string };
      if (!res.ok || !data.uuid) {
        showToast(data.error || 'Could not resolve Mojang UUID.');
        return;
      }
      setMcUsername(data.username || clean);
      setMcUuid(data.uuid);
      showToast(`Verified Mojang UUID for ${data.username}.`);
    } catch {
      showToast('Mojang verification lookup failed.');
    } finally {
      setVerifyingMc(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast('Display name is required.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateMyProfile({
        displayName: displayName.trim(),
        minecraftUsername: mcUsername.trim(),
        minecraftUuid: mcUuid.trim(),
        profileVisible,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newSubject.trim() || !newBody.trim()) return;
    setCreatingTicket(true);
    try {
      const id = await createSupportTicket(
        user.uid,
        displayName || user.displayName || 'Player',
        newSubject.trim(),
        newCategory,
        newBody.trim(),
      );
      const updated = await fetchSupportTickets(false, user.uid);
      setTickets(updated);
      setActiveTicketId(id);
      setNewSubject('');
      setNewBody('');
      showToast('Support ticket submitted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create ticket.');
    } finally {
      setCreatingTicket(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeTicketId || !replyText.trim()) return;
    try {
      await addTicketMessage(
        activeTicketId,
        user.uid,
        displayName || user.displayName || 'Player',
        false,
        replyText.trim(),
      );
      setReplyText('');
      const refreshed = await fetchTicketMessages(activeTicketId);
      setMessages(refreshed);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send reply.');
    }
  };

  const handleCloseTicket = async (ticketId: string) => {
    try {
      await updateSupportTicket(ticketId, { status: 'Closed' });
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status: 'Closed' } : t)));
      showToast('Support ticket closed.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to close ticket.');
    }
  };

  if (!authReady) {
    return <PageSkeleton />;
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-lg px-4 py-20 sm:px-6">
        <div className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/80 p-8 space-y-5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md border border-white/[0.1] bg-[var(--sc-bg)] text-[#94A3B8]">
            <UserIcon className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
              {activeSettings.siteName} Player Portal
            </h1>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              {activeSettings.registrationEnabled
                ? 'Sign in with Google to link your Minecraft account, track seasonal stats, register for tournaments, and open support tickets.'
                : 'New website registrations are currently paused by an administrator. Existing accounts may sign in below.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signIn()}
            style={{ backgroundColor: 'var(--sc-primary)' }}
            className="w-full rounded-md px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </main>
    );
  }

  const matchedPlayer = players.find(
    (p) => mcUsername && p.username.toLowerCase() === mcUsername.toLowerCase(),
  );
  const upcomingEvents = events.filter((e) => e.status !== 'Completed').slice(0, 3);
  const notifications = userPrivate?.notifications || [];

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <header className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <MinecraftAvatarHead username={mcUsername || displayName || 'Player'} size={52} />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
              {displayName || user.displayName}
            </h1>
            <p className="text-xs text-[#94A3B8]">
              {user.email} · {userPrivate?.websiteRole || 'Player'} ·{' '}
              <span className={userPrivate?.accountStatus === 'Suspended' ? 'text-rose-400' : 'text-emerald-400'}>
                {userPrivate?.accountStatus || 'Active'}
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              style={{ backgroundColor: 'var(--sc-primary)' }}
              className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:opacity-90"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-2 rounded-md border border-white/[0.1] bg-[var(--sc-secondary)] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-white/25 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      {/* Top 12-Col Workspace Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile & Minecraft Linking */}
        <section className="lg:col-span-4 rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
            <Link2 style={{ color: 'var(--sc-accent)' }} className="h-4 w-4" />
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              Minecraft Account Link
            </h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label htmlFor="dash-display-name" className="block text-xs font-medium text-[#94A3B8] mb-1">
                Website Display Name
              </label>
              <input
                id="dash-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>

            <div>
              <label htmlFor="dash-mc-user" className="block text-xs font-medium text-[#94A3B8] mb-1">
                Minecraft Username
              </label>
              <div className="flex gap-2">
                <input
                  id="dash-mc-user"
                  type="text"
                  value={mcUsername}
                  onChange={(e) => setMcUsername(e.target.value)}
                  placeholder="e.g. KestrelMC"
                  className="flex-1 min-w-0 rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC] font-mono"
                />
                <button
                  type="button"
                  onClick={() => void handleLookupMc()}
                  disabled={verifyingMc}
                  style={{ color: 'var(--sc-accent)' }}
                  className="rounded-md border border-white/[0.12] bg-[var(--sc-bg)] px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 hover:border-white/25"
                >
                  {verifyingMc ? 'Checking...' : 'Verify UUID'}
                </button>
              </div>
              {mcUuid && (
                <p className="mt-1.5 font-mono text-xs text-emerald-400 break-all">
                  UUID: {mcUuid}
                </p>
              )}
            </div>

            <label className="flex items-center gap-2.5 text-xs text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={profileVisible}
                onChange={(e) => setProfileVisible(e.target.checked)}
                className="rounded border-white/20 bg-[var(--sc-bg)]"
              />
              Show my player profile publicly
            </label>

            <button
              type="submit"
              disabled={savingProfile}
              style={{ backgroundColor: 'var(--sc-primary)' }}
              className="w-full rounded-md py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-60 hover:opacity-90"
            >
              {savingProfile ? 'Saving...' : 'Save Account Settings'}
            </button>
          </form>
        </section>

        {/* Stats, Notifications & Upcoming Events */}
        <section className="lg:col-span-8 space-y-6">
          <div className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div className="flex items-center gap-2">
                <Award style={{ color: 'var(--sc-accent)' }} className="h-4 w-4" />
                <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                  Linked Network Statistics
                </h2>
              </div>
              {matchedPlayer && (
                <button
                  type="button"
                  onClick={() => onNavigate(`/players/${encodeURIComponent(matchedPlayer.username)}`)}
                  style={{ color: 'var(--sc-accent)' }}
                  className="text-xs font-semibold hover:underline cursor-pointer"
                >
                  Public Dossier
                </button>
              )}
            </div>

            {matchedPlayer ? (
              <dl className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
                <div className="p-5">
                  <dt className="text-xs text-[#94A3B8]">Playtime</dt>
                  <dd className="mt-1 font-mono text-lg font-bold text-[#F8FAFC] tabular-nums">
                    {matchedPlayer.playtimeHours}h
                  </dd>
                </div>
                <div className="p-5">
                  <dt className="text-xs text-[#94A3B8]">Kills</dt>
                  <dd className="mt-1 font-mono text-lg font-bold text-[#F8FAFC] tabular-nums">
                    {matchedPlayer.kills.toLocaleString()}
                  </dd>
                </div>
                <div className="p-5">
                  <dt className="text-xs text-[#94A3B8]">Balance</dt>
                  <dd style={{ color: 'var(--sc-accent)' }} className="mt-1 font-mono text-lg font-bold tabular-nums">
                    ${matchedPlayer.balance.toLocaleString()}
                  </dd>
                </div>
                <div className="p-5">
                  <dt className="text-xs text-[#94A3B8]">Wins</dt>
                  <dd className="mt-1 font-mono text-lg font-bold text-emerald-400 tabular-nums">
                    {matchedPlayer.wins}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="p-6 text-sm text-[#94A3B8]">
                Link a tracked Minecraft username (for example <span className="font-mono text-[#F8FAFC]">KestrelMC</span>) to display live seasonal telemetry here.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-px rounded-lg border border-white/[0.08] bg-white/[0.06] overflow-hidden md:grid-cols-2">
            <div className="bg-[var(--sc-secondary)]/85 p-6 space-y-3">
              <div className="flex items-center gap-2 border-b border-white/[0.08] pb-2.5">
                <Bell style={{ color: 'var(--sc-accent)' }} className="h-4 w-4" />
                <h2 className="font-display text-sm font-bold text-[#F8FAFC]">Account Notifications</h2>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No account notifications recorded.</p>
              ) : (
                <ul className="divide-y divide-white/[0.06] text-xs">
                  {notifications.map((n) => (
                    <li key={n.id} className="py-2.5">
                      <p className="text-[#CBD5E1]">{n.title}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#94A3B8] tabular-nums">{n.date}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-[var(--sc-secondary)]/85 p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                <h2 className="font-display text-sm font-bold text-[#F8FAFC]">Upcoming Events</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('/community')}
                  style={{ color: 'var(--sc-accent)' }}
                  className="text-xs font-semibold hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>
              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No upcoming events scheduled.</p>
              ) : (
                <div className="divide-y divide-white/[0.06] text-xs">
                  {upcomingEvents.map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F8FAFC] truncate">{ev.title}</p>
                        <p className="font-mono text-[11px] text-[#94A3B8] mt-0.5 tabular-nums">
                          {ev.eventDate}
                        </p>
                      </div>
                      <StatusIndicator label={ev.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Support Desk */}
      <section className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
        <div className="flex items-center gap-2 border-b border-white/[0.08] px-6 py-4">
          <Ticket style={{ color: 'var(--sc-accent)' }} className="h-4 w-4" />
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
            Support Requests & Punishment Appeals
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
          <form onSubmit={handleCreateTicket} className="lg:col-span-4 p-6 space-y-3.5">
            <h3 className="font-display text-sm font-bold text-[#F8FAFC]">New Support Ticket</h3>
            <input
              type="text"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="Ticket subject"
              aria-label="Ticket subject"
              required
              className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as TicketCategory)}
              aria-label="Ticket category"
              className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
            >
              <option value="General">General</option>
              <option value="Appeal">Appeal</option>
              <option value="Account">Account</option>
              <option value="Bug Report">Bug Report</option>
              <option value="Store">Store</option>
            </select>
            <textarea
              rows={4}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Describe your request clearly..."
              aria-label="Ticket message"
              required
              className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
            />
            <button
              type="submit"
              disabled={creatingTicket}
              style={{ backgroundColor: 'var(--sc-primary)' }}
              className="w-full rounded-md py-2.5 text-sm font-semibold text-white cursor-pointer hover:opacity-90 disabled:opacity-60"
            >
              {creatingTicket ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </form>

          <div className="lg:col-span-4 p-6 space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-[#94A3B8]">
              Your Tickets ({tickets.length})
            </h3>
            {tickets.length === 0 ? (
              <EmptyState
                title="No tickets yet"
                description="Submit a ticket using the form to contact staff or appeal a punishment."
              />
            ) : (
              <div className="divide-y divide-white/[0.06] border-t border-white/[0.08]">
                {tickets.map((t) => {
                  const selected = activeTicketId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTicketId(t.id)}
                      className={`w-full px-3 py-3 text-left transition-colors cursor-pointer ${
                        selected ? 'bg-white/[0.05]' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
                        <span>{t.category}</span>
                        <StatusIndicator label={t.status} />
                      </div>
                      <p className="mt-1 font-semibold text-sm text-[#F8FAFC] truncate">{t.subject}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 p-6 flex flex-col justify-between min-h-[280px]">
            {activeTicketId ? (
              <>
                {(() => {
                  const currentTicket = tickets.find((t) => t.id === activeTicketId);
                  return currentTicket ? (
                    <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3 mb-3">
                      <span className="text-xs font-semibold text-[#F8FAFC] truncate">
                        {currentTicket.subject}
                      </span>
                      {currentTicket.status !== 'Closed' && (
                        <button
                          type="button"
                          onClick={() => void handleCloseTicket(currentTicket.id)}
                          className="shrink-0 rounded border border-white/[0.12] px-2.5 py-1 text-[11px] font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                        >
                          Close Ticket
                        </button>
                      )}
                    </div>
                  ) : null;
                })()}
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-md border p-3 text-xs ${
                        m.isStaff
                          ? 'border-indigo-400/30 bg-indigo-500/10'
                          : 'border-white/[0.08] bg-[var(--sc-bg)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold text-[#F8FAFC] mb-1">
                        <MessageCircle style={{ color: 'var(--sc-accent)' }} className="h-3 w-3" />
                        <span>{m.authorName}</span>
                        {m.isStaff && <span style={{ color: 'var(--sc-accent)' }}>(Staff)</span>}
                      </div>
                      <p className="text-[#CBD5E1] leading-relaxed">{m.body}</p>
                    </div>
                  ))}
                </div>
                {tickets.find((t) => t.id === activeTicketId)?.status !== 'Closed' ? (
                  <form onSubmit={handleSendReply} className="mt-4 flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      aria-label="Reply to support ticket"
                      className="flex-1 min-w-0 rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs text-[#F8FAFC]"
                    />
                    <button
                      type="submit"
                      style={{ backgroundColor: 'var(--sc-primary)' }}
                      className="rounded-md px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Send
                    </button>
                  </form>
                ) : (
                  <p className="mt-4 text-xs text-[#94A3B8] text-center">
                    This ticket is closed. Open a new ticket if you need further assistance.
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-[#94A3B8] m-auto text-center">
                Select a ticket to inspect staff replies or add additional details.
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};
