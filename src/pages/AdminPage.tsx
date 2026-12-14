import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Gamepad2,
  LayoutDashboard,
  Lock,
  Megaphone,
  Paintbrush,
  Server,
  Settings,
  Ticket,
  Users,
} from 'lucide-react';
import { useNetwork } from '../context/NetworkContext';
import type { PermissionKey } from '../types/network';
import { AdminDashboardTab } from './admin/AdminDashboardTab';
import { VisualEditorTab } from './admin/VisualEditorTab';
import { GameModesAdminTab } from './admin/GameModesAdminTab';
import { ServerConfigTab } from './admin/ServerConfigTab';
import { PlayersAndLeaderboardsTab } from './admin/PlayersAndLeaderboardsTab';
import { CommunityAdminTab } from './admin/CommunityAdminTab';
import { SupportAndSettingsTab } from './admin/SupportAndSettingsTab';

interface AdminPageProps {
  onNavigate: (path: string) => void;
}

type AdminSectionId =
  | 'dashboard'
  | 'visual'
  | 'modes'
  | 'server'
  | 'players'
  | 'community'
  | 'support'
  | 'global'
  | 'rbac';

interface AdminNavItem {
  id: AdminSectionId;
  label: string;
  icon: React.FC<{ className?: string }>;
  anyOf: PermissionKey[];
}

const NAV_ITEMS: AdminNavItem[] = [
  { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard, anyOf: ['view_dashboard'] },
  { id: 'visual', label: 'Visual Website Editor', icon: Paintbrush, anyOf: ['manage_visual_editor'] },
  { id: 'modes', label: 'Game Modes', icon: Gamepad2, anyOf: ['manage_game_modes'] },
  { id: 'server', label: 'Server Config & APIs', icon: Server, anyOf: ['manage_server_config'] },
  {
    id: 'players',
    label: 'Players & Leaderboards',
    icon: Users,
    anyOf: ['manage_players', 'manage_leaderboards'],
  },
  {
    id: 'community',
    label: 'News, Staff & Events',
    icon: Megaphone,
    anyOf: ['manage_announcements', 'manage_staff', 'manage_events'],
  },
  { id: 'support', label: 'Support Tickets', icon: Ticket, anyOf: ['manage_support'] },
  { id: 'global', label: 'Global Settings', icon: Settings, anyOf: ['manage_global_settings'] },
  { id: 'rbac', label: 'Roles & Audit Log', icon: Lock, anyOf: ['manage_rbac'] },
];

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigate }) => {
  const {
    user,
    userPrivate,
    isAdmin,
    isSuperAdmin,
    hasPermission,
    dbInitialized,
    initializingDb,
    initializeDatabase,
    reloadAll,
    signIn,
  } = useNetwork();
  const [section, setSection] = useState<AdminSectionId>('dashboard');

  const visibleNavItems = useMemo(() => {
    if (!isAdmin) return NAV_ITEMS;
    const allowed = NAV_ITEMS.filter((item) => item.anyOf.some((perm) => hasPermission(perm)));
    return allowed.length > 0 ? allowed : [NAV_ITEMS[0]];
  }, [isAdmin, hasPermission]);

  useEffect(() => {
    if (!visibleNavItems.some((item) => item.id === section)) {
      setSection(visibleNavItems[0].id);
    }
  }, [visibleNavItems, section]);

  const activeItem = visibleNavItems.find((i) => i.id === section) || visibleNavItems[0];

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[var(--sc-bg)]">
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        {/* Sidebar Navigation */}
        <aside className="w-full shrink-0 border-b border-white/[0.08] bg-[var(--sc-secondary)]/50 p-4 lg:w-64 lg:border-b-0 lg:border-r lg:min-h-[calc(100vh-4rem)]">
          <div className="mb-4 flex items-center justify-between lg:block border-b border-white/[0.08] pb-4">
            <div>
              <p style={{ color: 'var(--sc-accent)' }} className="text-xs font-semibold tracking-wide">
                Control Center
              </p>
              <h1 className="font-display text-lg font-bold text-[#F8FAFC]">
                {userPrivate?.websiteRole || 'Super Admin'}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="lg:mt-2 inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>View Public Site</span>
            </button>
          </div>

          <nav aria-label="Admin sections" className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  style={active ? { backgroundColor: 'var(--sc-primary)' } : undefined}
                  className={`flex items-center gap-2.5 rounded-md px-3 min-h-[44px] lg:min-h-0 lg:py-2 text-left text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Admin Viewport */}
        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Top Contextual Breadcrumb & Authorization Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.08] pb-4">
            <div className="text-xs text-[#94A3B8]">
              <span>Admin</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-[#F8FAFC]">{activeItem.label}</span>
            </div>

            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-2.5">
                {isSuperAdmin && !dbInitialized && (
                  <button
                    type="button"
                    disabled={initializingDb}
                    onClick={() => void initializeDatabase()}
                    style={{ backgroundColor: 'var(--sc-primary)' }}
                    className="rounded-md px-3 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                  >
                    {initializingDb ? 'Initializing DB...' : 'Initialize Database'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void reloadAll()}
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-secondary)] px-3 py-1.5 text-xs text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
                >
                  Sync DB
                </button>
                <span className="text-xs text-emerald-400 font-medium">
                  {user?.email} ({userPrivate?.websiteRole || 'Super Admin'})
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-amber-300">
                  Preview Mode — Sign in as authorized staff to persist database writes
                </span>
                <button
                  type="button"
                  onClick={() => void signIn()}
                  style={{ backgroundColor: 'var(--sc-primary)' }}
                  className="rounded-md px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Sign In with Google
                </button>
              </div>
            )}
          </div>

          {section === 'dashboard' && <AdminDashboardTab />}
          {section === 'visual' && <VisualEditorTab />}
          {section === 'modes' && <GameModesAdminTab />}
          {section === 'server' && <ServerConfigTab />}
          {section === 'players' && <PlayersAndLeaderboardsTab />}
          {section === 'community' && <CommunityAdminTab />}
          {section === 'support' && <SupportAndSettingsTab initialSection="support" />}
          {section === 'global' && <SupportAndSettingsTab initialSection="global" />}
          {section === 'rbac' && <SupportAndSettingsTab initialSection="rbac" />}
        </div>
      </div>
    </main>
  );
};
