import React, { useEffect, useState } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import { useNetwork } from '../../context/NetworkContext';
import { StatusIndicator } from '../../components/ui/Primitives';
import type { WebsiteSettings } from '../../types/network';
import { validateServerHost } from '../../utils/networkLogic';

export const ServerConfigTab: React.FC = () => {
  const {
    settings,
    publishSettings,
    javaStatus,
    bedrockStatus,
    refreshServerStatus,
    statusLoading,
    showToast,
  } = useNetwork();
  const [form, setForm] = useState<WebsiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const javaCheck = validateServerHost(form.javaIp);
    if (!javaCheck.valid) {
      showToast(javaCheck.reason || 'Java Server IP must be a valid public hostname or IP address.');
      return;
    }
    if (form.bedrockSupported && form.bedrockIp.trim()) {
      const bedrockCheck = validateServerHost(form.bedrockIp);
      if (!bedrockCheck.valid) {
        showToast(bedrockCheck.reason || 'Bedrock Server IP must be a valid public hostname or IP address.');
        return;
      }
    }
    setSaving(true);
    try {
      await publishSettings(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
            Server Configuration &amp; Integrations
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Manage Java/Bedrock endpoints, supported versions, Discord integration, and live status APIs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshServerStatus()}
            disabled={statusLoading}
            style={{ color: 'var(--sc-accent)' }}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-[var(--sc-secondary)] px-3 py-2 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${statusLoading ? 'animate-spin' : ''}`} />
            Test Live Status
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{ backgroundColor: form.primaryColor }}
            className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-px rounded-lg border border-white/[0.08] bg-white/[0.06] overflow-hidden lg:grid-cols-2">
        <section className="bg-[var(--sc-secondary)]/85 p-6 space-y-4">
          <h3 className="font-display text-sm font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-2.5">
            Connection Endpoints
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sc-java-ip" className="block text-xs text-[#94A3B8] mb-1">
                Java Server IP
              </label>
              <input
                id="sc-java-ip"
                type="text"
                value={form.javaIp}
                onChange={(e) => setForm({ ...form, javaIp: e.target.value })}
                required
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="sc-bedrock-ip" className="block text-xs text-[#94A3B8] mb-1">
                Bedrock Server IP
              </label>
              <input
                id="sc-bedrock-ip"
                type="text"
                value={form.bedrockIp}
                onChange={(e) => setForm({ ...form, bedrockIp: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="sc-bedrock-port" className="block text-xs text-[#94A3B8] mb-1">
                Bedrock Port
              </label>
              <input
                id="sc-bedrock-port"
                type="number"
                min={1}
                max={65535}
                value={form.bedrockPort}
                onChange={(e) => setForm({ ...form, bedrockPort: Number(e.target.value) || 19132 })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="sc-versions" className="block text-xs text-[#94A3B8] mb-1">
                Supported Versions
              </label>
              <input
                id="sc-versions"
                type="text"
                value={form.supportedVersions}
                onChange={(e) => setForm({ ...form, supportedVersions: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="sc-region" className="block text-xs text-[#94A3B8] mb-1">
                Server Region
              </label>
              <input
                id="sc-region"
                type="text"
                value={form.serverRegion}
                onChange={(e) => setForm({ ...form, serverRegion: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="sc-uptime" className="block text-xs text-[#94A3B8] mb-1">
                Server Uptime Label
              </label>
              <input
                id="sc-uptime"
                type="text"
                value={form.serverUptime}
                onChange={(e) => setForm({ ...form, serverUptime: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-2">
            <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={form.javaSupported}
                onChange={(e) => setForm({ ...form, javaSupported: e.target.checked })}
              />
              Java Supported
            </label>
            <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={form.bedrockSupported}
                onChange={(e) => setForm({ ...form, bedrockSupported: e.target.checked })}
              />
              Bedrock Supported
            </label>
            <label className="flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
              />
              Maintenance Mode Banner
            </label>
          </div>

          <div>
            <label htmlFor="sc-desc" className="block text-xs text-[#94A3B8] mb-1">
              Server Description
            </label>
            <textarea
              id="sc-desc"
              rows={3}
              value={form.serverDescription}
              onChange={(e) => setForm({ ...form, serverDescription: e.target.value })}
              className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
            />
          </div>
        </section>

        <section className="bg-[var(--sc-secondary)]/85 p-6 space-y-4">
          <h3 className="font-display text-sm font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-2.5">
            Status APIs, Discord &amp; Plugin Integrations
          </h3>

          <div className="space-y-2.5">
            <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={form.integrations.javaStatusApiEnabled}
                onChange={(e) =>
                  setForm({
                    ...form,
                    integrations: { ...form.integrations, javaStatusApiEnabled: e.target.checked },
                  })
                }
              />
              Enable Live Minecraft Java Status API (mcstatus.io)
            </label>
            <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={form.integrations.bedrockStatusApiEnabled}
                onChange={(e) =>
                  setForm({
                    ...form,
                    integrations: { ...form.integrations, bedrockStatusApiEnabled: e.target.checked },
                  })
                }
              />
              Enable Live Bedrock Status API (mcstatus.io)
            </label>
            <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={form.integrations.minecraftQueryEnabled}
                onChange={(e) =>
                  setForm({
                    ...form,
                    integrations: { ...form.integrations, minecraftQueryEnabled: e.target.checked },
                  })
                }
              />
              Enable Minecraft Server Query Protocol Readout
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sc-discord-inv" className="block text-xs text-[#94A3B8] mb-1">
                Discord Invite URL
              </label>
              <input
                id="sc-discord-inv"
                type="text"
                value={form.discordInviteUrl}
                onChange={(e) => setForm({ ...form, discordInviteUrl: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="sc-discord-guild" className="block text-xs text-[#94A3B8] mb-1">
                Discord Guild ID (live widget)
              </label>
              <input
                id="sc-discord-guild"
                type="text"
                value={form.discordGuildId}
                onChange={(e) => setForm({ ...form, discordGuildId: e.target.value })}
                placeholder="18-digit numeric server ID"
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="sc-papi" className="block text-xs text-[#94A3B8] mb-1">
                PlaceholderAPI / Plugin Bridge URL
              </label>
              <input
                id="sc-papi"
                type="text"
                value={form.integrations.placeholderApiEndpoint}
                onChange={(e) =>
                  setForm({
                    ...form,
                    integrations: { ...form.integrations, placeholderApiEndpoint: e.target.value },
                  })
                }
                placeholder="https://bridge.example.net/api/stats"
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="sc-stats-source" className="block text-xs text-[#94A3B8] mb-1">
                Player Statistics Source
              </label>
              <select
                id="sc-stats-source"
                value={form.integrations.playerStatsDatabaseSource}
                onChange={(e) =>
                  setForm({
                    ...form,
                    integrations: {
                      ...form.integrations,
                      playerStatsDatabaseSource: e.target.value as 'firestore' | 'external_plugin_api',
                    },
                  })
                }
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              >
                <option value="firestore">Firestore Database</option>
                <option value="external_plugin_api">External Server Plugin API</option>
              </select>
            </div>
          </div>

          <div className="border-t border-white/[0.08] pt-4 text-xs text-[#94A3B8] space-y-2">
            <p className="font-semibold text-[#F8FAFC]">Current Probe Readout</p>
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
              <span>Java ({form.javaIp})</span>
              <StatusIndicator
                tone={javaStatus?.online ? 'success' : 'neutral'}
                label={javaStatus?.online ? `Online (${javaStatus.playersOnline} players)` : 'Offline / Unreachable'}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
              <span>Bedrock ({form.bedrockIp}:{form.bedrockPort})</span>
              <StatusIndicator
                tone={bedrockStatus?.online ? 'success' : 'neutral'}
                label={bedrockStatus?.online ? `Online (${bedrockStatus.playersOnline} players)` : 'Offline / Unreachable'}
              />
            </div>
          </div>
        </section>
      </div>
    </form>
  );
};
