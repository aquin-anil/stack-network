export type GameModeStatus = 'Online' | 'Offline' | 'Maintenance';

export type AnnouncementCategory = 'Update' | 'Maintenance' | 'Event' | 'Feature' | 'Important';

export type EventStatus = 'Upcoming' | 'Live' | 'Completed';

export type StaffRole = 'Owner' | 'Admin' | 'Moderator' | 'Helper' | 'Developer';

export type WebsiteRole =
  | 'Player'
  | 'Support Staff'
  | 'Content Manager'
  | 'Moderator'
  | 'Administrator'
  | 'Super Admin';

export type TicketCategory = 'Appeal' | 'Account' | 'Bug Report' | 'Store' | 'General';

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export type PermissionKey =
  | 'view_dashboard'
  | 'manage_visual_editor'
  | 'manage_game_modes'
  | 'manage_server_config'
  | 'manage_players'
  | 'manage_leaderboards'
  | 'manage_announcements'
  | 'manage_staff'
  | 'manage_events'
  | 'manage_support'
  | 'manage_global_settings'
  | 'manage_rbac';

export interface NavLinkConfig {
  id: string;
  label: string;
  path: string;
  visible: boolean;
}

export interface HomeSectionConfig {
  id:
    | 'hero'
    | 'gameModes'
    | 'announcements'
    | 'stats'
    | 'leaderboards'
    | 'staff'
    | 'updates'
    | 'faq';
  label: string;
  visible: boolean;
  order: number;
}

export interface SocialLinkConfig {
  platform: string;
  url: string;
  visible: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface RuleCategory {
  id: string;
  title: string;
  description: string;
  items: string[];
}

export interface IntegrationSettings {
  javaStatusApiEnabled: boolean;
  bedrockStatusApiEnabled: boolean;
  minecraftQueryEnabled: boolean;
  placeholderApiEndpoint: string;
  playerStatsDatabaseSource: 'firestore' | 'external_plugin_api';
  analyticsMeasurementId: string;
  emailSupportAddress: string;
}

export interface LeaderboardConfig {
  enabled: boolean;
  displayLimit: number;
  refreshIntervalSeconds: number;
  enabledCategories: Array<'playtimeHours' | 'kills' | 'balance' | 'wins' | 'level'>;
  dataSourceLabel: string;
}

export interface WebsiteSettings {
  siteName: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  secondaryColor: string;
  cardColor: string;
  heroHeadline: string;
  heroDescription: string;
  heroImageUrl: string;
  javaIp: string;
  bedrockIp: string;
  bedrockPort: number;
  javaSupported: boolean;
  bedrockSupported: boolean;
  supportedVersions: string;
  serverRegion: string;
  serverUptime: string;
  serverDescription: string;
  maintenanceMode: boolean;
  registrationEnabled: boolean;
  discordInviteUrl: string;
  discordGuildId: string;
  customCss: string;
  seoTitle: string;
  seoDescription: string;
  timezone: string;
  footerText: string;
  navLinks: NavLinkConfig[];
  sections: HomeSectionConfig[];
  socialLinks: SocialLinkConfig[];
  integrations: IntegrationSettings;
  leaderboardConfig: LeaderboardConfig;
  rulesContent: RuleCategory[];
  faqItems: FaqItem[];
  updatedAt?: unknown;
}

export interface GameMode {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  bannerUrl: string;
  status: GameModeStatus;
  serverAddress: string;
  featured: boolean;
  hidden: boolean;
  displayOrder: number;
  playerCount: number | null;
  features: string[];
  rules: string[];
  gallery: string[];
  updatedAt?: unknown;
}

export interface Announcement {
  id: string;
  title: string;
  category: AnnouncementCategory;
  summary: string;
  content: string;
  thumbnailUrl: string;
  pinned: boolean;
  published: boolean;
  scheduledFor?: string;
  authorName: string;
  publishedAt: string;
  updatedAt?: unknown;
}

export interface NetworkEvent {
  id: string;
  title: string;
  description: string;
  eventDate: string;
  modeSlug: string;
  registrationOpen: boolean;
  maxParticipants: number;
  participantCount: number;
  status: EventStatus;
  winnerText?: string;
  updatedAt?: unknown;
}

export interface StaffMember {
  id: string;
  name: string;
  minecraftUsername: string;
  role: StaffRole;
  avatarUrl: string;
  bio: string;
  displayOrder: number;
  updatedAt?: unknown;
}

export interface PlayerAchievement {
  id: string;
  title: string;
  description: string;
  unlockedAt: string;
}

export interface PlayerProfile {
  id: string;
  username: string;
  uuid: string;
  rank: string;
  firstJoined: string;
  playtimeHours: number;
  kills: number;
  deaths: number;
  balance: number;
  wins: number;
  level: number;
  achievements: PlayerAchievement[];
  dataSource: 'demo' | 'server_api';
  featured: boolean;
  publicVisible: boolean;
  updatedAt?: unknown;
}

export interface UserPrivate {
  uid: string;
  email: string;
  displayName: string;
  minecraftUsername?: string;
  minecraftUuid?: string;
  websiteRole: WebsiteRole;
  accountStatus: 'Active' | 'Suspended';
  profileVisible: boolean;
  notifications: Array<{ id: string; title: string; date: string; read: boolean }>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupportTicket {
  id: string;
  ownerUid: string;
  ownerName: string;
  subject: string;
  category: TicketCategory;
  status: TicketStatus;
  assignedStaff?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SupportMessage {
  id: string;
  authorUid: string;
  authorName: string;
  isStaff: boolean;
  body: string;
  createdAt?: string;
}

export interface AdminRoleDefinition {
  id: string;
  name: WebsiteRole;
  description: string;
  permissions: PermissionKey[];
  updatedAt?: unknown;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  target: string;
  details?: string;
  createdAt?: string;
}

export interface ServerStatusResult {
  online: boolean;
  edition: 'java' | 'bedrock';
  host: string;
  port?: number;
  playersOnline: number | null;
  playersMax: number | null;
  version: string | null;
  motd: string | null;
  latencyMs: number | null;
  checkedAt: string;
  source: 'mcstatus.io' | 'disabled' | 'unreachable';
  error?: string;
}

export interface DiscordWidgetResult {
  available: boolean;
  name?: string;
  presenceCount?: number | null;
  instantInvite?: string | null;
  members?: Array<{ username: string; status: string }>;
  error?: string;
}
