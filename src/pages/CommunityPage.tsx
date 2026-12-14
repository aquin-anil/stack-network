import React, { useEffect, useState } from 'react';
import { Calendar, ExternalLink, MessageSquare, Shield, Trophy, Users } from 'lucide-react';
import { useNetwork } from '../context/NetworkContext';
import { MinecraftAvatarHead, ResilientBanner } from '../components/MinecraftVisuals';
import {
  EmptyState,
  ErrorNotice,
  StatusIndicator,
  TableRowsSkeleton,
} from '../components/ui/Primitives';
import { hasUserRegisteredForEvent } from '../services/firestoreStore';
import { sanitizeSafeUrl, validateMinecraftUsername } from '../utils/networkLogic';

interface CommunityPageProps {
  onNavigate: (path: string) => void;
}

type CommunityTab = 'news' | 'events' | 'staff' | 'rules' | 'discord';

export const CommunityPage: React.FC<CommunityPageProps> = ({ onNavigate }) => {
  const {
    announcements,
    staff,
    events,
    activeSettings,
    discordWidget,
    user,
    userPrivate,
    loadingData,
    dataError,
    reloadAll,
    signIn,
    joinEvent,
    showToast,
  } = useNetwork();

  const [activeTab, setActiveTab] = useState<CommunityTab>('news');
  const [newsCategory, setNewsCategory] = useState<string>('All');
  const [regEventId, setRegEventId] = useState<string | null>(null);
  const [mcNameInput, setMcNameInput] = useState(userPrivate?.minecraftUsername || '');
  const [submittingReg, setSubmittingReg] = useState(false);
  const [registeredIds, setRegisteredIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (userPrivate?.minecraftUsername) {
      setMcNameInput(userPrivate.minecraftUsername);
    }
  }, [userPrivate?.minecraftUsername]);

  const visibleAnnouncements = announcements
    .filter((a) => a.published)
    .filter((a) => newsCategory === 'All' || a.category === newsCategory)
    .sort((a, b) => (a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : b.publishedAt.localeCompare(a.publishedAt)));

  const sortedStaff = [...staff].sort((a, b) => a.displayOrder - b.displayOrder);

  const safeDiscordInvite = sanitizeSafeUrl(
    discordWidget?.instantInvite || activeSettings.discordInviteUrl,
    { allowRelative: false },
  );

  const safeSocialLinks = activeSettings.socialLinks
    .filter((s) => s.visible)
    .map((s) => ({ ...s, safeUrl: sanitizeSafeUrl(s.url, { allowRelative: false }) }))
    .filter((s) => Boolean(s.safeUrl));

  const handleOpenRegistration = async (eventId: string) => {
    if (user) {
      try {
        const already = await hasUserRegisteredForEvent(eventId, user.uid);
        if (already) {
          setRegisteredIds((prev) => ({ ...prev, [eventId]: true }));
          showToast('You are already registered for this event.');
          return;
        }
      } catch {
        // Proceed if DB hasn't been seeded yet
      }
    }
    setRegEventId(eventId);
  };

  const handleEventRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regEventId) return;
    if (!user) {
      await signIn();
      return;
    }
    const clean = mcNameInput.trim();
    if (!validateMinecraftUsername(clean)) {
      showToast('Enter a valid Minecraft username (3-16 letters, numbers, or underscores).');
      return;
    }
    setSubmittingReg(true);
    try {
      await joinEvent(regEventId, clean);
      setRegisteredIds((prev) => ({ ...prev, [regEventId]: true }));
      setRegEventId(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to register for event.');
    } finally {
      setSubmittingReg(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <header className="border-b border-white/[0.08] pb-6">
        <p className="text-xs font-semibold tracking-wide text-[#94A3B8]">
          Dispatches & Governance
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#F8FAFC] tracking-tight">
          Community Hub
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#94A3B8]">
          Network changelogs, scheduled tournaments, active staff roster, server rules, and Discord channels.
        </p>
      </header>

      {dataError && <ErrorNotice message={dataError} onRetry={() => void reloadAll()} />}

      {/* Underline Sub-Navigation */}
      <nav aria-label="Community sections" className="flex overflow-x-auto border-b border-white/[0.08] gap-6">
        {(
          [
            { id: 'news', label: 'News & Announcements', icon: MessageSquare },
            { id: 'events', label: 'Events & Tournaments', icon: Trophy },
            { id: 'staff', label: 'Staff Team', icon: Users },
            { id: 'rules', label: 'Rules & Appeals', icon: Shield },
            { id: 'discord', label: 'Discord Integration', icon: ExternalLink },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={active ? { borderColor: 'var(--sc-primary)' } : undefined}
              className={`inline-flex items-center gap-2 border-b-2 pb-3 pt-1.5 min-h-[44px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'text-[#F8FAFC]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Tab 1: News */}
      {activeTab === 'news' && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Update', 'Maintenance', 'Event', 'Feature', 'Important'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setNewsCategory(cat)}
                style={newsCategory === cat ? { borderColor: 'var(--sc-accent)', color: 'var(--sc-accent)' } : undefined}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  newsCategory === cat
                    ? 'bg-white/[0.04]'
                    : 'border-white/[0.08] bg-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {loadingData ? (
            <TableRowsSkeleton rows={4} />
          ) : visibleAnnouncements.length === 0 ? (
            <EmptyState
              title="No announcements in this category"
              description="Switch back to All categories or check back soon for upcoming patch notes."
              actionLabel="Show All News"
              onAction={() => setNewsCategory('All')}
            />
          ) : (
            <div className="divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
              {visibleAnnouncements.map((item) => (
                <article
                  key={item.id}
                  className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12 lg:items-start"
                >
                  {item.thumbnailUrl ? (
                    <div className="lg:col-span-4 aspect-[16/9] overflow-hidden rounded-md border border-white/[0.08]">
                      <ResilientBanner
                        src={item.thumbnailUrl}
                        alt={item.title}
                        title={item.title}
                        className="h-full w-full"
                      />
                    </div>
                  ) : null}
                  <div className={item.thumbnailUrl ? 'lg:col-span-8 space-y-2.5' : 'lg:col-span-12 space-y-2.5'}>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                      <span style={{ color: 'var(--sc-accent)' }} className="font-semibold">
                        {item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.publishedAt}</span>
                      {item.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#F8FAFC]">Pinned</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{item.authorName}</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#F8FAFC]">{item.title}</h2>
                    <p className="text-sm text-[#CBD5E1] leading-relaxed">{item.content}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 2: Events */}
      {activeTab === 'events' && (
        <section className="space-y-4">
          {loadingData ? (
            <TableRowsSkeleton rows={4} />
          ) : events.length === 0 ? (
            <EmptyState
              title="No tournaments scheduled"
              description="Upcoming PvP brackets, build competitions, and seasonal resets will be listed here."
            />
          ) : (
            <div className="divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
              {events.map((ev) => {
                const capacityPct = ev.maxParticipants > 0
                  ? Math.min(100, Math.round((ev.participantCount / ev.maxParticipants) * 100))
                  : 0;
                return (
                  <article key={ev.id} className="p-6 space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-2 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#94A3B8]">
                          <StatusIndicator label={ev.status} />
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                            <Calendar className="h-3.5 w-3.5" />
                            {ev.eventDate}
                          </span>
                        </div>
                        <h2 className="font-display text-xl font-bold text-[#F8FAFC]">{ev.title}</h2>
                        <p className="text-sm text-[#94A3B8] leading-relaxed">{ev.description}</p>
                        {ev.winnerText && (
                          <p className="text-xs font-medium text-emerald-400">
                            Results: {ev.winnerText}
                          </p>
                        )}
                      </div>

                      <div className="sm:w-56 shrink-0 space-y-2">
                        <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                          <span>Capacity</span>
                          <span className="font-mono text-[#F8FAFC] tabular-nums">
                            {ev.participantCount} / {ev.maxParticipants}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <div
                            style={{ width: `${capacityPct}%`, backgroundColor: 'var(--sc-accent)' }}
                            className="h-full transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    {ev.registrationOpen && ev.status !== 'Completed' && (
                      <div className="pt-1">
                        {registeredIds[ev.id] ? (
                          <StatusIndicator label="Registered for Event" tone="success" />
                        ) : ev.participantCount >= ev.maxParticipants ? (
                          <StatusIndicator label="Event Full" tone="neutral" />
                        ) : regEventId === ev.id ? (
                          <form onSubmit={handleEventRegister} className="flex flex-col sm:flex-row gap-2 max-w-lg">
                            <input
                              type="text"
                              value={mcNameInput}
                              onChange={(e) => setMcNameInput(e.target.value)}
                              placeholder="Minecraft Username"
                              aria-label="Minecraft Username"
                              required
                              className="flex-1 rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                            />
                            <button
                              type="submit"
                              disabled={submittingReg}
                              style={{ backgroundColor: 'var(--sc-primary)' }}
                              className="rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                            >
                              {user ? (submittingReg ? 'Submitting...' : 'Confirm Entry') : 'Sign In to Register'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRegEventId(null)}
                              className="rounded-md border border-white/[0.1] px-3 py-2 text-xs text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleOpenRegistration(ev.id)}
                            style={{ backgroundColor: 'var(--sc-primary)' }}
                            className="rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:opacity-90"
                          >
                            Register for Event
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Staff */}
      {activeTab === 'staff' && (
        <section>
          {loadingData ? (
            <TableRowsSkeleton rows={4} />
          ) : sortedStaff.length === 0 ? (
            <EmptyState
              title="Staff roster pending"
              description="Active network administrators, developers, and moderators will be listed here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-px rounded-lg border border-white/[0.08] bg-white/[0.06] overflow-hidden sm:grid-cols-2 lg:grid-cols-3">
              {sortedStaff.map((member) => (
                <article
                  key={member.id}
                  className="bg-[var(--sc-secondary)]/85 p-6 space-y-4"
                >
                  <div className="flex items-center gap-4">
                    <MinecraftAvatarHead
                      username={member.minecraftUsername}
                      avatarUrl={member.avatarUrl}
                      size={52}
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-bold text-[#F8FAFC] truncate">
                        {member.name}
                      </h2>
                      <p style={{ color: 'var(--sc-accent)' }} className="text-xs font-semibold">
                        {member.role}
                      </p>
                      <p className="font-mono text-xs text-[#94A3B8] mt-0.5 truncate">
                        {member.minecraftUsername}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-[#94A3B8]">{member.bio}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 4: Rules & Appeals */}
      {activeTab === 'rules' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 gap-px rounded-lg border border-white/[0.08] bg-white/[0.06] overflow-hidden lg:grid-cols-3">
            {activeSettings.rulesContent.map((cat) => (
              <article
                key={cat.id}
                className="bg-[var(--sc-secondary)]/85 p-6 space-y-4"
              >
                <div className="border-b border-white/[0.08] pb-3">
                  <h2 className="font-display text-base font-bold text-[#F8FAFC]">{cat.title}</h2>
                  <p className="text-xs text-[#94A3B8] mt-1">{cat.description}</p>
                </div>
                <ul className="space-y-3 text-sm text-[#CBD5E1]">
                  {cat.items.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span style={{ color: 'var(--sc-accent)' }} className="font-mono text-xs mt-0.5 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span className="leading-relaxed">{rule}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                Need to Submit a Punishment Appeal?
              </h3>
              <p className="text-sm text-[#94A3B8] mt-1">
                Sign in to your Player Dashboard to open an Appeal ticket directly with our Moderation team.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              style={{ backgroundColor: 'var(--sc-primary)' }}
              className="rounded-md px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap cursor-pointer hover:opacity-90"
            >
              Open Appeal Ticket
            </button>
          </div>
        </section>
      )}

      {/* Tab 5: Discord Integration */}
      {activeTab === 'discord' && (
        <section className="grid grid-cols-1 gap-px rounded-lg border border-white/[0.08] bg-white/[0.06] overflow-hidden lg:grid-cols-2">
          <div className="bg-[var(--sc-secondary)]/85 p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
              {activeSettings.siteName} Discord
            </h2>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Join voice squads, receive instant maintenance alerts, trade in Survival marketplaces, and connect with community staff.
            </p>
            {discordWidget?.available ? (
              <div className="border-t border-white/[0.08] pt-4 space-y-2">
                <StatusIndicator
                  tone="success"
                  label={`Live Widget Connected · ${discordWidget.presenceCount ?? 0} Members Online`}
                />
                {discordWidget.members && discordWidget.members.length > 0 && (
                  <p className="text-xs text-[#94A3B8]">
                    Active: {discordWidget.members.map((m) => m.username).join(', ')}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#94A3B8]">
                Live member count widget displays automatically once a public Discord Guild ID is configured in Admin Server Settings.
              </p>
            )}
            {safeDiscordInvite && (
              <div className="pt-1">
                <a
                  href={safeDiscordInvite}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ backgroundColor: 'var(--sc-primary)' }}
                  className="inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
                >
                  <span>Join Official Discord</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            )}
          </div>

          <div className="bg-[var(--sc-secondary)]/85 p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#F8FAFC]">Community Channels</h2>
            {safeSocialLinks.length === 0 ? (
              <p className="text-sm text-[#94A3B8]">No public external channels configured.</p>
            ) : (
              <div className="divide-y divide-white/[0.06] border-t border-white/[0.08]">
                {safeSocialLinks.map((social) => (
                  <a
                    key={social.platform}
                    href={social.safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between py-3.5 text-sm text-[#F8FAFC] hover:text-[#06B6D4] transition-colors"
                  >
                    <span>{social.platform}</span>
                    <ExternalLink className="h-4 w-4 text-[#94A3B8]" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
};
