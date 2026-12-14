import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Eye, EyeOff, Plus, Star } from 'lucide-react';
import { useNetwork } from '../../context/NetworkContext';
import {
  ConfirmDeleteButton,
  EmptyState,
  StatusIndicator,
} from '../../components/ui/Primitives';
import type { GameMode, GameModeStatus } from '../../types/network';
import { slugify } from '../../utils/networkLogic';

const EMPTY_MODE: GameMode = {
  id: '',
  slug: '',
  name: '',
  tagline: '',
  description: '',
  bannerUrl: '',
  status: 'Online',
  serverAddress: 'play.stackcloud.net',
  featured: false,
  hidden: false,
  displayOrder: 10,
  playerCount: null,
  features: ['Custom balanced progression'],
  rules: ['Follow core network fair-play rules'],
  gallery: [],
};

export const GameModesAdminTab: React.FC = () => {
  const { gameModes, upsertGameMode, removeGameMode, activeSettings } = useNetwork();
  const [editing, setEditing] = useState<GameMode | null>(null);
  const [featuresText, setFeaturesText] = useState('');
  const [rulesText, setRulesText] = useState('');
  const [galleryText, setGalleryText] = useState('');
  const [saving, setSaving] = useState(false);

  const sortedModes = [...gameModes].sort((a, b) => a.displayOrder - b.displayOrder);

  const startEdit = (mode: GameMode) => {
    setEditing({ ...mode });
    setFeaturesText(mode.features.join('\n'));
    setRulesText(mode.rules.join('\n'));
    setGalleryText(mode.gallery.join('\n'));
  };

  const startNew = () => {
    const nextOrder = sortedModes.length + 1;
    startEdit({
      ...EMPTY_MODE,
      id: `mode-${Date.now()}`,
      serverAddress: activeSettings.javaIp,
      displayOrder: nextOrder,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    setSaving(true);
    try {
      const cleanSlug = slugify(editing.slug || editing.name) || `mode-${Date.now()}`;
      await upsertGameMode({
        ...editing,
        id: editing.id || cleanSlug,
        slug: cleanSlug,
        features: featuresText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        rules: rulesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        gallery: galleryText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const moveOrder = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sortedModes.length) return;
    const a = sortedModes[index];
    const b = sortedModes[target];
    await upsertGameMode({ ...a, displayOrder: b.displayOrder });
    await upsertGameMode({ ...b, displayOrder: a.displayOrder });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Game Mode Management</h2>
          <p className="text-xs text-[#94A3B8]">
            Create, edit, feature, hide, reorder, or remove any Minecraft realm.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          style={{ backgroundColor: activeSettings.primaryColor }}
          className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New Game Mode
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-lg border border-indigo-400/40 bg-[var(--sc-secondary)]/80 p-6 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-2.5">
            {gameModes.some((m) => m.id === editing.id) ? `Editing ${editing.name}` : 'Create Game Mode'}
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="gm-name" className="block text-xs text-[#94A3B8] mb-1">
                Name
              </label>
              <input
                id="gm-name"
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                required
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="gm-slug" className="block text-xs text-[#94A3B8] mb-1">
                URL Slug
              </label>
              <input
                id="gm-slug"
                type="text"
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="auto-generated if blank"
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="gm-status" className="block text-xs text-[#94A3B8] mb-1">
                Status
              </label>
              <select
                id="gm-status"
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as GameModeStatus })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              >
                <option value="Online">Online</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Offline">Offline</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="gm-tagline" className="block text-xs text-[#94A3B8] mb-1">
                Tagline
              </label>
              <input
                id="gm-tagline"
                type="text"
                value={editing.tagline}
                onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                required
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="gm-ip" className="block text-xs text-[#94A3B8] mb-1">
                Server Address
              </label>
              <input
                id="gm-ip"
                type="text"
                value={editing.serverAddress}
                onChange={(e) => setEditing({ ...editing, serverAddress: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="gm-banner" className="block text-xs text-[#94A3B8] mb-1">
                Banner Image URL
              </label>
              <input
                id="gm-banner"
                type="text"
                value={editing.bannerUrl}
                onChange={(e) => setEditing({ ...editing, bannerUrl: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div className="flex items-end gap-6 pb-2">
              <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                />
                Featured on Homepage
              </label>
              <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.hidden}
                  onChange={(e) => setEditing({ ...editing, hidden: e.target.checked })}
                />
                Hidden from Public
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="gm-desc" className="block text-xs text-[#94A3B8] mb-1">
              Full Description
            </label>
            <textarea
              id="gm-desc"
              rows={3}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="gm-features" className="block text-xs text-[#94A3B8] mb-1">
                Features (one per line)
              </label>
              <textarea
                id="gm-features"
                rows={4}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="gm-rules" className="block text-xs text-[#94A3B8] mb-1">
                Mode Rules (one per line)
              </label>
              <textarea
                id="gm-rules"
                rows={4}
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="gm-gallery" className="block text-xs text-[#94A3B8] mb-1">
                Screenshot URLs (one per line)
              </label>
              <textarea
                id="gm-gallery"
                rows={4}
                value={galleryText}
                onChange={(e) => setGalleryText(e.target.value)}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs font-mono text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              style={{ backgroundColor: activeSettings.primaryColor }}
              className="rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Game Mode'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-md border border-white/[0.1] px-4 py-2 text-xs text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {sortedModes.length === 0 ? (
        <EmptyState
          title="No game modes configured"
          description="Create your first Minecraft realm to display it in the public Game Modes directory."
          actionLabel="Create Game Mode"
          onAction={startNew}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] text-xs text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Mode</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Address</th>
                <th className="px-4 py-3 font-semibold">Visibility</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {sortedModes.map((mode, idx) => (
                <tr key={mode.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono text-xs text-[#94A3B8] tabular-nums">
                    <div className="inline-flex items-center gap-1">
                      <span>{mode.displayOrder}</span>
                      <button
                        type="button"
                        aria-label={`Move ${mode.name} up`}
                        onClick={() => void moveOrder(idx, -1)}
                        className="p-1 hover:text-[#F8FAFC] cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${mode.name} down`}
                        onClick={() => void moveOrder(idx, 1)}
                        className="p-1 hover:text-[#F8FAFC] cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#F8FAFC]">{mode.name}</p>
                    <p className="font-mono text-xs text-[#94A3B8]">/{mode.slug}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusIndicator label={mode.status} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#CBD5E1]">{mode.serverAddress}</td>
                  <td className="px-4 py-3 text-xs text-[#94A3B8]">
                    {mode.featured ? 'Featured' : 'Standard'} · {mode.hidden ? 'Hidden' : 'Visible'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Toggle featured for ${mode.name}`}
                        onClick={() => void upsertGameMode({ ...mode, featured: !mode.featured })}
                        className={`p-1.5 rounded hover:bg-white/[0.05] cursor-pointer ${
                          mode.featured ? 'text-amber-400' : 'text-[#94A3B8]'
                        }`}
                      >
                        <Star className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Toggle visibility for ${mode.name}`}
                        onClick={() => void upsertGameMode({ ...mode, hidden: !mode.hidden })}
                        className="p-1.5 rounded text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                      >
                        {mode.hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${mode.name}`}
                        onClick={() => startEdit(mode)}
                        style={{ color: 'var(--sc-accent)' }}
                        className="p-1.5 rounded hover:bg-white/[0.05] cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <ConfirmDeleteButton
                        label={`Delete ${mode.name}`}
                        onConfirm={() => removeGameMode(mode.id)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
