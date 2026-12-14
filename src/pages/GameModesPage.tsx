import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useNetwork } from '../context/NetworkContext';
import { ResilientBanner } from '../components/MinecraftVisuals';
import {
  CopyValueButton,
  EmptyState,
  StatusIndicator,
  TableRowsSkeleton,
} from '../components/ui/Primitives';
import type { GameModeStatus } from '../types/network';

interface GameModesPageProps {
  selectedSlug?: string;
  onNavigate: (path: string) => void;
}

export const GameModesPage: React.FC<GameModesPageProps> = ({ selectedSlug, onNavigate }) => {
  const { gameModes, activeSettings, loadingData, showToast } = useNetwork();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | GameModeStatus>('All');

  const visibleModes = useMemo(
    () =>
      [...gameModes]
        .filter((m) => !m.hidden)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [gameModes],
  );

  const selectedMode = useMemo(
    () => (selectedSlug ? visibleModes.find((m) => m.slug === selectedSlug) : undefined),
    [selectedSlug, visibleModes],
  );

  const filteredModes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleModes.filter((m) => {
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.tagline.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [visibleModes, search, statusFilter]);

  if (selectedSlug) {
    if (loadingData && !selectedMode) {
      return (
        <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <TableRowsSkeleton rows={5} />
        </main>
      );
    }

    if (!selectedMode) {
      return (
        <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <EmptyState
            title="Game mode not found"
            description="The requested realm is hidden or does not exist in the active network roster."
            actionLabel="Back to Game Modes"
            onAction={() => onNavigate('/modes')}
          />
        </main>
      );
    }

    const joinIp = selectedMode.serverAddress || activeSettings.javaIp;

    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <button
          type="button"
          onClick={() => onNavigate('/modes')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          All Game Modes
        </button>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 8 cols: Visual Brief & Gallery */}
          <div className="lg:col-span-8 space-y-8">
            <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/50">
              <div className="h-64 sm:h-80 border-b border-white/[0.08]">
                <ResilientBanner
                  src={selectedMode.bannerUrl}
                  alt={`${selectedMode.name} banner`}
                  title={selectedMode.name}
                  subtitle={selectedMode.tagline}
                  className="h-full w-full"
                />
              </div>
              <div className="p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#94A3B8]">
                  <StatusIndicator label={selectedMode.status} />
                  <span aria-hidden="true">/</span>
                  <span className="font-mono text-[#F8FAFC]">{joinIp}</span>
                  {selectedMode.playerCount !== null && (
                    <>
                      <span aria-hidden="true">/</span>
                      <span className="font-mono tabular-nums">{selectedMode.playerCount} Playing</span>
                    </>
                  )}
                </div>
                <h1 className="font-display text-3xl font-bold text-[#F8FAFC]">{selectedMode.name}</h1>
                <p className="text-base text-[#CBD5E1] leading-relaxed">{selectedMode.description}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 border-t border-white/[0.08] pt-8">
              <div className="space-y-3">
                <h2 className="font-display text-base font-bold text-[#F8FAFC]">Realm Features</h2>
                <ul className="divide-y divide-white/[0.06] text-sm text-[#CBD5E1]">
                  {selectedMode.features.map((feat, i) => (
                    <li key={i} className="py-2.5 flex items-start gap-2.5">
                      <span className="font-mono text-xs text-[var(--sc-accent)] mt-0.5 shrink-0">
                        0{i + 1}
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-base font-bold text-[#F8FAFC]">Mode Rules & Fair Play</h2>
                <ul className="divide-y divide-white/[0.06] text-sm text-[#94A3B8]">
                  {selectedMode.rules.map((rule, i) => (
                    <li key={i} className="py-2.5 flex items-start gap-2.5">
                      <span className="font-mono text-xs text-[#6366F1] mt-0.5 shrink-0">
                        0{i + 1}
                      </span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {selectedMode.gallery.length > 0 && (
              <div className="space-y-3 pt-6 border-t border-white/[0.08]">
                <h2 className="font-display text-base font-bold text-[#F8FAFC]">Realm Screenshots</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {selectedMode.gallery.map((imgUrl, idx) => (
                    <div key={idx} className="overflow-hidden rounded-lg border border-white/[0.08] h-48">
                      <ResilientBanner
                        src={imgUrl}
                        alt={`${selectedMode.name} screenshot ${idx + 1}`}
                        title={selectedMode.name}
                        className="h-full w-full"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right 4 cols: Sticky Connection Ledger */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/60 divide-y divide-white/[0.08]">
              <div className="p-5 space-y-1">
                <p className="text-xs font-semibold tracking-wide text-[#94A3B8]">
                  Connection Ledger
                </p>
                <p className="font-display text-lg font-bold text-[#F8FAFC]">{selectedMode.name}</p>
              </div>

              <div className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#94A3B8]">Java Server Address</p>
                  <p className="mt-1 font-mono text-sm font-bold text-[#F8FAFC] truncate">{joinIp}</p>
                </div>
                <CopyValueButton
                  value={joinIp}
                  label="Copy IP"
                  copiedLabel="Copied"
                  onCopySuccess={(v) => showToast(`Copied ${v}`)}
                  className="rounded-md bg-[var(--sc-primary)] px-3 py-2 text-white"
                />
              </div>

              {activeSettings.bedrockSupported && (
                <div className="p-5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[#94A3B8]">Bedrock Cross-Play</p>
                    <p className="mt-1 font-mono text-xs text-[#F8FAFC] truncate">
                      {activeSettings.bedrockIp}:{activeSettings.bedrockPort}
                    </p>
                  </div>
                  <CopyValueButton
                    value={`${activeSettings.bedrockIp}:${activeSettings.bedrockPort}`}
                    label="Copy"
                    onCopySuccess={(v) => showToast(`Copied ${v}`)}
                    className="border border-white/10 px-2.5 py-1.5 text-[var(--sc-accent)]"
                  />
                </div>
              )}

              <div className="p-5 space-y-2 text-xs text-[#94A3B8] leading-relaxed">
                <p className="font-semibold text-[#F8FAFC]">How to enter {selectedMode.name}</p>
                <p>
                  Launch Minecraft ({activeSettings.supportedVersions}), connect to{' '}
                  <span className="font-mono text-[#F8FAFC]">{joinIp}</span>, and use the Hub realm compass to warp directly into {selectedMode.name}.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[var(--sc-accent)]">
            Network Realms
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F8FAFC]">Game Modes</h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Inspect server endpoints, custom mechanics, and realm rules across {activeSettings.siteName}.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search game modes..."
              aria-label="Search game modes"
              className="w-full sm:w-64 rounded-md border border-white/10 bg-[var(--sc-secondary)] py-2 pl-9 pr-3 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]"
            />
          </div>

          <div className="flex items-center border border-white/10 rounded-md overflow-hidden bg-[var(--sc-secondary)]">
            {(['All', 'Online', 'Maintenance', 'Offline'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[var(--sc-primary)] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loadingData && visibleModes.length === 0 ? (
        <TableRowsSkeleton rows={5} />
      ) : filteredModes.length === 0 ? (
        <EmptyState
          title="No matching game modes"
          description="No active realms match your current search or status filter."
          actionLabel="Clear Filters"
          onAction={() => {
            setSearch('');
            setStatusFilter('All');
          }}
        />
      ) : (
        <div className="divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/40">
          {filteredModes.map((mode) => (
            <article
              key={mode.id}
              className="grid grid-cols-1 gap-6 p-5 sm:p-6 md:grid-cols-12 md:items-center hover:bg-white/[0.02] transition-colors"
            >
              <div className="md:col-span-4 h-44 overflow-hidden rounded-md border border-white/[0.08]">
                <ResilientBanner
                  src={mode.bannerUrl}
                  alt={`${mode.name} banner`}
                  title={mode.name}
                  subtitle={mode.tagline}
                  className="h-full w-full"
                />
              </div>

              <div className="md:col-span-5 space-y-2">
                <div className="flex items-center gap-3 text-xs">
                  <StatusIndicator label={mode.status} />
                  <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                  <span className="font-mono text-[#94A3B8]">
                    {mode.serverAddress || activeSettings.javaIp}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-[#F8FAFC]">{mode.name}</h2>
                <p className="text-sm text-[#94A3B8] leading-relaxed">{mode.tagline}</p>
                {mode.features[0] && (
                  <p className="text-xs text-[#CBD5E1] pt-1">
                    Highlight: {mode.features[0]}
                  </p>
                )}
              </div>

              <div className="md:col-span-3 flex flex-col gap-2 md:items-end">
                <button
                  type="button"
                  onClick={() => onNavigate(`/modes/${mode.slug}`)}
                  style={{ backgroundColor: 'var(--sc-primary)' }}
                  className="inline-flex min-h-[40px] w-full md:w-auto items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  Inspect Realm
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <CopyValueButton
                  value={mode.serverAddress || activeSettings.javaIp}
                  label={`Copy ${mode.serverAddress || activeSettings.javaIp}`}
                  onCopySuccess={(v) => showToast(`Copied ${v}`)}
                  className="px-2 py-1 text-[#94A3B8] hover:text-[#F8FAFC] font-mono"
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};
