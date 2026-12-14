import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useNetwork } from '../../context/NetworkContext';
import type { WebsiteSettings } from '../../types/network';
import {
  sanitizeNavPath,
  sanitizeSafeUrl,
  validateAndSanitizeCustomCss,
} from '../../utils/networkLogic';

export const VisualEditorTab: React.FC = () => {
  const { settings, setPreviewSettings, publishSettings, showToast } = useNetwork();
  const [draft, setDraft] = useState<WebsiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [cssError, setCssError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const updateDraft = (patch: Partial<WebsiteSettings>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    setPreviewSettings(next);
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const sorted = [...draft.sections].sort((a, b) => a.order - b.order);
    const target = index + delta;
    if (target < 0 || target >= sorted.length) return;
    const copy = [...sorted];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    const reordered = copy.map((sec, idx) => ({ ...sec, order: idx + 1 }));
    updateDraft({ sections: reordered });
  };

  const toggleSection = (id: string) => {
    const nextSections = draft.sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s));
    updateDraft({ sections: nextSections });
  };

  const handleCssChange = (val: string) => {
    const check = validateAndSanitizeCustomCss(val);
    setCssError(check.valid ? null : check.errors[0]);
    updateDraft({ customCss: val });
  };

  const handlePublish = async () => {
    if (cssError) {
      showToast(cssError);
      return;
    }
    setSaving(true);
    try {
      const normalizedLinks = draft.navLinks.map((l) => ({
        ...l,
        path: sanitizeNavPath(l.path),
      }));
      const res = await publishSettings({ ...draft, navLinks: normalizedLinks });
      if (res.error) setCssError(res.error);
    } finally {
      setSaving(false);
    }
  };

  const handleResetPreview = () => {
    setDraft(settings);
    setPreviewSettings(null);
    setCssError(null);
    showToast('Reverted unsaved visual draft.');
  };

  const sortedSections = [...draft.sections].sort((a, b) => a.order - b.order);
  const safeHeroPreviewUrl = sanitizeSafeUrl(draft.heroImageUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#F8FAFC]">Visual Website Editor</h2>
          <p className="text-xs text-[#94A3B8]">
            Edits update the live preview immediately and across the public site prior to publishing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetPreview}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs font-semibold text-[#F8FAFC] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Draft
          </button>
          <button
            type="button"
            onClick={() => void handlePublish()}
            disabled={saving}
            style={{ backgroundColor: draft.primaryColor }}
            className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Publishing...' : 'Publish Changes'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Controls Column */}
        <div className="xl:col-span-7 space-y-6">
          {/* Branding & Colors */}
          <section className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-2.5">
              Identity, Logo &amp; Theme Colors
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ve-site-name" className="block text-xs text-[#94A3B8] mb-1">
                  Website Name
                </label>
                <input
                  id="ve-site-name"
                  type="text"
                  value={draft.siteName}
                  onChange={(e) => updateDraft({ siteName: e.target.value })}
                  className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label htmlFor="ve-logo-url" className="block text-xs text-[#94A3B8] mb-1">
                  Logo Image URL (optional)
                </label>
                <input
                  id="ve-logo-url"
                  type="text"
                  value={draft.logoUrl}
                  onChange={(e) => updateDraft({ logoUrl: e.target.value })}
                  placeholder="Uses custom SVG mark when blank"
                  className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label htmlFor="ve-favicon-url" className="block text-xs text-[#94A3B8] mb-1">
                  Favicon URL
                </label>
                <input
                  id="ve-favicon-url"
                  type="text"
                  value={draft.faviconUrl}
                  onChange={(e) => updateDraft({ faviconUrl: e.target.value })}
                  className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="ve-primary" className="block text-xs text-[#94A3B8] mb-1">
                    Primary
                  </label>
                  <input
                    id="ve-primary"
                    type="color"
                    value={draft.primaryColor}
                    onChange={(e) => updateDraft({ primaryColor: e.target.value })}
                    className="h-9 w-full rounded border border-white/[0.1] bg-[var(--sc-bg)] cursor-pointer"
                  />
                </div>
                <div>
                  <label htmlFor="ve-accent" className="block text-xs text-[#94A3B8] mb-1">
                    Accent
                  </label>
                  <input
                    id="ve-accent"
                    type="color"
                    value={draft.accentColor}
                    onChange={(e) => updateDraft({ accentColor: e.target.value })}
                    className="h-9 w-full rounded border border-white/[0.1] bg-[var(--sc-bg)] cursor-pointer"
                  />
                </div>
                <div>
                  <label htmlFor="ve-bg" className="block text-xs text-[#94A3B8] mb-1">
                    Background
                  </label>
                  <input
                    id="ve-bg"
                    type="color"
                    value={draft.backgroundColor}
                    onChange={(e) => updateDraft({ backgroundColor: e.target.value })}
                    className="h-9 w-full rounded border border-white/[0.1] bg-[var(--sc-bg)] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Hero Section */}
          <section className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-2.5">
              Hero Section &amp; Background
            </h3>
            <div>
              <label htmlFor="ve-headline" className="block text-xs text-[#94A3B8] mb-1">
                Hero Headline
              </label>
              <input
                id="ve-headline"
                type="text"
                value={draft.heroHeadline}
                onChange={(e) => updateDraft({ heroHeadline: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="ve-hero-desc" className="block text-xs text-[#94A3B8] mb-1">
                Hero Description
              </label>
              <textarea
                id="ve-hero-desc"
                rows={3}
                value={draft.heroDescription}
                onChange={(e) => updateDraft({ heroDescription: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="ve-hero-img" className="block text-xs text-[#94A3B8] mb-1">
                Hero Background Image URL
              </label>
              <input
                id="ve-hero-img"
                type="text"
                value={draft.heroImageUrl}
                onChange={(e) => updateDraft({ heroImageUrl: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
          </section>

          {/* Homepage Sections Ordering & Visibility */}
          <section className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-2.5">
              Homepage Section Visibility &amp; Order
            </h3>
            <div className="divide-y divide-white/[0.06]">
              {sortedSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <span className={sec.visible ? 'text-[#F8FAFC] font-medium' : 'text-[#94A3B8] line-through'}>
                    {idx + 1}. {sec.label}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Move ${sec.label} up`}
                      onClick={() => moveSection(idx, -1)}
                      className="rounded p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${sec.label} down`}
                      onClick={() => moveSection(idx, 1)}
                      className="rounded p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Toggle visibility of ${sec.label}`}
                      onClick={() => toggleSection(sec.id)}
                      style={{ color: 'var(--sc-accent)' }}
                      className="rounded p-1.5 hover:bg-white/[0.05] cursor-pointer"
                    >
                      {sec.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Navigation Links */}
          <section className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
              <h3 className="font-display text-sm font-bold text-[#F8FAFC]">Navigation Links</h3>
              <button
                type="button"
                onClick={() =>
                  updateDraft({
                    navLinks: [
                      ...draft.navLinks,
                      { id: `nav-${Date.now()}`, label: 'New Link', path: '/community', visible: true },
                    ],
                  })
                }
                style={{ color: 'var(--sc-accent)' }}
                className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Link
              </button>
            </div>
            <div className="space-y-2">
              {draft.navLinks.map((link, idx) => (
                <div key={link.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={link.label}
                    aria-label="Nav link label"
                    onChange={(e) => {
                      const next = [...draft.navLinks];
                      next[idx] = { ...link, label: e.target.value };
                      updateDraft({ navLinks: next });
                    }}
                    className="col-span-5 rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
                  />
                  <input
                    type="text"
                    value={link.path}
                    aria-label="Nav link path"
                    onChange={(e) => {
                      const next = [...draft.navLinks];
                      next[idx] = { ...link, path: e.target.value };
                      updateDraft({ navLinks: next });
                    }}
                    className="col-span-5 rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-2.5 py-1.5 text-xs font-mono text-[#F8FAFC]"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${link.label}`}
                    onClick={() =>
                      updateDraft({ navLinks: draft.navLinks.filter((l) => l.id !== link.id) })
                    }
                    className="col-span-2 flex justify-center text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Footer, SEO & Validated Custom CSS */}
          <section className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-[#F8FAFC] border-b border-white/[0.08] pb-2.5">
              Footer, SEO &amp; Custom CSS
            </h3>
            <div>
              <label htmlFor="ve-footer" className="block text-xs text-[#94A3B8] mb-1">
                Footer Legal / Copyright Text
              </label>
              <input
                id="ve-footer"
                type="text"
                value={draft.footerText}
                onChange={(e) => updateDraft({ footerText: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ve-seo-title" className="block text-xs text-[#94A3B8] mb-1">
                  SEO Page Title
                </label>
                <input
                  id="ve-seo-title"
                  type="text"
                  value={draft.seoTitle}
                  onChange={(e) => updateDraft({ seoTitle: e.target.value })}
                  className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label htmlFor="ve-seo-desc" className="block text-xs text-[#94A3B8] mb-1">
                  SEO Meta Description
                </label>
                <input
                  id="ve-seo-desc"
                  type="text"
                  value={draft.seoDescription}
                  onChange={(e) => updateDraft({ seoDescription: e.target.value })}
                  className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="ve-custom-css" className="block text-xs text-[#94A3B8] mb-1">
                Validated Custom CSS (blocks @import, @font-face, url(), escapes, expression(), &lt;style&gt;)
              </label>
              <textarea
                id="ve-custom-css"
                rows={4}
                value={draft.customCss}
                onChange={(e) => handleCssChange(e.target.value)}
                placeholder=".hero-headline { letter-spacing: -0.02em; }"
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs font-mono text-[#F8FAFC]"
              />
              {cssError && <p className="mt-1 text-xs text-rose-400">{cssError}</p>}
            </div>
          </section>
        </div>

        {/* Live Preview Column */}
        <div className="xl:col-span-5">
          <div className="sticky top-24 rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span className="font-semibold text-[#F8FAFC]">Live Hero &amp; Theme Preview</span>
              <span>Instant Draft Sync</span>
            </div>

            <div
              className="overflow-hidden rounded-md border border-white/[0.08]"
              style={{ backgroundColor: draft.backgroundColor }}
            >
              <div className="flex items-center justify-between gap-3 overflow-hidden border-b border-white/[0.08] px-4 py-2.5">
                <span className="font-display text-xs font-bold text-[#F8FAFC] whitespace-nowrap shrink-0">
                  {draft.siteName}
                </span>
                <div className="flex items-center gap-2.5 overflow-hidden text-[10px] text-[#94A3B8]">
                  {draft.navLinks
                    .filter((l) => l.visible)
                    .slice(0, 3)
                    .map((l) => (
                      <span key={l.id} className="whitespace-nowrap shrink-0">
                        {l.label}
                      </span>
                    ))}
                </div>
              </div>

              <div className="relative p-5">
                {safeHeroPreviewUrl && (
                  <img
                    src={safeHeroPreviewUrl}
                    alt="Hero preview"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover opacity-35"
                  />
                )}
                <div className="relative z-10 space-y-2.5">
                  <p className="text-[11px] text-[#94A3B8]">
                    {draft.javaSupported ? 'Java' : ''}
                    {draft.javaSupported && draft.bedrockSupported ? ' · ' : ''}
                    {draft.bedrockSupported ? 'Bedrock' : ''}
                    {' · '}
                    <span className="font-mono">{draft.javaIp}</span>
                  </p>
                  <h4 className="font-display text-lg font-extrabold text-[#F8FAFC] leading-tight">
                    {draft.heroHeadline}
                  </h4>
                  <p className="text-xs text-[#CBD5E1] line-clamp-3">{draft.heroDescription}</p>
                  <div className="pt-1 flex items-center gap-3">
                    <span
                      style={{ backgroundColor: draft.primaryColor }}
                      className="inline-block rounded px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      Explore Game Modes
                    </span>
                    <span
                      style={{ color: draft.accentColor }}
                      className="inline-block text-[11px] font-semibold"
                    >
                      Join Discord
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/[0.08] px-4 py-3 text-[11px] text-[#94A3B8] space-y-1">
                <p className="font-semibold text-[#F8FAFC]">Active Homepage Sections:</p>
                <p>
                  {sortedSections
                    .filter((s) => s.visible)
                    .map((s) => s.label)
                    .join(' → ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
