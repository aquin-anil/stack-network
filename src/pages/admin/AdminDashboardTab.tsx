import React from 'react';
import { Activity, Calendar, Megaphone, Server, Users } from 'lucide-react';
import { useNetwork } from '../../context/NetworkContext';
import { EmptyState, TableRowsSkeleton } from '../../components/ui/Primitives';

export const AdminDashboardTab: React.FC = () => {
  const {
    activeSettings,
    allUsers,
    players,
    announcements,
    events,
    auditLogs,
    javaStatus,
    bedrockStatus,
    loadingData,
    isSuperAdmin,
    dbInitialized,
    initializingDb,
    initializeDatabase,
  } = useNetwork();

  const onlinePlayers =
    (javaStatus?.online ? javaStatus.playersOnline ?? 0 : 0) +
    (bedrockStatus?.online ? bedrockStatus.playersOnline ?? 0 : 0);

  const upcomingEvents = events.filter((e) => e.status === 'Upcoming' || e.status === 'Live').length;

  return (
    <div className="space-y-8">
      {isSuperAdmin && !dbInitialized && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-indigo-400/35 bg-[var(--sc-secondary)]/80 p-5">
          <div>
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              Firestore Connected — Starter Content Not Yet Seeded
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Write the initial site settings, game modes, announcements, events, staff roster, leaderboard players, and RBAC roles to Firestore.
            </p>
          </div>
          <button
            type="button"
            disabled={initializingDb}
            onClick={() => void initializeDatabase()}
            style={{ backgroundColor: 'var(--sc-primary)' }}
            className="shrink-0 rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60 hover:opacity-90"
          >
            {initializingDb ? 'Seeding Database...' : 'Initialize Database'}
          </button>
        </div>
      )}

      {/* Unified Divided Telemetry Strip */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 divide-y sm:divide-y-0 sm:gap-px sm:bg-white/[0.06] overflow-hidden">
        <div className="bg-[var(--sc-secondary)]/85 p-5">
          <dt className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Website Users</span>
            <Users style={{ color: 'var(--sc-primary)' }} className="h-4 w-4" />
          </dt>
          <dd className="mt-2 font-mono text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {allUsers.length}
          </dd>
          <p className="mt-1 text-[11px] text-[#94A3B8]">Authenticated Firebase accounts</p>
        </div>

        <div className="bg-[var(--sc-secondary)]/85 p-5">
          <dt className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Tracked Player Profiles</span>
            <Users style={{ color: 'var(--sc-accent)' }} className="h-4 w-4" />
          </dt>
          <dd className="mt-2 font-mono text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {players.length}
          </dd>
          <p className="mt-1 text-[11px] text-[#94A3B8]">Public &amp; leaderboard roster</p>
        </div>

        <div className="bg-[var(--sc-secondary)]/85 p-5">
          <dt className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Online Minecraft Players</span>
            <Server className="h-4 w-4 text-emerald-400" />
          </dt>
          <dd className="mt-2 font-mono text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {javaStatus?.online || bedrockStatus?.online ? onlinePlayers : 'Offline / 0'}
          </dd>
          <p className="mt-1 text-[11px] text-[#94A3B8]">
            Network: {activeSettings.maintenanceMode ? 'Maintenance' : 'Operational'}
          </p>
        </div>

        <div className="bg-[var(--sc-secondary)]/85 p-5">
          <dt className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Published Announcements</span>
            <Megaphone style={{ color: 'var(--sc-accent)' }} className="h-4 w-4" />
          </dt>
          <dd className="mt-2 font-mono text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {announcements.length}
          </dd>
          <p className="mt-1 text-[11px] text-[#94A3B8]">News, updates &amp; maintenance notices</p>
        </div>

        <div className="bg-[var(--sc-secondary)]/85 p-5">
          <dt className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Upcoming Events</span>
            <Calendar style={{ color: 'var(--sc-primary)' }} className="h-4 w-4" />
          </dt>
          <dd className="mt-2 font-mono text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {upcomingEvents}
          </dd>
          <p className="mt-1 text-[11px] text-[#94A3B8]">Active tournament schedule</p>
        </div>

        <div className="bg-[var(--sc-secondary)]/85 p-5">
          <dt className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Website Traffic Analytics</span>
            <Activity style={{ color: 'var(--sc-accent)' }} className="h-4 w-4" />
          </dt>
          <dd className="mt-2 font-mono text-sm font-bold text-[#F8FAFC] truncate">
            {activeSettings.integrations.analyticsMeasurementId || 'Not Configured'}
          </dd>
          <p className="mt-1 text-[11px] text-[#94A3B8]">Configured in Global Settings</p>
        </div>
      </dl>

      {loadingData ? (
        <TableRowsSkeleton rows={5} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-3">
              Recent User Registrations
            </h2>
            {allUsers.length === 0 ? (
              <EmptyState
                title="No user records loaded"
                description="Sign in with a permissioned staff account to view live registered Firebase accounts."
              />
            ) : (
              <div className="divide-y divide-white/[0.06] text-xs">
                {allUsers.slice(0, 6).map((u) => (
                  <div key={u.uid} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#F8FAFC] truncate">{u.displayName}</p>
                      <p className="text-[#94A3B8] truncate">{u.email}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p style={{ color: 'var(--sc-accent)' }} className="font-medium">
                        {u.websiteRole}
                      </p>
                      <p className="font-mono text-[#94A3B8]">{u.minecraftUsername || 'Unlinked'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-3">
              Recent Admin Activity
            </h2>
            {auditLogs.length === 0 ? (
              <EmptyState
                title="No audit activity recorded"
                description="Settings updates, role changes, and content modifications are logged automatically."
              />
            ) : (
              <div className="divide-y divide-white/[0.06] text-xs">
                {auditLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="py-3 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#F8FAFC]">{log.action}</span>
                      <span className="font-mono text-[#94A3B8] tabular-nums">
                        {log.createdAt ? log.createdAt.slice(0, 10) : 'Recent'}
                      </span>
                    </div>
                    <p className="text-[#94A3B8] truncate">
                      {log.actorEmail} · {log.target}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
