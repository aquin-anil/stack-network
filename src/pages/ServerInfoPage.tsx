import React from 'react';
import { Globe, RefreshCw, Server, Terminal } from 'lucide-react';
import { useNetwork } from '../context/NetworkContext';
import { CopyValueButton, StatusIndicator } from '../components/ui/Primitives';

interface ServerInfoPageProps {
  onNavigate: (path: string) => void;
}

export const ServerInfoPage: React.FC<ServerInfoPageProps> = ({ onNavigate }) => {
  const {
    activeSettings,
    gameModes,
    javaStatus,
    bedrockStatus,
    statusLoading,
    refreshServerStatus,
    showToast,
  } = useNetwork();

  const visibleModes = [...gameModes]
    .filter((m) => !m.hidden)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[var(--sc-accent)]">
            Infrastructure
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F8FAFC]">Server Information</h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Connection endpoints, live Java & Bedrock status telemetry, and platform join instructions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshServerStatus()}
          disabled={statusLoading}
          style={{ backgroundColor: 'var(--sc-primary)' }}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${statusLoading ? 'animate-spin' : ''}`} />
          Query Live Status
        </button>
      </div>

      {/* Unified Dual-Endpoint Matrix */}
      <div className="grid grid-cols-1 divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/50 lg:grid-cols-2 lg:divide-y-0 lg:divide-x">
        <section className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Server className="h-4 w-4 text-[#6366F1]" />
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Java Edition Endpoint</h2>
            </div>
            <StatusIndicator
              tone={statusLoading ? 'neutral' : javaStatus?.online ? 'success' : 'danger'}
              label={statusLoading ? 'Querying...' : javaStatus?.online ? 'Online' : 'Offline / Unreachable'}
            />
          </div>

          <div className="flex items-center justify-between border-y border-white/[0.08] py-3">
            <span className="font-mono text-base font-bold text-[#F8FAFC]">{activeSettings.javaIp}</span>
            <CopyValueButton
              value={activeSettings.javaIp}
              label="Copy IP"
              onCopySuccess={(v) => showToast(`Copied ${v}`)}
              className="text-[var(--sc-accent)]"
            />
          </div>

          <dl className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <dt className="text-[#94A3B8]">Live Players</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-[#F8FAFC] tabular-nums">
                {javaStatus?.online ? `${javaStatus.playersOnline ?? 0} / ${javaStatus.playersMax ?? 0}` : 'N/A'}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Detected Version</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-[#F8FAFC]">
                {javaStatus?.version || activeSettings.supportedVersions}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Status Source</dt>
              <dd className="mt-1 font-mono text-sm text-[#CBD5E1]">{javaStatus?.source || 'pending'}</dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">API Latency</dt>
              <dd className="mt-1 font-mono text-sm text-[#CBD5E1] tabular-nums">
                {javaStatus?.latencyMs ? `${javaStatus.latencyMs}ms` : '—'}
              </dd>
            </div>
          </dl>

          {javaStatus?.motd && (
            <p className="text-xs text-[#94A3B8] border-t border-white/[0.06] pt-3 font-mono">
              MOTD: {javaStatus.motd}
            </p>
          )}
        </section>

        <section className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Globe className="h-4 w-4 text-[var(--sc-accent)]" />
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Bedrock Edition Endpoint</h2>
            </div>
            <StatusIndicator
              tone={
                !activeSettings.bedrockSupported
                  ? 'neutral'
                  : statusLoading
                    ? 'neutral'
                    : bedrockStatus?.online
                      ? 'success'
                      : 'danger'
              }
              label={
                !activeSettings.bedrockSupported
                  ? 'Disabled'
                  : statusLoading
                    ? 'Querying...'
                    : bedrockStatus?.online
                      ? 'Online'
                      : 'Offline / Unreachable'
              }
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-y border-white/[0.08] py-3">
            <div className="flex items-baseline gap-3 min-w-0">
              <span className="font-mono text-base font-bold text-[#F8FAFC] truncate">
                {activeSettings.bedrockIp}
              </span>
              <span className="font-mono text-xs text-[#94A3B8] shrink-0 tabular-nums">
                Port {activeSettings.bedrockPort}
              </span>
            </div>
            <CopyValueButton
              value={`${activeSettings.bedrockIp}:${activeSettings.bedrockPort}`}
              label="Copy"
              onCopySuccess={(v) => showToast(`Copied ${v}`)}
              className="text-[var(--sc-accent)]"
            />
          </div>

          <dl className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <dt className="text-[#94A3B8]">Region</dt>
              <dd className="mt-1 font-medium text-sm text-[#F8FAFC]">{activeSettings.serverRegion}</dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Configured Uptime</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                {activeSettings.serverUptime}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Network Status</dt>
              <dd className="mt-1 text-sm text-[#F8FAFC]">
                {activeSettings.maintenanceMode ? 'Scheduled Maintenance' : 'Operational'}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Supported Versions</dt>
              <dd className="mt-1 font-mono text-sm text-[#CBD5E1]">{activeSettings.supportedVersions}</dd>
            </div>
          </dl>
        </section>
      </div>

      {/* How to Join Walkthroughs */}
      <section className="grid grid-cols-1 gap-8 border-y border-white/[0.08] py-8 lg:grid-cols-2 lg:gap-12">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[#6366F1]">
            <Terminal className="h-4 w-4" />
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">How to Join on Java Edition</h2>
          </div>
          <ol className="divide-y divide-white/[0.06] text-sm text-[#94A3B8]">
            <li className="py-2.5">01. Open Minecraft Java Edition ({activeSettings.supportedVersions}).</li>
            <li className="py-2.5">02. Select Multiplayer and click Add Server.</li>
            <li className="py-2.5">
              03. Enter <span className="font-mono text-[#F8FAFC]">{activeSettings.javaIp}</span> as the Server Address.
            </li>
            <li className="py-2.5">04. Save and double-click the entry to connect to the Sky Citadel Hub.</li>
          </ol>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[var(--sc-accent)]">
            <Terminal className="h-4 w-4" />
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">How to Join on Bedrock Edition</h2>
          </div>
          <ol className="divide-y divide-white/[0.06] text-sm text-[#94A3B8]">
            <li className="py-2.5">01. Launch Minecraft on Windows, iOS, Android, or console.</li>
            <li className="py-2.5">02. Open Play, switch to the Servers tab, and click Add Server.</li>
            <li className="py-2.5">
              03. Enter IP <span className="font-mono text-[#F8FAFC]">{activeSettings.bedrockIp}</span> and Port{' '}
              <span className="font-mono text-[#F8FAFC]">{activeSettings.bedrockPort}</span>.
            </li>
            <li className="py-2.5">04. Save and select Join Server to enter cross-play realms.</li>
          </ol>
        </div>
      </section>

      {/* Realm Routing Table */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Available Network Realms</h2>
        <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/40">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] text-xs text-[#94A3B8]">
              <tr>
                <th className="px-5 py-3 font-semibold">Realm</th>
                <th className="px-5 py-3 font-semibold">Direct Address</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {visibleModes.map((mode) => (
                <tr
                  key={mode.id}
                  onClick={() => onNavigate(`/modes/${mode.slug}`)}
                  className="h-11 hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <td className="px-5 py-2.5 font-semibold text-[#F8FAFC]">{mode.name}</td>
                  <td className="px-5 py-2.5 font-mono text-xs text-[#CBD5E1]">
                    {mode.serverAddress || activeSettings.javaIp}
                  </td>
                  <td className="px-5 py-2.5">
                    <StatusIndicator label={mode.status} />
                  </td>
                  <td className="px-5 py-2.5 text-right text-xs font-semibold text-[var(--sc-accent)]">
                    Inspect
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};
