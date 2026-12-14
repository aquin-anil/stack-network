import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AdminRoleDefinition,
  Announcement,
  AuditLogEntry,
  GameMode,
  NetworkEvent,
  PlayerProfile,
  StaffMember,
  SupportMessage,
  SupportTicket,
  UserPrivate,
  WebsiteSettings,
} from '../types/network';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function formatTimestamp(val: unknown, fallback = ''): string {
  if (val && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return fallback;
}

export async function fetchSiteSettings(): Promise<WebsiteSettings | null> {
  const path = 'siteSettings/global';
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'global'));
    return snap.exists() ? (snap.data() as WebsiteSettings) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteSettings(settings: WebsiteSettings): Promise<void> {
  const path = 'siteSettings/global';
  try {
    const { updatedAt: _u, ...rest } = settings;
    await setDoc(doc(db, 'siteSettings', 'global'), {
      ...stripUndefined(rest as unknown as Record<string, unknown>),
      bedrockPort: Math.max(1, Math.min(65535, Math.round(Number(rest.bedrockPort) || 19132))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchGameModes(): Promise<GameMode[]> {
  const path = 'gameModes';
  try {
    const q = query(collection(db, path), orderBy('displayOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<GameMode, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveGameMode(mode: GameMode): Promise<void> {
  const path = `gameModes/${mode.id}`;
  try {
    const { id, updatedAt: _u, ...rest } = mode;
    await setDoc(doc(db, 'gameModes', id), {
      ...stripUndefined(rest as unknown as Record<string, unknown>),
      displayOrder: Math.max(0, Math.min(1000, Math.round(Number(rest.displayOrder) || 0))),
      playerCount:
        rest.playerCount === null || rest.playerCount === undefined
          ? null
          : Math.max(0, Math.round(Number(rest.playerCount) || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGameModeDoc(modeId: string): Promise<void> {
  const path = `gameModes/${modeId}`;
  try {
    await deleteDoc(doc(db, 'gameModes', modeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAnnouncements(includeUnpublished: boolean): Promise<Announcement[]> {
  const path = 'announcements';
  try {
    const q = includeUnpublished
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Announcement, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAnnouncement(item: Announcement): Promise<void> {
  const path = `announcements/${item.id}`;
  try {
    const { id, updatedAt: _u, ...rest } = item;
    await setDoc(doc(db, 'announcements', id), {
      ...stripUndefined(rest as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAnnouncementDoc(id: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchEvents(): Promise<NetworkEvent[]> {
  const path = 'events';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<NetworkEvent, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveEvent(item: NetworkEvent): Promise<void> {
  const path = `events/${item.id}`;
  try {
    const { id, updatedAt: _u, ...rest } = item;
    await setDoc(doc(db, 'events', id), {
      ...stripUndefined(rest as unknown as Record<string, unknown>),
      maxParticipants: Math.max(1, Math.min(10000, Math.round(Number(rest.maxParticipants) || 64))),
      participantCount: Math.max(0, Math.min(10000, Math.round(Number(rest.participantCount) || 0))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteEventDoc(id: string): Promise<void> {
  const path = `events/${id}`;
  try {
    await deleteDoc(doc(db, 'events', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function hasUserRegisteredForEvent(eventId: string, uid: string): Promise<boolean> {
  const path = `events/${eventId}/registrations/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'events', eventId, 'registrations', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerForEvent(
  event: NetworkEvent,
  uid: string,
  minecraftUsername: string,
): Promise<void> {
  const path = `events/${event.id}/registrations/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'events', event.id, 'registrations', uid), {
      uid,
      minecraftUsername,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'events', event.id), {
      participantCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchStaffMembers(): Promise<StaffMember[]> {
  const path = 'staffMembers';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('displayOrder', 'asc'), limit(50)));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<StaffMember, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStaffMember(item: StaffMember): Promise<void> {
  const path = `staffMembers/${item.id}`;
  try {
    const { id, updatedAt: _u, ...rest } = item;
    await setDoc(doc(db, 'staffMembers', id), {
      ...stripUndefined(rest as unknown as Record<string, unknown>),
      displayOrder: Math.max(0, Math.min(1000, Math.round(Number(rest.displayOrder) || 0))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStaffMemberDoc(id: string): Promise<void> {
  const path = `staffMembers/${id}`;
  try {
    await deleteDoc(doc(db, 'staffMembers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPlayers(includeHidden: boolean): Promise<PlayerProfile[]> {
  const path = 'players';
  try {
    const q = includeHidden
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('publicVisible', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<PlayerProfile, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePlayer(item: PlayerProfile): Promise<void> {
  const path = `players/${item.id}`;
  try {
    const { id, updatedAt: _u, ...rest } = item;
    await setDoc(doc(db, 'players', id), {
      ...stripUndefined(rest as unknown as Record<string, unknown>),
      kills: Math.max(0, Math.round(Number(rest.kills) || 0)),
      deaths: Math.max(0, Math.round(Number(rest.deaths) || 0)),
      wins: Math.max(0, Math.round(Number(rest.wins) || 0)),
      level: Math.max(0, Math.round(Number(rest.level) || 0)),
      playtimeHours: Math.max(0, Number(rest.playtimeHours) || 0),
      balance: Math.max(0, Number(rest.balance) || 0),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePlayerDoc(playerId: string): Promise<void> {
  const path = `players/${playerId}`;
  try {
    await deleteDoc(doc(db, 'players', playerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncUserPrivate(
  uid: string,
  email: string,
  displayName: string,
  isBootstrappedAdmin = false,
): Promise<UserPrivate> {
  const path = `usersPrivate/${uid}`;
  try {
    const ref = doc(db, 'usersPrivate', uid);
    const snap = await getDoc(ref);
    let record: UserPrivate;

    if (snap.exists()) {
      const data = snap.data() as UserPrivate;
      record = {
        ...data,
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
      if (isBootstrappedAdmin && data.websiteRole !== 'Super Admin') {
        await updateDoc(ref, {
          websiteRole: 'Super Admin',
          updatedAt: serverTimestamp(),
        });
        record.websiteRole = 'Super Admin';
      }
    } else {
      const initial: Omit<UserPrivate, 'createdAt' | 'updatedAt'> = {
        uid,
        email,
        displayName: displayName || email.split('@')[0] || 'Player',
        minecraftUsername: '',
        minecraftUuid: '',
        websiteRole: 'Player',
        accountStatus: 'Active',
        profileVisible: true,
        notifications: [
          {
            id: 'welcome',
            title: 'Welcome to STACK CLOUD! Link your Minecraft username to track seasonal stats.',
            date: new Date().toISOString().slice(0, 10),
            read: false,
          },
        ],
      };
      await setDoc(ref, {
        ...initial,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (isBootstrappedAdmin) {
        await updateDoc(ref, {
          websiteRole: 'Super Admin',
          updatedAt: serverTimestamp(),
        });
      }
      record = {
        ...initial,
        websiteRole: isBootstrappedAdmin ? 'Super Admin' : 'Player',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    if (isBootstrappedAdmin) {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email,
        updatedAt: serverTimestamp(),
      });
    }

    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOwnUserProfile(
  uid: string,
  updates: {
    displayName: string;
    minecraftUsername?: string;
    minecraftUuid?: string;
    profileVisible: boolean;
  },
): Promise<void> {
  const path = `usersPrivate/${uid}`;
  try {
    await updateDoc(doc(db, 'usersPrivate', uid), {
      displayName: updates.displayName,
      minecraftUsername: (updates.minecraftUsername ?? '').trim(),
      minecraftUuid: (updates.minecraftUuid ?? '').trim(),
      profileVisible: updates.profileVisible,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsersPrivate(): Promise<UserPrivate[]> {
  const path = 'usersPrivate';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data() as UserPrivate;
      return {
        ...data,
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateUserPrivate(
  userRecord: UserPrivate,
  roles: AdminRoleDefinition[] = [],
): Promise<void> {
  const path = `usersPrivate/${userRecord.uid}`;
  try {
    const { createdAt: _c, updatedAt: _u, ...rest } = userRecord;
    const batch = writeBatch(db);

    batch.update(doc(db, 'usersPrivate', userRecord.uid), {
      ...stripUndefined(rest as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });

    const adminRef = doc(db, 'admins', userRecord.uid);
    const staffRef = doc(db, 'staffRoleAssignments', userRecord.uid);

    if (userRecord.accountStatus === 'Suspended' || userRecord.websiteRole === 'Player') {
      batch.delete(adminRef);
      batch.delete(staffRef);
    } else if (userRecord.websiteRole === 'Super Admin') {
      batch.set(adminRef, {
        uid: userRecord.uid,
        email: userRecord.email,
        updatedAt: serverTimestamp(),
      });
      batch.delete(staffRef);
    } else {
      const roleDef = roles.find((r) => r.name === userRecord.websiteRole);
      batch.set(staffRef, {
        uid: userRecord.uid,
        email: userRecord.email,
        roleName: userRecord.websiteRole,
        permissions: roleDef ? roleDef.permissions : [],
        updatedAt: serverTimestamp(),
      });
      batch.delete(adminRef);
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchSupportTickets(isStaff: boolean, uid: string): Promise<SupportTicket[]> {
  const path = 'supportTickets';
  try {
    const q = isStaff
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        ownerUid: String(data.ownerUid || ''),
        ownerName: String(data.ownerName || ''),
        subject: String(data.subject || ''),
        category: (data.category as SupportTicket['category']) || 'General',
        status: (data.status as SupportTicket['status']) || 'Open',
        assignedStaff: typeof data.assignedStaff === 'string' ? data.assignedStaff : undefined,
        createdAt: formatTimestamp(data.createdAt, new Date().toISOString()),
        updatedAt: formatTimestamp(data.updatedAt, new Date().toISOString()),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSupportTicket(
  ownerUid: string,
  ownerName: string,
  subject: string,
  category: SupportTicket['category'],
  initialMessage: string,
): Promise<string> {
  const path = 'supportTickets';
  try {
    const ticketRef = doc(collection(db, path));
    const batch = writeBatch(db);
    batch.set(ticketRef, {
      ownerUid,
      ownerName,
      subject,
      category,
      status: 'Open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const msgRef = doc(collection(db, 'supportTickets', ticketRef.id, 'messages'));
    batch.set(msgRef, {
      authorUid: ownerUid,
      authorName: ownerName,
      isStaff: false,
      body: initialMessage,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return ticketRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchTicketMessages(ticketId: string): Promise<SupportMessage[]> {
  const path = `supportTickets/${ticketId}/messages`;
  try {
    const snap = await getDocs(
      query(collection(db, 'supportTickets', ticketId, 'messages'), orderBy('createdAt', 'asc'), limit(50)),
    );
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        authorUid: String(data.authorUid || ''),
        authorName: String(data.authorName || ''),
        isStaff: Boolean(data.isStaff),
        body: String(data.body || ''),
        createdAt: formatTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addTicketMessage(
  ticketId: string,
  authorUid: string,
  authorName: string,
  isStaff: boolean,
  body: string,
): Promise<void> {
  const path = `supportTickets/${ticketId}/messages`;
  try {
    await addDoc(collection(db, 'supportTickets', ticketId, 'messages'), {
      authorUid,
      authorName,
      isStaff,
      body,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSupportTicket(
  ticketId: string,
  updates: Partial<Pick<SupportTicket, 'status' | 'assignedStaff' | 'category'>>,
): Promise<void> {
  const path = `supportTickets/${ticketId}`;
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      ...stripUndefined(updates as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAdminRoles(): Promise<AdminRoleDefinition[]> {
  const path = 'adminRoles';
  try {
    const snap = await getDocs(query(collection(db, path), limit(20)));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<AdminRoleDefinition, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAdminRole(
  role: AdminRoleDefinition,
  users: UserPrivate[] = [],
): Promise<void> {
  const path = `adminRoles/${role.id}`;
  try {
    const { id, updatedAt: _u, ...rest } = role;
    const batch = writeBatch(db);
    batch.set(doc(db, 'adminRoles', id), {
      ...stripUndefined(rest as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });

    for (const u of users) {
      if (u.accountStatus === 'Active' && u.websiteRole === role.name && u.websiteRole !== 'Super Admin') {
        batch.set(doc(db, 'staffRoleAssignments', u.uid), {
          uid: u.uid,
          email: u.email,
          roleName: role.name,
          permissions: role.permissions,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAuditLogs(): Promise<AuditLogEntry[]> {
  const path = 'auditLogs';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        actorUid: String(data.actorUid || ''),
        actorEmail: String(data.actorEmail || ''),
        action: String(data.action || ''),
        target: String(data.target || ''),
        details: typeof data.details === 'string' ? data.details : undefined,
        createdAt: formatTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function writeAuditLog(action: string, target: string, details?: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;
  const path = 'auditLogs';
  try {
    await addDoc(collection(db, path), {
      actorUid: currentUser.uid,
      actorEmail: currentUser.email || 'unknown',
      action,
      target,
      ...(details ? { details: details.slice(0, 500) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedDatabaseDefaults(payload: {
  settings: WebsiteSettings;
  gameModes: GameMode[];
  announcements: Announcement[];
  events: NetworkEvent[];
  staff: StaffMember[];
  players: PlayerProfile[];
  roles: AdminRoleDefinition[];
}): Promise<void> {
  const path = 'siteSettings/global';
  try {
    const batch = writeBatch(db);

    const { updatedAt: _su, ...settingsRest } = payload.settings;
    batch.set(doc(db, 'siteSettings', 'global'), {
      ...stripUndefined(settingsRest as unknown as Record<string, unknown>),
      bedrockPort: Math.max(1, Math.min(65535, Math.round(Number(settingsRest.bedrockPort) || 19132))),
      updatedAt: serverTimestamp(),
    });

    for (const mode of payload.gameModes) {
      const { id, updatedAt: _u, ...rest } = mode;
      batch.set(doc(db, 'gameModes', id), {
        ...stripUndefined(rest as unknown as Record<string, unknown>),
        displayOrder: Math.max(0, Math.min(1000, Math.round(Number(rest.displayOrder) || 0))),
        playerCount:
          rest.playerCount === null || rest.playerCount === undefined
            ? null
            : Math.max(0, Math.round(Number(rest.playerCount) || 0)),
        updatedAt: serverTimestamp(),
      });
    }

    for (const item of payload.announcements) {
      const { id, updatedAt: _u, ...rest } = item;
      batch.set(doc(db, 'announcements', id), {
        ...stripUndefined(rest as unknown as Record<string, unknown>),
        updatedAt: serverTimestamp(),
      });
    }

    for (const ev of payload.events) {
      const { id, updatedAt: _u, ...rest } = ev;
      batch.set(doc(db, 'events', id), {
        ...stripUndefined(rest as unknown as Record<string, unknown>),
        maxParticipants: Math.max(1, Math.min(10000, Math.round(Number(rest.maxParticipants) || 64))),
        participantCount: Math.max(0, Math.min(10000, Math.round(Number(rest.participantCount) || 0))),
        updatedAt: serverTimestamp(),
      });
    }

    for (const member of payload.staff) {
      const { id, updatedAt: _u, ...rest } = member;
      batch.set(doc(db, 'staffMembers', id), {
        ...stripUndefined(rest as unknown as Record<string, unknown>),
        displayOrder: Math.max(0, Math.min(1000, Math.round(Number(rest.displayOrder) || 0))),
        updatedAt: serverTimestamp(),
      });
    }

    for (const player of payload.players) {
      const { id, updatedAt: _u, ...rest } = player;
      batch.set(doc(db, 'players', id), {
        ...stripUndefined(rest as unknown as Record<string, unknown>),
        kills: Math.max(0, Math.round(Number(rest.kills) || 0)),
        deaths: Math.max(0, Math.round(Number(rest.deaths) || 0)),
        wins: Math.max(0, Math.round(Number(rest.wins) || 0)),
        level: Math.max(0, Math.round(Number(rest.level) || 0)),
        playtimeHours: Math.max(0, Number(rest.playtimeHours) || 0),
        balance: Math.max(0, Number(rest.balance) || 0),
        updatedAt: serverTimestamp(),
      });
    }

    for (const role of payload.roles) {
      const { id, updatedAt: _u, ...rest } = role;
      batch.set(doc(db, 'adminRoles', id), {
        ...stripUndefined(rest as unknown as Record<string, unknown>),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
