import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpDown, Award, Search } from 'lucide-react';
import { useNetwork } from '../context/NetworkContext';
import { MinecraftAvatarHead } from '../components/MinecraftVisuals';
import {
  EmptyState,
  ErrorNotice,
  TableRowsSkeleton,
} from '../components/ui/Primitives';
import { sortAndFilterPlayers, type LeaderboardMetric } from '../utils/networkLogic';

interface LeaderboardsPageProps {
  selectedUsername?: string;
  onNavigate: (path: string) => void;
}

const METRIC_LABELS: Record<LeaderboardMetric, string> = {
  playtimeHours: 'Playtime',
  kills: 'Kills',
  balance: 'Economy Balance',
  wins: 'Wins',
  level: 'Levels',
};

export const LeaderboardsPage: React.FC<LeaderboardsPageProps> = ({
  selectedUsername,
  onNavigate,
}) => {
  const { players, activeSettings, loadingData, dataError, reloadAll } = useNetwork();
  const [sortBy, setSortBy] = useState<LeaderboardMetric>('playtimeHours');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [query, setQuery] = useState('');
  const [dataSourceFilter, setDataSourceFilter] = useState<'all' | 'demo' | 'server_api'>('all');
  const [page, setPage] = useState(1);

  const pageSize = Math.min(20, activeSettings.leaderboardConfig.displayLimit || 10);

  const selectedPlayer = useMemo(() => {
    if (!selectedUsername) return undefined;
    let decoded = selectedUsername;
    try {
      decoded = decodeURIComponent(selectedUsername);
    } catch {
      decoded = selectedUsername;
    }
    const lower = decoded.toLowerCase();
    return players.find((p) => p.publicVisible && p.username.toLowerCase() === lower);
  }, [selectedUsername, players]);

  const board = useMemo(
    () =>
      sortAndFilterPlayers(players, {
        sortBy,
        sortDir,
        query,
        dataSourceFilter,
        page,
        pageSize,
      }),
    [players, sortBy, sortDir, query, dataSourceFilter, page, pageSize],
  );

  if (selectedUsername) {
    if (loadingData) {
      return (
        <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
          <TableRowsSkeleton rows={4} />
        </main>
      );
    }

    if (!selectedPlayer) {
      return (
        <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 space-y-6">
          <EmptyState
            title="Player profile not found"
            description="This player profile is either set to private or does not exist in the current roster."
            actionLabel="Back to Leaderboards"
            onAction={() => onNavigate('/leaderboards')}
          />
        </main>
      );
    }

    const kdRatio =
      selectedPlayer.deaths > 0
        ? (selectedPlayer.kills / selectedPlayer.deaths).toFixed(2)
        : selectedPlayer.kills.toFixed(2);

    return (
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <button
          type="button"
          onClick={() => onNavigate('/leaderboards')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Leaderboards
        </button>

        {/* Player Dossier Header */}
        <section className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
          <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.08]">
            <div className="flex items-center gap-4">
              <MinecraftAvatarHead username={selectedPlayer.username} size={68} />
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                  <span style={{ color: 'var(--sc-accent)' }} className="font-semibold">
                    {selectedPlayer.rank}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {selectedPlayer.dataSource === 'server_api'
                      ? 'Synced via Server API'
                      : 'Demo Preview Dataset'}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight truncate">
                  {selectedPlayer.username}
                </h1>
                <p className="font-mono text-xs text-[#94A3B8] break-all">
                  UUID: {selectedPlayer.uuid}
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right text-xs text-[#94A3B8] shrink-0">
              <p className="text-xs">First Joined</p>
              <p className="font-mono text-sm font-semibold text-[#F8FAFC] mt-0.5 tabular-nums">
                {selectedPlayer.firstJoined}
              </p>
            </div>
          </div>

          {/* Divided 6-Metric Telemetry Strip */}
          <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
            <div className="p-4 sm:p-5">
              <dt className="text-xs text-[#94A3B8]">Playtime</dt>
              <dd className="mt-1 font-mono text-lg font-bold text-[#F8FAFC] tabular-nums">
                {selectedPlayer.playtimeHours}h
              </dd>
            </div>
            <div className="p-4 sm:p-5">
              <dt className="text-xs text-[#94A3B8]">Kills</dt>
              <dd className="mt-1 font-mono text-lg font-bold text-[#F8FAFC] tabular-nums">
                {selectedPlayer.kills.toLocaleString()}
              </dd>
            </div>
            <div className="p-4 sm:p-5">
              <dt className="text-xs text-[#94A3B8]">Deaths (K/D)</dt>
              <dd className="mt-1 font-mono text-lg font-bold text-[#F8FAFC] tabular-nums">
                {selectedPlayer.deaths} <span className="text-xs text-[#94A3B8]">({kdRatio})</span>
              </dd>
            </div>
            <div className="p-4 sm:p-5">
              <dt className="text-xs text-[#94A3B8]">Economy</dt>
              <dd style={{ color: 'var(--sc-accent)' }} className="mt-1 font-mono text-lg font-bold tabular-nums">
                ${selectedPlayer.balance.toLocaleString()}
              </dd>
            </div>
            <div className="p-4 sm:p-5">
              <dt className="text-xs text-[#94A3B8]">Wins</dt>
              <dd className="mt-1 font-mono text-lg font-bold text-emerald-400 tabular-nums">
                {selectedPlayer.wins}
              </dd>
            </div>
            <div className="p-4 sm:p-5">
              <dt className="text-xs text-[#94A3B8]">Level</dt>
              <dd className="mt-1 font-mono text-lg font-bold text-[#F8FAFC] tabular-nums">
                {selectedPlayer.level}
              </dd>
            </div>
          </dl>
        </section>

        {/* Achievements List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Recorded Achievements</h2>
            <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
              {selectedPlayer.achievements.length} unlocked
            </span>
          </div>
          {selectedPlayer.achievements.length === 0 ? (
            <EmptyState
              title="No achievements recorded yet"
              description="Seasonal milestones and tournament commendations unlocked by this player will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-px rounded-lg border border-white/[0.08] bg-white/[0.06] overflow-hidden sm:grid-cols-2">
              {selectedPlayer.achievements.map((ach) => (
                <div
                  key={ach.id}
                  className="flex items-start gap-3.5 bg-[var(--sc-secondary)]/85 p-5"
                >
                  <Award style={{ color: 'var(--sc-accent)' }} className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#F8FAFC]">{ach.title}</p>
                    <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">{ach.description}</p>
                    <p className="font-mono text-[11px] text-[#94A3B8] mt-2 tabular-nums">
                      Unlocked {ach.unlockedAt}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <header className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#94A3B8]">
            Competitive Standings
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#F8FAFC] tracking-tight">
            Leaderboards
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8]">
            {activeSettings.leaderboardConfig.dataSourceLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search username..."
              aria-label="Search player username"
              className="w-full sm:w-52 rounded-md border border-white/[0.1] bg-[var(--sc-secondary)] py-2 pl-9 pr-3 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by data source"
            value={dataSourceFilter}
            onChange={(e) => {
              setDataSourceFilter(e.target.value as 'all' | 'demo' | 'server_api');
              setPage(1);
            }}
            className="rounded-md border border-white/[0.1] bg-[var(--sc-secondary)] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#6366F1] focus:outline-none"
          >
            <option value="all">All Sources</option>
            <option value="server_api">Server API Only</option>
            <option value="demo">Demo Preview Only</option>
          </select>

          <button
            type="button"
            onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            className="inline-flex items-center gap-2 rounded-md border border-white/[0.1] bg-[var(--sc-secondary)] px-3 py-2 text-sm text-[#F8FAFC] hover:border-white/25 cursor-pointer"
          >
            <ArrowUpDown style={{ color: 'var(--sc-accent)' }} className="h-4 w-4" />
            <span>{sortDir === 'desc' ? 'Highest' : 'Lowest'}</span>
          </button>
        </div>
      </header>

      {dataError && <ErrorNotice message={dataError} onRetry={() => void reloadAll()} />}

      {/* Underline Category Tabs */}
      <nav aria-label="Leaderboard categories" className="flex overflow-x-auto border-b border-white/[0.08] gap-6">
        {activeSettings.leaderboardConfig.enabledCategories.map((metric) => {
          const active = sortBy === metric;
          return (
            <button
              key={metric}
              type="button"
              onClick={() => {
                setSortBy(metric);
                setPage(1);
              }}
              style={active ? { borderColor: 'var(--sc-primary)' } : undefined}
              className={`border-b-2 pb-3 pt-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'text-[#F8FAFC]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {METRIC_LABELS[metric]}
            </button>
          );
        })}
      </nav>

      {loadingData ? (
        <TableRowsSkeleton rows={8} />
      ) : board.items.length === 0 ? (
        <EmptyState
          title="No matching players found"
          description="Adjust your search query or data source filter to inspect other player standings."
          actionLabel="Reset Filters"
          onAction={() => {
            setQuery('');
            setDataSourceFilter('all');
            setPage(1);
          }}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] text-xs text-[#94A3B8]">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Pos</th>
                <th className="px-5 py-3.5 font-semibold">Player</th>
                <th className="px-5 py-3.5 font-semibold">Rank</th>
                <th className="px-5 py-3.5 font-semibold text-right">Playtime</th>
                <th className="px-5 py-3.5 font-semibold text-right">Kills</th>
                <th className="px-5 py-3.5 font-semibold text-right">Balance</th>
                <th className="px-5 py-3.5 font-semibold text-right">Wins</th>
                <th className="px-5 py-3.5 font-semibold text-right">Level</th>
                <th className="px-5 py-3.5 font-semibold text-right">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {board.items.map((player, idx) => (
                <tr
                  key={player.id}
                  onClick={() => onNavigate(`/players/${encodeURIComponent(player.username)}`)}
                  className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <td className="px-5 py-3.5 font-mono text-xs text-[#94A3B8] tabular-nums">
                    #{(board.currentPage - 1) * pageSize + idx + 1}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <MinecraftAvatarHead username={player.username} size={32} />
                      <span className="font-semibold text-[#F8FAFC]">{player.username}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#94A3B8]">{player.rank}</td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#F8FAFC]">
                    {player.playtimeHours}h
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#F8FAFC]">
                    {player.kills.toLocaleString()}
                  </td>
                  <td style={{ color: 'var(--sc-accent)' }} className="px-5 py-3.5 text-right font-mono tabular-nums">
                    ${player.balance.toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums text-emerald-400">
                    {player.wins}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#F8FAFC]">
                    {player.level}
                  </td>
                  <td className="px-5 py-3.5 text-right text-xs text-[#94A3B8]">
                    {player.dataSource === 'server_api' ? 'Server API' : 'Demo'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {board.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#94A3B8]">
          <span className="font-mono tabular-nums">
            Page {board.currentPage} of {board.totalPages} ({board.totalItems} players)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={board.currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-white/[0.1] bg-[var(--sc-secondary)] px-3 py-1.5 text-[#F8FAFC] disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={board.currentPage >= board.totalPages}
              onClick={() => setPage((p) => Math.min(board.totalPages, p + 1))}
              className="rounded-md border border-white/[0.1] bg-[var(--sc-secondary)] px-3 py-1.5 text-[#F8FAFC] disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
