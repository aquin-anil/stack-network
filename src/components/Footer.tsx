import React from 'react';
import { useNetwork } from '../context/NetworkContext';
import { sanitizeSafeUrl } from '../utils/networkLogic';
import { StackCloudMark } from './MinecraftVisuals';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { activeSettings } = useNetwork();
  const visibleSocials = activeSettings.socialLinks
    .filter((s) => s.visible)
    .map((s) => ({ ...s, safeUrl: sanitizeSafeUrl(s.url, { allowRelative: false }) }))
    .filter((s) => Boolean(s.safeUrl));

  return (
    <footer className="border-t border-white/[0.08] bg-[var(--sc-bg)] py-12 text-sm text-[#94A3B8]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <StackCloudMark className="h-6 w-6" />
              <span className="font-display text-base font-bold text-[#F8FAFC]">
                {activeSettings.siteName}
              </span>
            </div>
            <p className="max-w-md leading-relaxed text-[#94A3B8]">
              {activeSettings.serverDescription}
            </p>
            <p className="font-mono text-xs text-[#94A3B8]">
              Java: {activeSettings.javaIp}
              {activeSettings.bedrockSupported &&
                ` · Bedrock: ${activeSettings.bedrockIp}:${activeSettings.bedrockPort}`}
            </p>
          </div>

          <div>
            <h3 className="font-display text-xs font-semibold tracking-wide text-[#F8FAFC] mb-3">
              Network
            </h3>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="/modes"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/modes');
                  }}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Game Modes
                </a>
              </li>
              <li>
                <a
                  href="/server-info"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/server-info');
                  }}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Server Info
                </a>
              </li>
              <li>
                <a
                  href="/leaderboards"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/leaderboards');
                  }}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Leaderboards
                </a>
              </li>
              <li>
                <a
                  href="/community"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/community');
                  }}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Community & Rules
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-xs font-semibold tracking-wide text-[#F8FAFC] mb-3">
              Account & Staff
            </h3>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="/dashboard"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/dashboard');
                  }}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Player Dashboard
                </a>
              </li>
              <li>
                <a
                  href="/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/admin');
                  }}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Admin Control Panel
                </a>
              </li>
              {visibleSocials.map((s) => (
                <li key={s.platform}>
                  <a
                    href={s.safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#F8FAFC] transition-colors"
                  >
                    {s.platform}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/[0.08] pt-6 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:justify-between">
          <p>{activeSettings.footerText}</p>
          <p className="font-mono">Timezone: {activeSettings.timezone}</p>
        </div>
      </div>
    </footer>
  );
};
