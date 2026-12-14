import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  DEFAULT_ADMIN_ROLES,
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_EVENTS,
  DEFAULT_GAME_MODES,
  DEFAULT_PLAYERS,
  DEFAULT_SETTINGS,
  DEFAULT_STAFF,
} from '../data/defaultSeed';
import { auth, logOut, signInWithGoogle } from '../lib/firebase';
import {
  adminUpdateUserPrivate,
  deleteAnnouncementDoc,
  deleteEventDoc,
  deleteGameModeDoc,
  deletePlayerDoc,
  deleteStaffMemberDoc,
  fetchAdminRoles,
  fetchAllUsersPrivate,
  fetchAnnouncements,
  fetchAuditLogs,
  fetchEvents,
  fetchGameModes,
  fetchPlayers,
  fetchSiteSettings,
  fetchStaffMembers,
  registerForEvent,
  saveAdminRole,
  saveAnnouncement,
  saveEvent,
  saveGameMode,
  savePlayer,
  saveSiteSettings,
  saveStaffMember,
  seedDatabaseDefaults,
  syncUserPrivate,
  updateOwnUserProfile,
  writeAuditLog,
} from '../services/firestoreStore';
import type {
  AdminRoleDefinition,
  Announcement,
  AuditLogEntry,
  DiscordWidgetResult,
  GameMode,
  NetworkEvent,
  PermissionKey,
  PlayerProfile,
  ServerStatusResult,
  StaffMember,
  UserPrivate,
  WebsiteSettings,
} from '../types/network';
import {
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  hasPermissionForRole,
  sanitizeSafeUrl,
  validateAndSanitizeCustomCss,
} from '../utils/networkLogic';

interface NetworkContextValue {
  authReady: boolean;
  user: User | null;
  userPrivate: UserPrivate | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  hasPermission: (perm: PermissionKey) => boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;

  dbInitialized: boolean;
  initializingDb: boolean;
  initializeDatabase: () => Promise<boolean>;

  settings: WebsiteSettings;
  previewSettings: WebsiteSettings | null;
  activeSettings: WebsiteSettings;
  setPreviewSettings: (next: WebsiteSettings | null) => void;

  gameModes: GameMode[];
  announcements: Announcement[];
  events: NetworkEvent[];
  staff: StaffMember[];
  players: PlayerProfile[];
  roles: AdminRoleDefinition[];
  allUsers: UserPrivate[];
  auditLogs: AuditLogEntry[];

  javaStatus: ServerStatusResult | null;
  bedrockStatus: ServerStatusResult | null;
  discordWidget: DiscordWidgetResult | null;
  statusLoading: boolean;
  refreshServerStatus: () => Promise<void>;

  loadingData: boolean;
  dataError: string | null;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  publishSettings: (next: WebsiteSettings) => Promise<{ savedToDb: boolean; error?: string }>;
  upsertGameMode: (mode: GameMode) => Promise<{ savedToDb: boolean }>;
  removeGameMode: (id: string) => Promise<{ savedToDb: boolean }>;
  upsertAnnouncement: (item: Announcement) => Promise<{ savedToDb: boolean }>;
  removeAnnouncement: (id: string) => Promise<{ savedToDb: boolean }>;
  upsertEvent: (item: NetworkEvent) => Promise<{ savedToDb: boolean }>;
  removeEvent: (id: string) => Promise<{ savedToDb: boolean }>;
  joinEvent: (eventId: string, minecraftUsername: string) => Promise<boolean>;
  upsertStaffMember: (member: StaffMember) => Promise<{ savedToDb: boolean }>;
  removeStaffMember: (id: string) => Promise<{ savedToDb: boolean }>;
  upsertPlayer: (player: PlayerProfile) => Promise<{ savedToDb: boolean }>;
  removePlayer: (id: string) => Promise<{ savedToDb: boolean }>;
  updateUserAccount: (userRecord: UserPrivate) => Promise<void>;
  saveRoleDefinition: (role: AdminRoleDefinition) => Promise<{ savedToDb: boolean }>;
  updateMyProfile: (updates: {
    displayName: string;
    minecraftUsername?: string;
    minecraftUuid?: string;
    profileVisible: boolean;
  }) => Promise<void>;
  reloadAll: () => Promise<void>;
}

const NetworkContext = createContext<NetworkContextValue | null>(null);

export const NetworkProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userPrivate, setUserPrivate] = useState<UserPrivate | null>(null);
  const [dbInitialized, setDbInitialized] = useState(false);
  const [initializingDb, setInitializingDb] = useState(false);

  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_SETTINGS);
  const [previewSettings, setPreviewSettings] = useState<WebsiteSettings | null>(null);
  const [gameModes, setGameModes] = useState<GameMode[]>(DEFAULT_GAME_MODES);
  const [announcements, setAnnouncements] = useState<Announcement[]>(DEFAULT_ANNOUNCEMENTS);
  const [events, setEvents] = useState<NetworkEvent[]>(DEFAULT_EVENTS);
  const [staff, setStaff] = useState<StaffMember[]>(DEFAULT_STAFF);
  const [players, setPlayers] = useState<PlayerProfile[]>(DEFAULT_PLAYERS);
  const [roles, setRoles] = useState<AdminRoleDefinition[]>(DEFAULT_ADMIN_ROLES);
  const [allUsers, setAllUsers] = useState<UserPrivate[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [javaStatus, setJavaStatus] = useState<ServerStatusResult | null>(null);
  const [bedrockStatus, setBedrockStatus] = useState<ServerStatusResult | null>(null);
  const [discordWidget, setDiscordWidget] = useState<DiscordWidgetResult | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const activeSettings = previewSettings ?? settings;

  const isSuperAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return (
      user.email?.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase() ||
      userPrivate?.websiteRole === 'Super Admin'
    );
  }, [user, userPrivate]);

  const isAdmin = useMemo(() => {
    if (isSuperAdmin) return true;
    return Boolean(userPrivate && userPrivate.accountStatus === 'Active' && userPrivate.websiteRole !== 'Player');
  }, [isSuperAdmin, userPrivate]);

  const hasPermission = useCallback(
    (perm: PermissionKey) => {
      if (!user || !user.emailVerified) return false;
      if (
        userPrivate?.accountStatus === 'Suspended' &&
        user.email?.toLowerCase() !== BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase()
      ) {
        return false;
      }
      return hasPermissionForRole(user.email, userPrivate?.websiteRole, roles, perm);
    },
    [user, userPrivate, roles],
  );

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--sc-bg', activeSettings.backgroundColor || '#080B12');
    root.style.setProperty('--sc-secondary', activeSettings.secondaryColor || '#101827');
    root.style.setProperty('--sc-card', activeSettings.cardColor || '#141F30');
    root.style.setProperty('--sc-primary', activeSettings.primaryColor || '#6366F1');
    root.style.setProperty('--sc-accent', activeSettings.accentColor || '#06B6D4');

    const title = activeSettings.seoTitle || `${activeSettings.siteName} — Minecraft Multiplayer Network`;
    document.title = title;

    if (activeSettings.seoDescription) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', activeSettings.seoDescription);
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', activeSettings.seoDescription);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);

    const safeFavicon = sanitizeSafeUrl(activeSettings.faviconUrl);
    if (safeFavicon) {
      let link = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = safeFavicon;
    }

    const styleElId = 'stack-cloud-custom-css';
    let styleEl = document.getElementById(styleElId) as HTMLStyleElement | null;
    const cssCheck = validateAndSanitizeCustomCss(activeSettings.customCss || '');
    if (cssCheck.valid && cssCheck.sanitized) {
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = styleElId;
        document.head.appendChild(styleEl);
      }
      styleEl.textContent = cssCheck.sanitized;
    } else if (styleEl) {
      styleEl.textContent = '';
    }
  }, [activeSettings]);

  const loadPublicData = useCallback(async (adminFlag: boolean) => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [dbSettings, dbModes, dbAnnouncements, dbEvents, dbStaff, dbPlayers] =
        await Promise.allSettled([
          fetchSiteSettings(),
          fetchGameModes(),
          fetchAnnouncements(adminFlag),
          fetchEvents(),
          fetchStaffMembers(),
          fetchPlayers(adminFlag),
        ]);

      const allRejected = [dbSettings, dbModes, dbAnnouncements, dbEvents, dbStaff, dbPlayers].every(
        (r) => r.status === 'rejected',
      );
      if (allRejected) {
        setDataError('Unable to reach Firestore right now. Showing local fallback data.');
      }

      const hasSavedSettings = dbSettings.status === 'fulfilled' && Boolean(dbSettings.value);
      setDbInitialized(hasSavedSettings);

      if (hasSavedSettings && dbSettings.value) {
        setSettings({ ...DEFAULT_SETTINGS, ...dbSettings.value });
      }
      if (dbModes.status === 'fulfilled' && (hasSavedSettings || dbModes.value.length > 0)) {
        setGameModes(dbModes.value);
      }
      if (dbAnnouncements.status === 'fulfilled' && (hasSavedSettings || dbAnnouncements.value.length > 0)) {
        setAnnouncements(dbAnnouncements.value);
      }
      if (dbEvents.status === 'fulfilled' && (hasSavedSettings || dbEvents.value.length > 0)) {
        setEvents(dbEvents.value);
      }
      if (dbStaff.status === 'fulfilled' && (hasSavedSettings || dbStaff.value.length > 0)) {
        setStaff(dbStaff.value);
      }
      if (dbPlayers.status === 'fulfilled' && (hasSavedSettings || dbPlayers.value.length > 0)) {
        setPlayers(dbPlayers.value);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  const loadAdminData = useCallback(async (canManagePlayers: boolean) => {
    const [rolesRes, logsRes, usersRes] = await Promise.allSettled([
      fetchAdminRoles(),
      fetchAuditLogs(),
      canManagePlayers ? fetchAllUsersPrivate() : Promise.resolve<UserPrivate[]>([]),
    ]);
    if (rolesRes.status === 'fulfilled' && rolesRes.value.length > 0) {
      setRoles(rolesRes.value);
    }
    if (logsRes.status === 'fulfilled') {
      setAuditLogs(logsRes.value);
    }
    if (usersRes.status === 'fulfilled') {
      setAllUsers(usersRes.value);
    }
  }, []);

  const refreshAuditLogs = useCallback(async () => {
    try {
      const logs = await fetchAuditLogs();
      setAuditLogs(logs);
    } catch {
      // Non-blocking for roles without audit log view
    }
  }, []);

  const recordAudit = useCallback(
    async (action: string, target: string, details?: string) => {
      try {
        await writeAuditLog(action, target, details);
        void refreshAuditLogs();
      } catch {
        // Audit logging must not block successful state changes
      }
    },
    [refreshAuditLogs],
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.email) {
        try {
          const isBootstrappedAdmin =
            nextUser.emailVerified &&
            nextUser.email.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase();
          const priv = await syncUserPrivate(
            nextUser.uid,
            nextUser.email,
            nextUser.displayName || nextUser.email.split('@')[0] || 'Player',
            isBootstrappedAdmin,
          );
          setUserPrivate(priv);
        } catch {
          setUserPrivate(null);
        }
      } else {
        setUserPrivate(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void loadPublicData(isAdmin);
    if (isAdmin) {
      const canManagePlayers = hasPermission('manage_players') || isSuperAdmin;
      void loadAdminData(canManagePlayers);
    }
  }, [authReady, isAdmin, isSuperAdmin, hasPermission, loadPublicData, loadAdminData]);

  const refreshServerStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const promises: Promise<void>[] = [];
      if (activeSettings.javaSupported && activeSettings.integrations.javaStatusApiEnabled) {
        promises.push(
          fetch(`/api/server-status?edition=java&host=${encodeURIComponent(activeSettings.javaIp)}`)
            .then((r) => r.json())
            .then((data: ServerStatusResult) => setJavaStatus(data))
            .catch(() => setJavaStatus(null)),
        );
      } else {
        setJavaStatus({
          online: false,
          edition: 'java',
          host: activeSettings.javaIp,
          playersOnline: null,
          playersMax: null,
          version: null,
          motd: null,
          latencyMs: null,
          checkedAt: new Date().toISOString(),
          source: 'disabled',
        });
      }

      if (activeSettings.bedrockSupported && activeSettings.integrations.bedrockStatusApiEnabled) {
        promises.push(
          fetch(
            `/api/server-status?edition=bedrock&host=${encodeURIComponent(activeSettings.bedrockIp)}&port=${activeSettings.bedrockPort}`,
          )
            .then((r) => r.json())
            .then((data: ServerStatusResult) => setBedrockStatus(data))
            .catch(() => setBedrockStatus(null)),
        );
      } else {
        setBedrockStatus({
          online: false,
          edition: 'bedrock',
          host: activeSettings.bedrockIp,
          port: activeSettings.bedrockPort,
          playersOnline: null,
          playersMax: null,
          version: null,
          motd: null,
          latencyMs: null,
          checkedAt: new Date().toISOString(),
          source: 'disabled',
        });
      }

      if (activeSettings.discordGuildId && /^\d{15,22}$/.test(activeSettings.discordGuildId.trim())) {
        promises.push(
          fetch(`/api/discord-widget/${encodeURIComponent(activeSettings.discordGuildId.trim())}`)
            .then((r) => r.json())
            .then((data: DiscordWidgetResult) => setDiscordWidget(data))
            .catch(() => setDiscordWidget(null)),
        );
      } else {
        setDiscordWidget(null);
      }

      await Promise.all(promises);
    } finally {
      setStatusLoading(false);
    }
  }, [
    activeSettings.javaIp,
    activeSettings.bedrockIp,
    activeSettings.bedrockPort,
    activeSettings.javaSupported,
    activeSettings.bedrockSupported,
    activeSettings.integrations.javaStatusApiEnabled,
    activeSettings.integrations.bedrockStatusApiEnabled,
    activeSettings.discordGuildId,
  ]);

  useEffect(() => {
    void refreshServerStatus();
  }, [refreshServerStatus]);

  const signIn = useCallback(async () => {
    await signInWithGoogle();
    showToast('Signed in successfully.');
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    await logOut();
    setUserPrivate(null);
    setAllUsers([]);
    setAuditLogs([]);
    showToast('Signed out.');
  }, [showToast]);

  const initializeDatabase = useCallback(async () => {
    if (!isSuperAdmin) {
      showToast('Sign in as Super Admin to initialize Firestore collections.');
      return false;
    }
    setInitializingDb(true);
    try {
      await seedDatabaseDefaults({
        settings,
        gameModes,
        announcements,
        events,
        staff,
        players,
        roles,
      });
      await recordAudit('Initialized Database', 'siteSettings/global', 'Seeded initial network collections');
      setDbInitialized(true);
      await loadPublicData(isAdmin);
      await loadAdminData(true);
      showToast('Database initialized with starter network data.');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to initialize database.');
      return false;
    } finally {
      setInitializingDb(false);
    }
  }, [
    isSuperAdmin,
    showToast,
    settings,
    gameModes,
    announcements,
    events,
    staff,
    players,
    roles,
    recordAudit,
    loadPublicData,
    isAdmin,
    loadAdminData,
  ]);

  const publishSettings = useCallback(
    async (next: WebsiteSettings) => {
      const cssCheck = validateAndSanitizeCustomCss(next.customCss || '');
      if (!cssCheck.valid) {
        return { savedToDb: false, error: cssCheck.errors[0] };
      }
      setSettings(next);
      setPreviewSettings(null);
      if (
        hasPermission('manage_visual_editor') ||
        hasPermission('manage_global_settings') ||
        hasPermission('manage_server_config') ||
        hasPermission('manage_leaderboards')
      ) {
        await saveSiteSettings(next);
        setDbInitialized(true);
        await recordAudit('Published Website Settings', 'siteSettings/global', `Updated ${next.siteName}`);
        showToast('Settings saved to database and published live.');
        return { savedToDb: true };
      }
      showToast('Applied to live session preview. Sign in as Super Admin to publish permanently.');
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const upsertGameMode = useCallback(
    async (mode: GameMode) => {
      setGameModes((prev) => {
        const idx = prev.findIndex((m) => m.id === mode.id);
        const updated = idx >= 0 ? prev.map((m) => (m.id === mode.id ? mode : m)) : [...prev, mode];
        return [...updated].sort((a, b) => a.displayOrder - b.displayOrder);
      });
      if (hasPermission('manage_game_modes')) {
        await saveGameMode(mode);
        await recordAudit('Saved Game Mode', `gameModes/${mode.id}`, mode.name);
        showToast(`Game mode "${mode.name}" saved to database.`);
        return { savedToDb: true };
      }
      showToast(`Updated "${mode.name}" in preview session.`);
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const removeGameMode = useCallback(
    async (id: string) => {
      setGameModes((prev) => prev.filter((m) => m.id !== id));
      if (hasPermission('manage_game_modes')) {
        await deleteGameModeDoc(id);
        await recordAudit('Deleted Game Mode', `gameModes/${id}`);
        showToast('Game mode removed from database.');
        return { savedToDb: true };
      }
      showToast('Removed game mode from preview session.');
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const upsertAnnouncement = useCallback(
    async (item: Announcement) => {
      setAnnouncements((prev) => {
        const idx = prev.findIndex((a) => a.id === item.id);
        return idx >= 0 ? prev.map((a) => (a.id === item.id ? item : a)) : [item, ...prev];
      });
      if (hasPermission('manage_announcements')) {
        await saveAnnouncement(item);
        await recordAudit('Saved Announcement', `announcements/${item.id}`, item.title);
        showToast(`Announcement "${item.title}" saved to database.`);
        return { savedToDb: true };
      }
      showToast('Saved announcement to preview session.');
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const removeAnnouncement = useCallback(
    async (id: string) => {
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      if (hasPermission('manage_announcements')) {
        await deleteAnnouncementDoc(id);
        await recordAudit('Deleted Announcement', `announcements/${id}`);
        showToast('Announcement deleted from database.');
        return { savedToDb: true };
      }
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const upsertEvent = useCallback(
    async (item: NetworkEvent) => {
      setEvents((prev) => {
        const idx = prev.findIndex((e) => e.id === item.id);
        return idx >= 0 ? prev.map((e) => (e.id === item.id ? item : e)) : [item, ...prev];
      });
      if (hasPermission('manage_events')) {
        await saveEvent(item);
        await recordAudit('Saved Event', `events/${item.id}`, item.title);
        showToast(`Event "${item.title}" saved to database.`);
        return { savedToDb: true };
      }
      showToast('Saved event to preview session.');
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const removeEvent = useCallback(
    async (id: string) => {
      setEvents((prev) => prev.filter((e) => e.id !== id));
      if (hasPermission('manage_events')) {
        await deleteEventDoc(id);
        await recordAudit('Deleted Event', `events/${id}`);
        showToast('Event deleted from database.');
        return { savedToDb: true };
      }
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const joinEvent = useCallback(
    async (eventId: string, minecraftUsername: string) => {
      const target = events.find((e) => e.id === eventId);
      if (!target || !user) return false;
      await registerForEvent(target, user.uid, minecraftUsername);
      setEvents((prev) =>
        prev.map((e) => (e.id === eventId ? { ...e, participantCount: e.participantCount + 1 } : e)),
      );
      showToast(`Registered ${minecraftUsername} for ${target.title}.`);
      return true;
    },
    [events, user, showToast],
  );

  const upsertStaffMember = useCallback(
    async (member: StaffMember) => {
      setStaff((prev) => {
        const idx = prev.findIndex((s) => s.id === member.id);
        const next = idx >= 0 ? prev.map((s) => (s.id === member.id ? member : s)) : [...prev, member];
        return [...next].sort((a, b) => a.displayOrder - b.displayOrder);
      });
      if (hasPermission('manage_staff')) {
        await saveStaffMember(member);
        await recordAudit('Saved Staff Member', `staffMembers/${member.id}`, `${member.name} (${member.role})`);
        showToast(`Staff profile "${member.name}" saved to database.`);
        return { savedToDb: true };
      }
      showToast('Updated staff roster in preview session.');
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const removeStaffMember = useCallback(
    async (id: string) => {
      setStaff((prev) => prev.filter((s) => s.id !== id));
      if (hasPermission('manage_staff')) {
        await deleteStaffMemberDoc(id);
        await recordAudit('Removed Staff Member', `staffMembers/${id}`);
        showToast('Staff member removed from database.');
        return { savedToDb: true };
      }
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const upsertPlayer = useCallback(
    async (player: PlayerProfile) => {
      setPlayers((prev) => {
        const idx = prev.findIndex((p) => p.id === player.id);
        return idx >= 0 ? prev.map((p) => (p.id === player.id ? player : p)) : [...prev, player];
      });
      if (hasPermission('manage_players')) {
        await savePlayer(player);
        await recordAudit('Updated Player Profile', `players/${player.id}`, player.username);
        showToast(`Player "${player.username}" saved to database.`);
        return { savedToDb: true };
      }
      showToast('Updated player record in preview session.');
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const removePlayer = useCallback(
    async (id: string) => {
      setPlayers((prev) => prev.filter((p) => p.id !== id));
      if (hasPermission('manage_players')) {
        await deletePlayerDoc(id);
        await recordAudit('Deleted Player Profile', `players/${id}`);
        showToast('Player profile removed from database.');
        return { savedToDb: true };
      }
      return { savedToDb: false };
    },
    [hasPermission, recordAudit, showToast],
  );

  const updateUserAccount = useCallback(
    async (userRecord: UserPrivate) => {
      await adminUpdateUserPrivate(userRecord, roles);
      setAllUsers((prev) => prev.map((u) => (u.uid === userRecord.uid ? userRecord : u)));
      await recordAudit(
        'Updated User Account',
        `usersPrivate/${userRecord.uid}`,
        `${userRecord.email} → ${userRecord.websiteRole} (${userRecord.accountStatus})`,
      );
    },
    [roles, recordAudit],
  );

  const saveRoleDefinition = useCallback(
    async (role: AdminRoleDefinition) => {
      setRoles((prev) => prev.map((r) => (r.id === role.id ? role : r)));
      if (isSuperAdmin) {
        await saveAdminRole(role, allUsers);
        await recordAudit('Updated RBAC Role', `adminRoles/${role.id}`, `${role.name} (${role.permissions.length} perms)`);
        showToast(`Permissions saved for ${role.name}.`);
        return { savedToDb: true };
      }
      showToast('Updated role permissions in preview session.');
      return { savedToDb: false };
    },
    [isSuperAdmin, allUsers, recordAudit, showToast],
  );

  const updateMyProfile = useCallback(
    async (updates: {
      displayName: string;
      minecraftUsername?: string;
      minecraftUuid?: string;
      profileVisible: boolean;
    }) => {
      if (!user) return;
      await updateOwnUserProfile(user.uid, updates);
      setUserPrivate((prev) =>
        prev
          ? {
              ...prev,
              displayName: updates.displayName,
              minecraftUsername: updates.minecraftUsername ?? '',
              minecraftUuid: updates.minecraftUuid ?? '',
              profileVisible: updates.profileVisible,
            }
          : prev,
      );
      showToast('Profile settings saved to database.');
    },
    [user, showToast],
  );

  const reloadAll = useCallback(async () => {
    await loadPublicData(isAdmin);
    if (isAdmin) {
      await loadAdminData(hasPermission('manage_players') || isSuperAdmin);
    }
  }, [isAdmin, isSuperAdmin, hasPermission, loadAdminData, loadPublicData]);

  const contextValue = useMemo<NetworkContextValue>(
    () => ({
      authReady,
      user,
      userPrivate,
      isAdmin,
      isSuperAdmin,
      hasPermission,
      signIn,
      signOut: handleSignOut,
      dbInitialized,
      initializingDb,
      initializeDatabase,
      settings,
      previewSettings,
      activeSettings,
      setPreviewSettings,
      gameModes,
      announcements,
      events,
      staff,
      players,
      roles,
      allUsers,
      auditLogs,
      javaStatus,
      bedrockStatus,
      discordWidget,
      statusLoading,
      refreshServerStatus,
      loadingData,
      dataError,
      toastMessage,
      showToast,
      publishSettings,
      upsertGameMode,
      removeGameMode,
      upsertAnnouncement,
      removeAnnouncement,
      upsertEvent,
      removeEvent,
      joinEvent,
      upsertStaffMember,
      removeStaffMember,
      upsertPlayer,
      removePlayer,
      updateUserAccount,
      saveRoleDefinition,
      updateMyProfile,
      reloadAll,
    }),
    [
      authReady,
      user,
      userPrivate,
      isAdmin,
      isSuperAdmin,
      hasPermission,
      signIn,
      handleSignOut,
      dbInitialized,
      initializingDb,
      initializeDatabase,
      settings,
      previewSettings,
      activeSettings,
      gameModes,
      announcements,
      events,
      staff,
      players,
      roles,
      allUsers,
      auditLogs,
      javaStatus,
      bedrockStatus,
      discordWidget,
      statusLoading,
      refreshServerStatus,
      loadingData,
      dataError,
      toastMessage,
      showToast,
      publishSettings,
      upsertGameMode,
      removeGameMode,
      upsertAnnouncement,
      removeAnnouncement,
      upsertEvent,
      removeEvent,
      joinEvent,
      upsertStaffMember,
      removeStaffMember,
      upsertPlayer,
      removePlayer,
      updateUserAccount,
      saveRoleDefinition,
      updateMyProfile,
      reloadAll,
    ],
  );

  return <NetworkContext.Provider value={contextValue}>{children}</NetworkContext.Provider>;
};

export function useNetwork() {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error('useNetwork must be used inside NetworkProvider');
  return ctx;
}
