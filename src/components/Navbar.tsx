import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useNetwork } from '../context/NetworkContext';
import { sanitizeNavPath, sanitizeSafeUrl } from '../utils/networkLogic';
import { StackCloudMark } from './MinecraftVisuals';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPath, onNavigate }) => {
  const { activeSettings, user, isAdmin } = useNetwork();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleLinks = activeSettings.navLinks.filter((l) => l.visible).slice(0, 5);
  const safeLogoUrl = sanitizeSafeUrl(activeSettings.logoUrl);

  const handleLinkClick = (path: string) => {
    setMobileOpen(false);
    onNavigate(sanitizeNavPath(path));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[var(--sc-bg)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
        >
          {safeLogoUrl ? (
            <img
              src={safeLogoUrl}
              alt={`${activeSettings.siteName} logo`}
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded object-contain"
            />
          ) : (
            <StackCloudMark className="h-7 w-7 shrink-0" />
          )}
          <span className="font-display text-base font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap">
            {activeSettings.siteName}
          </span>
        </a>

        {/* Zone 2: Primary Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {visibleLinks.map((link) => {
            const safePath = sanitizeNavPath(link.path);
            const isActive =
              safePath === '/'
                ? currentPath === '/'
                : currentPath === safePath || currentPath.startsWith(`${safePath}/`);
            return (
              <a
                key={link.id}
                href={safePath}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(safePath);
                }}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
                  isActive
                    ? 'border-[var(--sc-accent)] text-[#F8FAFC]'
                    : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick(isAdmin ? '/admin' : '/dashboard')}
            style={{ backgroundColor: 'var(--sc-primary)' }}
            className="hidden sm:inline-flex items-center justify-center rounded-md px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 cursor-pointer"
          >
            {isAdmin ? 'Admin Console' : user ? 'Player Dashboard' : 'Player Portal'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/10 bg-[var(--sc-secondary)] text-[#F8FAFC] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[var(--sc-bg)] px-4 py-3 space-y-1">
          {visibleLinks.map((link) => {
            const safePath = sanitizeNavPath(link.path);
            return (
              <a
                key={link.id}
                href={safePath}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(safePath);
                }}
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[#F8FAFC] hover:bg-[var(--sc-secondary)]"
              >
                {link.label}
              </a>
            );
          })}
          <div className="pt-2 mt-2 border-t border-white/[0.08] flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleLinkClick('/dashboard')}
              className="min-h-[44px] w-full rounded-md border border-white/10 bg-[var(--sc-secondary)] px-4 text-left text-sm font-medium text-[#F8FAFC]"
            >
              Player Dashboard
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('/admin')}
              style={{ backgroundColor: 'var(--sc-primary)' }}
              className="min-h-[44px] w-full rounded-md px-4 text-left text-sm font-semibold text-white"
            >
              Admin Console
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
