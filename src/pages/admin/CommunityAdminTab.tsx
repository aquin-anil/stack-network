import React, { useEffect, useMemo, useState } from 'react';
import { Edit3, Pin, Plus } from 'lucide-react';
import { useNetwork } from '../../context/NetworkContext';
import {
  ConfirmDeleteButton,
  EmptyState,
  StatusIndicator,
} from '../../components/ui/Primitives';
import type {
  Announcement,
  AnnouncementCategory,
  EventStatus,
  NetworkEvent,
  StaffMember,
  StaffRole,
} from '../../types/network';

type CommunitySubTab = 'news' | 'staff' | 'events';

export const CommunityAdminTab: React.FC = () => {
  const {
    announcements,
    staff,
    events,
    activeSettings,
    isAdmin,
    hasPermission,
    upsertAnnouncement,
    removeAnnouncement,
    upsertStaffMember,
    removeStaffMember,
    upsertEvent,
    removeEvent,
  } = useNetwork();

  const allowedSubTabs = useMemo(() => {
    const all: Array<{ id: CommunitySubTab; label: string; allowed: boolean }> = [
      {
        id: 'news',
        label: `News & Announcements (${announcements.length})`,
        allowed: !isAdmin || hasPermission('manage_announcements'),
      },
      {
        id: 'staff',
        label: `Staff Roster (${staff.length})`,
        allowed: !isAdmin || hasPermission('manage_staff'),
      },
      {
        id: 'events',
        label: `Events & Winners (${events.length})`,
        allowed: !isAdmin || hasPermission('manage_events'),
      },
    ];
    return all.filter((t) => t.allowed);
  }, [announcements.length, staff.length, events.length, isAdmin, hasPermission]);

  const [subTab, setSubTab] = useState<CommunitySubTab>(() => allowedSubTabs[0]?.id ?? 'news');
  const [editingNews, setEditingNews] = useState<Announcement | null>(null);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [editingEvent, setEditingEvent] = useState<NetworkEvent | null>(null);

  useEffect(() => {
    if (allowedSubTabs.length > 0 && !allowedSubTabs.some((t) => t.id === subTab)) {
      setSubTab(allowedSubTabs[0].id);
    }
  }, [allowedSubTabs, subTab]);

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNews || !editingNews.title.trim()) return;
    await upsertAnnouncement(editingNews);
    setEditingNews(null);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff || !editingStaff.name.trim()) return;
    await upsertStaffMember(editingStaff);
    setEditingStaff(null);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent || !editingEvent.title.trim()) return;
    await upsertEvent(editingEvent);
    setEditingEvent(null);
  };

  return (
    <div className="space-y-6">
      <nav aria-label="Community admin subsections" className="flex overflow-x-auto border-b border-white/[0.08] gap-6">
        {allowedSubTabs.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              style={active ? { borderColor: 'var(--sc-primary)' } : undefined}
              className={`border-b-2 pb-3 pt-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-[#F8FAFC]' : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* News & Announcements */}
      {subTab === 'news' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">News &amp; Announcements</h2>
            <button
              type="button"
              onClick={() =>
                setEditingNews({
                  id: `news-${Date.now()}`,
                  title: '',
                  category: 'Update',
                  summary: '',
                  content: '',
                  thumbnailUrl: '',
                  pinned: false,
                  published: true,
                  authorName: 'STACK CLOUD Team',
                  publishedAt: new Date().toISOString().slice(0, 10),
                })
              }
              style={{ backgroundColor: activeSettings.primaryColor }}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Announcement
            </button>
          </div>

          {editingNews && (
            <form
              onSubmit={handleSaveNews}
              className="rounded-lg border border-indigo-400/40 bg-[var(--sc-secondary)]/80 p-5 space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Headline"
                  value={editingNews.title}
                  onChange={(e) => setEditingNews({ ...editingNews, title: e.target.value })}
                  required
                  className="sm:col-span-2 rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                />
                <select
                  value={editingNews.category}
                  onChange={(e) =>
                    setEditingNews({ ...editingNews, category: e.target.value as AnnouncementCategory })
                  }
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                >
                  <option value="Update">Update</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Event">Event</option>
                  <option value="Feature">Feature</option>
                  <option value="Important">Important</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Short summary"
                value={editingNews.summary}
                onChange={(e) => setEditingNews({ ...editingNews, summary: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
              <textarea
                rows={3}
                placeholder="Full announcement content..."
                value={editingNews.content}
                onChange={(e) => setEditingNews({ ...editingNews, content: e.target.value })}
                required
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Thumbnail URL (optional)"
                  value={editingNews.thumbnailUrl}
                  onChange={(e) => setEditingNews({ ...editingNews, thumbnailUrl: e.target.value })}
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs font-mono text-[#F8FAFC]"
                />
                <input
                  type="date"
                  value={editingNews.publishedAt}
                  onChange={(e) => setEditingNews({ ...editingNews, publishedAt: e.target.value })}
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs text-[#F8FAFC]"
                />
                <div className="flex items-center gap-4 text-xs text-[#F8FAFC]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingNews.pinned}
                      onChange={(e) => setEditingNews({ ...editingNews, pinned: e.target.checked })}
                    />
                    Pin
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingNews.published}
                      onChange={(e) => setEditingNews({ ...editingNews, published: e.target.checked })}
                    />
                    Publish Immediately
                  </label>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  style={{ backgroundColor: activeSettings.primaryColor }}
                  className="rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Save Announcement
                </button>
                <button
                  type="button"
                  onClick={() => setEditingNews(null)}
                  className="rounded-md border border-white/[0.1] px-4 py-2 text-xs text-[#94A3B8] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {announcements.length === 0 ? (
            <EmptyState
              title="No announcements yet"
              description="Publish patch notes, maintenance schedules, and seasonal launch dispatches."
            />
          ) : (
            <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                      <span style={{ color: 'var(--sc-accent)' }}>{a.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{a.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <StatusIndicator
                        tone={a.published ? 'success' : 'neutral'}
                        label={a.published ? 'Published' : 'Draft'}
                      />
                    </div>
                    <p className="font-semibold text-sm text-[#F8FAFC] mt-1">{a.title}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Toggle pin for ${a.title}`}
                      onClick={() => void upsertAnnouncement({ ...a, pinned: !a.pinned })}
                      className={`p-1.5 rounded cursor-pointer ${
                        a.pinned ? 'text-amber-400' : 'text-[#94A3B8]'
                      }`}
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit ${a.title}`}
                      onClick={() => setEditingNews(a)}
                      style={{ color: 'var(--sc-accent)' }}
                      className="p-1.5 rounded hover:bg-white/[0.05] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <ConfirmDeleteButton
                      label={`Delete ${a.title}`}
                      onConfirm={() => removeAnnouncement(a.id)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Staff Management */}
      {subTab === 'staff' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Staff Team Management</h2>
            <button
              type="button"
              onClick={() =>
                setEditingStaff({
                  id: `staff-${Date.now()}`,
                  name: '',
                  minecraftUsername: '',
                  role: 'Helper',
                  avatarUrl: '',
                  bio: '',
                  displayOrder: staff.length + 1,
                })
              }
              style={{ backgroundColor: activeSettings.primaryColor }}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Staff Member
            </button>
          </div>

          {editingStaff && (
            <form
              onSubmit={handleSaveStaff}
              className="rounded-lg border border-indigo-400/40 bg-[var(--sc-secondary)]/80 p-5 space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  placeholder="Display Name"
                  value={editingStaff.name}
                  onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })}
                  required
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                />
                <input
                  type="text"
                  placeholder="Minecraft Username"
                  value={editingStaff.minecraftUsername}
                  onChange={(e) =>
                    setEditingStaff({ ...editingStaff, minecraftUsername: e.target.value })
                  }
                  required
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
                />
                <select
                  value={editingStaff.role}
                  onChange={(e) =>
                    setEditingStaff({ ...editingStaff, role: e.target.value as StaffRole })
                  }
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                >
                  <option value="Owner">Owner</option>
                  <option value="Admin">Admin</option>
                  <option value="Developer">Developer</option>
                  <option value="Moderator">Moderator</option>
                  <option value="Helper">Helper</option>
                </select>
                <input
                  type="number"
                  placeholder="Order"
                  value={editingStaff.displayOrder}
                  onChange={(e) =>
                    setEditingStaff({ ...editingStaff, displayOrder: Number(e.target.value) || 1 })
                  }
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
                />
              </div>
              <input
                type="text"
                placeholder="Avatar Image URL (optional - auto-generates voxel head when blank)"
                value={editingStaff.avatarUrl}
                onChange={(e) => setEditingStaff({ ...editingStaff, avatarUrl: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-xs font-mono text-[#F8FAFC]"
              />
              <textarea
                rows={2}
                placeholder="Short staff bio..."
                value={editingStaff.bio}
                onChange={(e) => setEditingStaff({ ...editingStaff, bio: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  style={{ backgroundColor: activeSettings.primaryColor }}
                  className="rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Save Staff Profile
                </button>
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="rounded-md border border-white/[0.1] px-4 py-2 text-xs text-[#94A3B8] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {staff.length === 0 ? (
            <EmptyState
              title="No staff entries yet"
              description="Add owners, developers, and moderators to display them on the homepage and staff directory."
            />
          ) : (
            <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
              {[...staff]
                .sort((a, b) => a.displayOrder - b.displayOrder)
                .map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between px-5 py-4"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#F8FAFC]">
                        {member.name} ·{' '}
                        <span style={{ color: 'var(--sc-accent)' }}>{member.role}</span>
                      </p>
                      <p className="font-mono text-xs text-[#94A3B8] tabular-nums">
                        Order #{member.displayOrder} · {member.minecraftUsername}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Edit ${member.name}`}
                        onClick={() => setEditingStaff(member)}
                        style={{ color: 'var(--sc-accent)' }}
                        className="p-1.5 rounded hover:bg-white/[0.05] cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <ConfirmDeleteButton
                        label={`Delete ${member.name}`}
                        onConfirm={() => removeStaffMember(member.id)}
                      />
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Events Management */}
      {subTab === 'events' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Events Management</h2>
            <button
              type="button"
              onClick={() =>
                setEditingEvent({
                  id: `event-${Date.now()}`,
                  title: '',
                  description: '',
                  eventDate: '2026-12-30 18:00 UTC',
                  modeSlug: 'practice-pvp',
                  registrationOpen: true,
                  maxParticipants: 64,
                  participantCount: 0,
                  status: 'Upcoming',
                  winnerText: '',
                })
              }
              style={{ backgroundColor: activeSettings.primaryColor }}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Event
            </button>
          </div>

          {editingEvent && (
            <form
              onSubmit={handleSaveEvent}
              className="rounded-lg border border-indigo-400/40 bg-[var(--sc-secondary)]/80 p-5 space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Event Title"
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  required
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                />
                <input
                  type="text"
                  placeholder="Event Date & Time"
                  value={editingEvent.eventDate}
                  onChange={(e) => setEditingEvent({ ...editingEvent, eventDate: e.target.value })}
                  required
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
                />
                <select
                  value={editingEvent.status}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, status: e.target.value as EventStatus })
                  }
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="Live">Live</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <textarea
                rows={2}
                placeholder="Event description..."
                value={editingEvent.description}
                onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                className="w-full rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="number"
                  min={2}
                  placeholder="Max Participants"
                  value={editingEvent.maxParticipants}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      maxParticipants: Number(e.target.value) || 64,
                    })
                  }
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm font-mono text-[#F8FAFC]"
                />
                <input
                  type="text"
                  placeholder="Winners / Results (for completed events)"
                  value={editingEvent.winnerText || ''}
                  onChange={(e) => setEditingEvent({ ...editingEvent, winnerText: e.target.value })}
                  className="rounded-md border border-white/[0.1] bg-[var(--sc-bg)] px-3 py-2 text-sm text-[#F8FAFC]"
                />
                <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingEvent.registrationOpen}
                    onChange={(e) =>
                      setEditingEvent({ ...editingEvent, registrationOpen: e.target.checked })
                    }
                  />
                  Registration Open
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  style={{ backgroundColor: activeSettings.primaryColor }}
                  className="rounded-md px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Save Event
                </button>
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="rounded-md border border-white/[0.1] px-4 py-2 text-xs text-[#94A3B8] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {events.length === 0 ? (
            <EmptyState
              title="No events created"
              description="Schedule tournaments, build contests, and live server events."
            />
          ) : (
            <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                      <StatusIndicator label={ev.status} />
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{ev.eventDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {ev.participantCount}/{ev.maxParticipants} Participants
                      </span>
                    </div>
                    <p className="font-semibold text-sm text-[#F8FAFC] mt-1">{ev.title}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Edit ${ev.title}`}
                      onClick={() => setEditingEvent(ev)}
                      style={{ color: 'var(--sc-accent)' }}
                      className="p-1.5 rounded hover:bg-white/[0.05] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <ConfirmDeleteButton
                      label={`Delete ${ev.title}`}
                      onConfirm={() => removeEvent(ev.id)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
