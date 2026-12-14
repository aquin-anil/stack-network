import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Gamepad2,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react';
import { useNetwork } from '../context/NetworkContext';
import { MinecraftAvatarHead, ResilientBanner } from '../components/MinecraftVisuals';
import {
  CopyValueButton,
  EmptyState,
  ErrorNotice,
  StatusIndicator,
  TableRowsSkeleton,
} from '../components/ui/Primitives';
import { sanitizeSafeUrl, sortAndFilterPlayers } from '../utils/networkLogic';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const {
    activeSettings,
    gameModes,
    announcements,
    staff,
    players,
    javaStatus,
    bedrockStatus,
    statusLoading,
    loadingData,
    dataError,
    reloadAll,
    refreshServerStatus,
    showToast,
  } = useNetwork();

  const [openFaqId, setOpenFaqId] = useState<string | null>(activeSettings.faqItems[0]?.id ?? null);

  const orderedSections = useMemo(
    () => [...activeSettings.sections].filter((s) => s.visible).sort((a, b) => a.order - b.order),
    [activeSettings.sections],
  );

  const visibleModes = useMemo(
    () => [...gameModes].filter((m) => !m.hidden).sort((a, b) => a.displayOrder - b.displayOrder),
    [gameModes],
  );
  const featuredModes = useMemo(() => visibleModes.filter((m) => m.featured).slice(0, 5), [visibleModes]);

  const sortedAnnouncements = useMemo(
    () =>
      [...announcements]
        .filter((a) => a.published)
        .sort((a, b) => (a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : b.publishedAt.localeCompare(a.publishedAt))),
    [announcements],
  );

  const topPlayers = useMemo(
    () =>
      sortAndFilterPlayers(players, {
        sortBy: 'playtimeHours',
        sortDir: 'desc',
        query: '',
        dataSourceFilter: 'all',
        page: 1,
        pageSize: Math.min(5, activeSettings.leaderboardConfig.displayLimit || 5),
      }).items,
    [players, activeSettings.leaderboardConfig.displayLimit],
  );

  const totalOnlinePlayers =
    (javaStatus?.online && typeof javaStatus.playersOnline === 'number' ? javaStatus.playersOnline : 0) +
    (bedrockStatus?.online && typeof bedrockStatus.playersOnline === 'number' ? bedrockStatus.playersOnline : 0);

  const hasLiveStatus = Boolean(javaStatus?.online || bedrockStatus?.online);
  const safeHeroImage = sanitizeSafeUrl(activeSettings.heroImageUrl);
  const safeDiscordInvite = sanitizeSafeUrl(activeSettings.discordInviteUrl, { allowRelative: false });

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case 'hero':
        return (
          <section key="hero" className="relative overflow-hidden border-b border-white/[0.08]">
            <div className="absolute inset-0">
              {safeHeroImage && (
                <img
                  src={safeHeroImage}
                  alt={`${activeSettings.siteName} Sky Citadel`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center opacity-40"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--sc-bg)] via-[var(--sc-bg)]/80 to-[var(--sc-bg)]/45" />
            </div>

            <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
                <div className="lg:col-span-8 space-y-6">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[#94A3B8]">
                    <span>
                      {activeSettings.javaSupported ? 'Java Edition' : 'Java Disabled'}
                      {activeSettings.bedrockSupported ? ' · Bedrock Cross-Play' : ''}
                    </span>
                    <span aria-hidden="true">/</span>
                    <span className="font-mono">{activeSettings.supportedVersions}</span>
                    <span aria-hidden="true">/</span>
                    <StatusIndicator
                      tone={statusLoading ? 'neutral' : hasLiveStatus ? 'success' : 'info'}
                      label={
                        statusLoading
                          ? 'Querying server status'
                          : hasLiveStatus
                            ? `Online · ${totalOnlinePlayers} Players`
                            : 'Live Status Ready'
                      }
                    />
                  </div>

                  <h1
                    className="font-display font-extrabold tracking-tight text-[#F8FAFC] leading-[1.06]"
                    style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.75rem)' }}
                  >
                    {activeSettings.heroHeadline}
                  </h1>

                  <p className="max-w-2xl text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
                    {activeSettings.heroDescription}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigate('/modes')}
                      style={{ backgroundColor: 'var(--sc-primary)' }}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
                    >
                      <Gamepad2 className="h-4 w-4" />
                      Explore Game Modes
                    </button>

                    {safeDiscordInvite && (
                      <a
                        href={safeDiscordInvite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-white/15 bg-[var(--sc-bg)]/80 px-4 py-2.5 text-sm font-semibold text-[#F8FAFC] hover:border-white/30 transition-colors whitespace-nowrap"
                      >
                        Join Discord
                        <ExternalLink className="h-3.5 w-3.5 text-[#94A3B8]" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Direct Connection Ledger */}
                <div className="lg:col-span-4 rounded-lg border border-white/[0.12] bg-[var(--sc-bg)]/90 divide-y divide-white/[0.08]">
                  <div className="px-4 py-3 flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wide text-[#94A3B8]">
                      Server Connection
                    </span>
                    <span className="text-xs text-[#94A3B8]">{activeSettings.serverRegion}</span>
                  </div>

                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#94A3B8]">Java Address</p>
                      <p className="font-mono text-sm font-bold text-[#F8FAFC] truncate mt-0.5">
                        {activeSettings.javaIp}
                      </p>
                    </div>
                    <CopyValueButton
                      value={activeSettings.javaIp}
                      label="Copy IP"
                      onCopySuccess={(val) => showToast(`Copied ${val} to clipboard.`)}
                      className="border border-white/10 bg-[var(--sc-secondary)] px-3 py-1.5 text-[#06B6D4] hover:border-[#06B6D4]/50"
                    />
                  </div>

                  {activeSettings.bedrockSupported && (
                    <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-[#94A3B8]">
                          Bedrock IP · Port {activeSettings.bedrockPort}
                        </p>
                        <p className="font-mono text-sm font-semibold text-[#F8FAFC] truncate mt-0.5">
                          {activeSettings.bedrockIp}
                        </p>
                      </div>
                      <CopyValueButton
                        value={`${activeSettings.bedrockIp}:${activeSettings.bedrockPort}`}
                        label="Copy"
                        onCopySuccess={(val) => showToast(`Copied ${val} to clipboard.`)}
                        className="border border-white/10 bg-[var(--sc-secondary)] px-3 py-1.5 text-[#06B6D4] hover:border-[#06B6D4]/50"
                      />
                    </div>
                  )}

                  <div className="px-4 py-3 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => onNavigate('/server-info')}
                      className="inline-flex items-center gap-1.5 font-medium text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      Connection Guide
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono text-[#94A3B8] tabular-nums">{activeSettings.serverUptime}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'stats':
        return (
          <section key="stats" className="border-b border-white/[0.08] bg-[var(--sc-secondary)]/50">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between py-3.5 border-b border-white/[0.06]">
                <span className="text-xs font-semibold tracking-wide text-[#94A3B8]">
                  Live Network Infrastructure
                </span>
                <button
                  type="button"
                  onClick={() => void refreshServerStatus()}
                  disabled={statusLoading}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sc-accent)] hover:underline cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${statusLoading ? 'animate-spin' : ''}`} />
                  Refresh Status
                </button>
              </div>

              <div className="grid grid-cols-1 divide-y divide-white/[0.08] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
                <div className="py-5 sm:pr-6">
                  <p className="text-xs text-[#94A3B8]">Java Server Node</p>
                  <p className="mt-1.5 font-mono text-base font-bold text-[#F8FAFC] tabular-nums">
                    {javaStatus?.online
                      ? `${javaStatus.playersOnline ?? 0} / ${javaStatus.playersMax ?? 0} Online`
                      : javaStatus?.source === 'disabled'
                        ? 'Status API Disabled'
                        : 'Offline / Unreachable'}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#94A3B8]">
                    {activeSettings.javaIp}
                    {javaStatus?.latencyMs ? ` · ${javaStatus.latencyMs}ms` : ''}
                  </p>
                </div>

                <div className="py-5 sm:px-6">
                  <p className="text-xs text-[#94A3B8]">Bedrock Cross-Play</p>
                  <p className="mt-1.5 font-mono text-base font-bold text-[#F8FAFC] tabular-nums">
                    {bedrockStatus?.online
                      ? `${bedrockStatus.playersOnline ?? 0} / ${bedrockStatus.playersMax ?? 0} Online`
                      : activeSettings.bedrockSupported
                        ? 'Offline / Unreachable'
                        : 'Disabled'}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#94A3B8]">
                    {activeSettings.bedrockIp}:{activeSettings.bedrockPort}
                  </p>
                </div>

                <div className="py-5 sm:pr-6 lg:px-6">
                  <p className="text-xs text-[#94A3B8]">Protocol Versions</p>
                  <p className="mt-1.5 font-mono text-base font-bold text-[#F8FAFC]">
                    {activeSettings.supportedVersions}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">{activeSettings.serverRegion}</p>
                </div>

                <div className="py-5 sm:px-6 lg:pr-0">
                  <p className="text-xs text-[#94A3B8]">Network Availability</p>
                  <p className="mt-1.5 font-mono text-base font-bold text-emerald-400 tabular-nums">
                    {activeSettings.serverUptime}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    {activeSettings.maintenanceMode ? 'Maintenance banner active' : 'All proxy regions nominal'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        );

      case 'gameModes': {
        const [leadMode, ...restModes] = featuredModes;
        return (
          <section key="gameModes" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[var(--sc-accent)]">
                  Realms & Modes
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
                  Featured Game Modes
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/modes')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sc-accent)] hover:underline whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                Explore all {visibleModes.length} modes
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {loadingData && featuredModes.length === 0 ? (
              <TableRowsSkeleton rows={4} />
            ) : featuredModes.length === 0 ? (
              <EmptyState
                title="No featured game modes published"
                description="Mark game modes as featured inside the Admin Console to spotlight them here."
                actionLabel="Browse Directory"
                onAction={() => onNavigate('/modes')}
              />
            ) : (
              <div className="space-y-6">
                {leadMode && (
                  <article className="grid grid-cols-1 overflow-hidden rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/60 lg:grid-cols-12">
                    <div className="h-60 lg:col-span-7 lg:h-80 overflow-hidden border-b border-white/[0.08] lg:border-b-0 lg:border-r">
                      <ResilientBanner
                        src={leadMode.bannerUrl}
                        alt={`${leadMode.name} realm artwork`}
                        title={leadMode.name}
                        subtitle={leadMode.tagline}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="p-6 sm:p-8 lg:col-span-5 flex flex-col justify-between gap-6">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <StatusIndicator label={leadMode.status} />
                          <span className="font-mono text-[#94A3B8]">
                            {leadMode.serverAddress || activeSettings.javaIp}
                          </span>
                        </div>
                        <h3 className="font-display text-2xl font-bold text-[#F8FAFC]">{leadMode.name}</h3>
                        <p className="text-sm leading-relaxed text-[#CBD5E1]">{leadMode.tagline}</p>
                        <ul className="pt-2 space-y-1.5 text-xs text-[#94A3B8]">
                          {leadMode.features.slice(0, 3).map((feat, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="font-mono text-[var(--sc-accent)]">0{i + 1}.</span>
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/modes/${leadMode.slug}`)}
                        style={{ backgroundColor: 'var(--sc-primary)' }}
                        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-semibold text-white hover:opacity-90 self-start cursor-pointer"
                      >
                        Inspect {leadMode.name}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                )}

                {restModes.length > 0 && (
                  <div className="grid grid-cols-1 divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/40 md:grid-cols-2 md:divide-y-0 md:divide-x lg:grid-cols-4">
                    {restModes.map((mode, idx) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => onNavigate(`/modes/${mode.slug}`)}
                        className="group flex flex-col justify-between p-5 text-left transition-colors hover:bg-white/[0.03] cursor-pointer"
                      >
                        <div className="space-y-3">
                          <div className="h-32 w-full overflow-hidden rounded-md border border-white/[0.08]">
                            <ResilientBanner
                              src={mode.bannerUrl}
                              alt={`${mode.name} realm`}
                              title={mode.name}
                              className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono text-[#94A3B8]">0{idx + 2}</span>
                            <StatusIndicator label={mode.status} />
                          </div>
                          <h3 className="font-display text-lg font-bold text-[#F8FAFC] group-hover:text-[var(--sc-accent)] transition-colors">
                            {mode.name}
                          </h3>
                          <p className="text-xs leading-relaxed text-[#94A3B8] line-clamp-2">{mode.tagline}</p>
                        </div>
                        <p className="mt-4 font-mono text-[11px] text-[#94A3B8]">
                          {mode.serverAddress || activeSettings.javaIp}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        );
      }

      case 'announcements': {
        const [featuredDispatch, ...otherDispatches] = sortedAnnouncements;
        return (
          <section key="announcements" className="border-t border-white/[0.08]">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[var(--sc-accent)]">
                    Dispatches
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                    Latest Announcements
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/community')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sc-accent)] hover:underline self-start sm:self-auto cursor-pointer"
                >
                  All announcements
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {sortedAnnouncements.length === 0 ? (
                <EmptyState
                  title="No published announcements yet"
                  description="Changelogs, maintenance windows, and seasonal announcements will appear here once published."
                />
              ) : (
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  {featuredDispatch && (
                    <article className="lg:col-span-5 overflow-hidden rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/60 flex flex-col justify-between">
                      <div>
                        {featuredDispatch.thumbnailUrl && (
                          <div className="h-48 overflow-hidden border-b border-white/[0.08]">
                            <ResilientBanner
                              src={featuredDispatch.thumbnailUrl}
                              alt={featuredDispatch.title}
                              title={featuredDispatch.title}
                              className="h-full w-full"
                            />
                          </div>
                        )}
                        <div className="p-6 space-y-3">
                          <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                            <span className="font-semibold text-[var(--sc-accent)]">
                              {featuredDispatch.category}
                            </span>
                            <span aria-hidden="true">/</span>
                            <span className="font-mono tabular-nums">{featuredDispatch.publishedAt}</span>
                            {featuredDispatch.pinned && (
                              <>
                                <span aria-hidden="true">/</span>
                                <span className="text-[#F8FAFC]">Pinned</span>
                              </>
                            )}
                          </div>
                          <h3 className="font-display text-xl font-bold text-[#F8FAFC] leading-snug">
                            {featuredDispatch.title}
                          </h3>
                          <p className="text-sm text-[#CBD5E1] leading-relaxed">{featuredDispatch.summary}</p>
                        </div>
                      </div>
                      <div className="px-6 py-4 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#94A3B8]">
                        <span>By {featuredDispatch.authorName}</span>
                        <button
                          type="button"
                          onClick={() => onNavigate('/community')}
                          className="font-semibold text-[#F8FAFC] hover:text-[var(--sc-accent)] cursor-pointer"
                        >
                          Read full post
                        </button>
                      </div>
                    </article>
                  )}

                  <div className="lg:col-span-7 divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/30">
                    {(otherDispatches.length > 0 ? otherDispatches : [featuredDispatch])
                      .slice(0, 4)
                      .map((item) => (
                        <article
                          key={item.id}
                          className="p-5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
                        >
                          <div className="space-y-1.5 max-w-xl">
                            <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                              <span className="font-semibold text-[var(--sc-accent)]">{item.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{item.publishedAt}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.authorName}</span>
                            </div>
                            <h3 className="font-display text-base font-bold text-[#F8FAFC]">{item.title}</h3>
                            <p className="text-xs text-[#94A3B8] leading-relaxed">{item.summary}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate('/community')}
                            className="shrink-0 text-xs font-semibold text-[#CBD5E1] hover:text-[var(--sc-accent)] self-start cursor-pointer"
                          >
                            Read
                          </button>
                        </article>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'leaderboards':
        if (!activeSettings.leaderboardConfig.enabled) return null;
        return (
          <section key="leaderboards" className="border-t border-white/[0.08]">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[var(--sc-accent)]">
                    Rankings
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                    Leaderboards Preview
                  </h2>
                  <p className="mt-1.5 text-sm text-[#94A3B8]">
                    {activeSettings.leaderboardConfig.dataSourceLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/leaderboards')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--sc-accent)] hover:underline self-start sm:self-auto cursor-pointer"
                >
                  <Trophy className="h-4 w-4" />
                  Full Leaderboards
                </button>
              </div>

              {loadingData && topPlayers.length === 0 ? (
                <TableRowsSkeleton rows={5} />
              ) : topPlayers.length === 0 ? (
                <EmptyState
                  title="No public player rankings available"
                  description="Tracked player statistics will appear here once recorded or synced from the game server."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/40">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-white/[0.08] text-xs text-[#94A3B8]">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Pos</th>
                        <th className="px-5 py-3 font-semibold">Player</th>
                        <th className="px-5 py-3 font-semibold">Rank</th>
                        <th className="px-5 py-3 font-semibold text-right">Playtime</th>
                        <th className="px-5 py-3 font-semibold text-right">Kills</th>
                        <th className="px-5 py-3 font-semibold text-right">Balance</th>
                        <th className="px-5 py-3 font-semibold text-right">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {topPlayers.map((player, index) => (
                        <tr
                          key={player.id}
                          onClick={() => onNavigate(`/players/${encodeURIComponent(player.username)}`)}
                          className="h-11 hover:bg-white/[0.03] transition-colors cursor-pointer"
                        >
                          <td className="px-5 py-2.5 font-mono text-xs text-[#94A3B8] tabular-nums">
                            #{index + 1}
                          </td>
                          <td className="px-5 py-2.5">
                            <div className="flex items-center gap-3">
                              <MinecraftAvatarHead username={player.username} size={28} />
                              <span className="font-semibold text-[#F8FAFC]">{player.username}</span>
                            </div>
                          </td>
                          <td className="px-5 py-2.5 text-xs text-[#CBD5E1]">{player.rank}</td>
                          <td className="px-5 py-2.5 text-right font-mono text-xs tabular-nums text-[#F8FAFC]">
                            {player.playtimeHours}h
                          </td>
                          <td className="px-5 py-2.5 text-right font-mono text-xs tabular-nums text-[#F8FAFC]">
                            {player.kills.toLocaleString()}
                          </td>
                          <td className="px-5 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--sc-accent)]">
                            ${player.balance.toLocaleString()}
                          </td>
                          <td className="px-5 py-2.5 text-right text-xs text-[#94A3B8]">
                            {player.dataSource === 'server_api' ? 'Server API' : 'Demo Data'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        );

      case 'staff':
        return (
          <section key="staff" className="border-t border-white/[0.08]">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[var(--sc-accent)]">
                    Operations
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                    Staff Team
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/community')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--sc-accent)] hover:underline self-start sm:self-auto cursor-pointer"
                >
                  <Users className="h-4 w-4" />
                  Meet all staff
                </button>
              </div>

              {staff.length === 0 ? (
                <EmptyState
                  title="Staff roster pending"
                  description="Staff profiles can be added and ordered inside the Community Admin panel."
                />
              ) : (
                <div className="grid grid-cols-1 divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/40 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
                  {[...staff]
                    .sort((a, b) => a.displayOrder - b.displayOrder)
                    .slice(0, 5)
                    .map((member) => (
                      <div key={member.id} className="p-5 space-y-3">
                        <div className="flex items-center gap-3">
                          <MinecraftAvatarHead
                            username={member.minecraftUsername}
                            avatarUrl={member.avatarUrl}
                            size={40}
                          />
                          <div className="min-w-0">
                            <p className="font-display text-sm font-bold text-[#F8FAFC] truncate">
                              {member.name}
                            </p>
                            <p className="text-xs text-[var(--sc-accent)] font-medium">{member.role}</p>
                          </div>
                        </div>
                        <p className="font-mono text-[11px] text-[#94A3B8]">{member.minecraftUsername}</p>
                        <p className="text-xs leading-relaxed text-[#94A3B8] line-clamp-3">{member.bio}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </section>
        );

      case 'updates':
        return (
          <section key="updates" className="border-t border-white/[0.08] bg-[var(--sc-secondary)]/35">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="lg:col-span-4 space-y-3">
                  <p className="text-xs font-semibold tracking-wide text-[var(--sc-accent)]">
                    Changelog
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
                    Built for consistent tick rates and cross-play stability.
                  </h2>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    Balance patches, seasonal resets, and proxy upgrades are documented transparently.
                  </p>
                </div>
                <div className="lg:col-span-8 divide-y divide-white/[0.08] border-t border-b border-white/[0.08]">
                  {sortedAnnouncements.slice(0, 4).map((u) => (
                    <div key={u.id} className="py-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                      <div className="space-y-1 max-w-2xl">
                        <h3 className="font-display text-sm font-bold text-[#F8FAFC]">{u.title}</h3>
                        <p className="text-xs text-[#94A3B8]">{u.summary}</p>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[#94A3B8] shrink-0">
                        <span>{u.category}</span>
                        <span className="font-mono tabular-nums">{u.publishedAt}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );

      case 'faq':
        return (
          <section key="faq" className="border-t border-white/[0.08]">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-4 space-y-4">
                  <p className="text-xs font-semibold tracking-wide text-[var(--sc-accent)]">
                    Player Support
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                    Frequently Asked Questions
                  </h2>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    Need help linking your Minecraft account or appealing a moderation action?
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/dashboard')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sc-accent)] hover:underline cursor-pointer"
                  >
                    Open Player Support Desk
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="lg:col-span-8 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                  {activeSettings.faqItems.map((item) => {
                    const isOpen = openFaqId === item.id;
                    return (
                      <div key={item.id}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                          className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-[#F8FAFC] hover:text-[var(--sc-accent)] transition-colors cursor-pointer"
                        >
                          <span>{item.question}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[#94A3B8] transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="pb-5 text-sm leading-relaxed text-[#94A3B8]">{item.answer}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <main>
      {activeSettings.maintenanceMode && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-center text-xs font-medium text-amber-200">
          Maintenance Notice: {activeSettings.siteName} is currently in scheduled maintenance mode.
        </div>
      )}
      {dataError && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <ErrorNotice message={dataError} onRetry={() => void reloadAll()} />
        </div>
      )}
      {orderedSections.map((s) => renderSection(s.id))}
    </main>
  );
};
