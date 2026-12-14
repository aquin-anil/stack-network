import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Plus, Save, Search, Star } from 'lucide-react';
import { useNetwork } from '../../context/NetworkContext';
import {
  ConfirmDeleteButton,
  EmptyState,
  StatusIndicator,
} from '../../components/ui/Primitives';
import type { PlayerProfile, UserPrivate, WebsiteRole } from '../../types/network';
import type { LeaderboardMetric } from '../../utils/networkLogic';

export const PlayersAndLeaderboardsTab: React.FC = () => {
  const {
    players,
    allUsers,
    settings,
    publishSettings,
    upsertPlayer,
    removePlayer,
    updateUserAccount,
    showToast,
    isAdmin,
    isSuperAdmin,
    hasPermission,
  } = useNetwork();

  const [playerQuery, setPlayerQuery] = useState('');
  const [lbConfig, setLbConfig] = useState(settings.leaderboardConfig);
  const [addingPlayer, setAddingPlayer] = useState(false);
  const [newPlayer, setNewPlayer] = useState<PlayerProfile>({
    id: '',
    username: '',
    uuid: '',
    rank: 'Member',
    firstJoined: new Date().toISOString().slice(0, 10),
    playtimeHours: 0,
    kills: 0,
    deaths: 0,
    balance: 0,
    wins: 0,
    level: 1,
    achievements: [],
    dataSource: 'server_api',
    featured: false,
    publicVisible: true,
  });

  useEffect(() => {
    setLbConfig(settings.leaderboardConfig);
  }, [settings.leaderboardConfig]);

  const canManagePlayers = !isAdmin || hasPermission('manage_players');
  const canManageLeaderboards = !isAdmin || hasPermission('manage_leaderboards');

  const filteredPlayers = players.filter(
    (p) =>
      !playerQuery.trim() ||
      p.username.toLowerCase().includes(playerQuery.trim().toLowerCase()) ||
      p.uuid.toLowerCase().includes(playerQuery.trim().toLowerCase()),
  );

  const toggleCategory = (cat: LeaderboardMetric) => {
    const exists = lbConfig.enabledCategories.includes(cat);
    const next = exists
      ? lbConfig.enabledCategories.filter((c) => c !== cat)
      : [...lbConfig.enabledCategories, cat];
    if (next.length === 0) return;
    setLbConfig({ ...lbConfig, enabledCategories: next });
  };

  const handleSaveLeaderboardConfig = async () => {
    if (!canManageLeaderboards) {
      showToast('Your role lacks manage_leaderboards permission.');
      return;
    }
    await publishSettings({ ...settings, leaderboardConfig: lbConfig });
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePlayers) {
      showToast('Your role lacks manage_players permission.');
      return;
    }
    if (!newPlayer.username.trim()) return;
    const id = newPlayer.username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    await upsertPlayer({
      ...newPlayer,
      id: id || `player-${Date.now()}`,
      uuid: newPlayer.uuid.trim() || 'pending-sync',
    });
    setAddingPlayer(false);
    setNewPlayer({ ...newPlayer, username: '', uuid: '' });
  };

  const handleUserRoleChange = async (userRec: UserPrivate, role: WebsiteRole) => {
    if (!isAdmin || !hasPermission('manage_players')) {
      showToast('Sign in with player management permission to modify user roles.');
      return;
    }
    if (role === 'Super Admin' && !isSuperAdmin) {
      showToast('Only a Super Admin can grant the Super Admin role.');
      return;
    }
    try {
      await updateUserAccount({ ...userRec, websiteRole: role });
      showToast(`Updated ${userRec.displayName} role to ${role}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update user role.');
    }
  };

  const handleUserStatusToggle = async (userRec: UserPrivate) => {
    if (!isAdmin || !hasPermission('manage_players')) {
      showToast('Sign in with player management permission to update account status.');
      return;
    }
    const nextStatus = userRec.accountStatus === 'Active' ? 'Suspended' : 'Active';
    try {
      await updateUserAccount({ ...userRec, accountStatus: nextStatus });
      showToast(`Account ${userRec.displayName} set to ${nextStatus}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update account status.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Player Management */}
      {canManagePlayers && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Player Management</h2>
              <p className="text-xs text-[#94A3B8]">
                Inspect linked Minecraft UUIDs, visibility, website roles, and tracked player stats.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="search"
                  value={playerQuery}
                  onChange={(e) => setPlayerQuery(e.target.value)}
                  placeholder="Search username or UUID..."
                  aria-label="Search players"
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-secondary)] py-1.5 pl-8 pr-3 text-xs text-[#F8FAFC]"
                />
              </div>
              <button
                type="button"
                onClick={() => setAddingPlayer((v) => !v)}
                style={{ backgroundColor: settings.primaryColor }}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Player Record
              </button>
            </div>
          </div>

          {addingPlayer && (
            <form
              onSubmit={handleAddPlayer}
              className="rounded-lg border border-indigo-400/40 bg-[var(--sc-secondary)]/80 p-5 grid grid-cols-1 gap-3 sm:grid-cols-4"
            >
              <input
                type="text"
                placeholder="Minecraft Username"
                value={newPlayer.username}
                onChange={(e) => setNewPlayer({ ...newPlayer, username: e.target.value })}
                required
                className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs text-[#F8FAFC]"
              />
              <input
                type="text"
                placeholder="UUID (optional)"
                value={newPlayer.uuid}
                onChange={(e) => setNewPlayer({ ...newPlayer, uuid: e.target.value })}
                className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs font-mono text-[#F8FAFC]"
              />
              <input
                type="text"
                placeholder="Rank (e.g. Cloud+)"
                value={newPlayer.rank}
                onChange={(e) => setNewPlayer({ ...newPlayer, rank: e.target.value })}
                className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs text-[#F8FAFC]"
              />
              <button
                type="submit"
                style={{ backgroundColor: settings.primaryColor }}
                className="rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Save Player
              </button>
            </form>
          )}

          {filteredPlayers.length === 0 ? (
            <EmptyState
              title="No player records match"
              description="Clear the search filter or add a new tracked Minecraft player record."
              actionLabel={playerQuery ? 'Clear Search' : undefined}
              onAction={playerQuery ? () => setPlayerQuery('') : undefined}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] text-xs text-[#94A3B8]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Player</th>
                    <th className="px-4 py-3 font-semibold">UUID</th>
                    <th className="px-4 py-3 font-semibold">Rank</th>
                    <th className="px-4 py-3 font-semibold">Source</th>
                    <th className="px-4 py-3 font-semibold text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredPlayers.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-semibold text-[#F8FAFC]">{p.username}</td>
                      <td className="px-4 py-3 font-mono text-[#94A3B8]">{p.uuid}</td>
                      <td className="px-4 py-3 text-[#CBD5E1]">{p.rank}</td>
                      <td style={{ color: 'var(--sc-accent)' }} className="px-4 py-3">
                        {p.dataSource === 'server_api' ? 'Server API' : 'Demo Preview'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Feature ${p.username}`}
                            onClick={() => void upsertPlayer({ ...p, featured: !p.featured })}
                            className={`p-1.5 rounded cursor-pointer ${
                              p.featured ? 'text-amber-400' : 'text-[#94A3B8]'
                            }`}
                          >
                            <Star className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Toggle public visibility for ${p.username}`}
                            onClick={() => void upsertPlayer({ ...p, publicVisible: !p.publicVisible })}
                            className="p-1.5 rounded text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                          >
                            {p.publicVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          </button>
                          <ConfirmDeleteButton
                            label={`Delete ${p.username}`}
                            onConfirm={() => removePlayer(p.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Website User Accounts (Firebase Auth) */}
          <div className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-2.5">
              Website Accounts &amp; Role Assignment ({allUsers.length})
            </h3>
            {allUsers.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">
                Registered Firebase user accounts appear here when signed in with player management access.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06] text-xs">
                {allUsers.map((u) => (
                  <div key={u.uid} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-semibold text-[#F8FAFC]">{u.displayName}</p>
                      <p className="text-[#94A3B8]">
                        {u.email} · MC: <span className="font-mono">{u.minecraftUsername || 'Unlinked'}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <select
                        aria-label={`Role for ${u.displayName}`}
                        value={u.websiteRole}
                        onChange={(e) => void handleUserRoleChange(u, e.target.value as WebsiteRole)}
                        className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
                      >
                        <option value="Player">Player</option>
                        <option value="Support Staff">Support Staff</option>
                        <option value="Content Manager">Content Manager</option>
                        <option value="Moderator">Moderator</option>
                        <option value="Administrator">Administrator</option>
                        <option value="Super Admin" disabled={!isSuperAdmin}>
                          Super Admin
                        </option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleUserStatusToggle(u)}
                        className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-2.5 py-1.5 cursor-pointer"
                      >
                        <StatusIndicator label={u.accountStatus} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Leaderboard Management */}
      {canManageLeaderboards && (
        <section className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-6 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.08] pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Leaderboard Configuration
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Control categories, refresh intervals, display limits, and data source notices.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleSaveLeaderboardConfig()}
              style={{ backgroundColor: settings.primaryColor }}
              className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer self-start sm:self-auto"
            >
              <Save className="h-3.5 w-3.5" />
              Save Leaderboard Config
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="lb-limit" className="block text-xs text-[#94A3B8] mb-1">
                Display Limit per Page
              </label>
              <input
                id="lb-limit"
                type="number"
                min={5}
                max={50}
                value={lbConfig.displayLimit}
                onChange={(e) => setLbConfig({ ...lbConfig, displayLimit: Number(e.target.value) || 10 })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="lb-refresh" className="block text-xs text-[#94A3B8] mb-1">
                Refresh Interval (seconds)
              </label>
              <input
                id="lb-refresh"
                type="number"
                min={15}
                max={3600}
                value={lbConfig.refreshIntervalSeconds}
                onChange={(e) =>
                  setLbConfig({ ...lbConfig, refreshIntervalSeconds: Number(e.target.value) || 60 })
                }
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="lb-source-label" className="block text-xs text-[#94A3B8] mb-1">
                Data Source Label
              </label>
              <input
                id="lb-source-label"
                type="text"
                value={lbConfig.dataSourceLabel}
                onChange={(e) => setLbConfig({ ...lbConfig, dataSourceLabel: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={lbConfig.enabled}
                onChange={(e) => setLbConfig({ ...lbConfig, enabled: e.target.checked })}
              />
              Show Leaderboards on Homepage
            </label>
            {(
              [
                { key: 'playtimeHours', label: 'Playtime' },
                { key: 'kills', label: 'Kills' },
                { key: 'balance', label: 'Balance' },
                { key: 'wins', label: 'Wins' },
                { key: 'level', label: 'Levels' },
              ] as const
            ).map((cat) => (
              <label key={cat.key} className="flex items-center gap-1.5 text-xs text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={lbConfig.enabledCategories.includes(cat.key)}
                  onChange={() => toggleCategory(cat.key)}
                />
                {cat.label}
              </label>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
