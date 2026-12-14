# STACK CLOUD Security Specification

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped owner (`aquinanil79@gmail.com` with verified email) or users explicitly listed in `/admins/{uid}` or `/staffRoleAssignments/{uid}` with the matching capability permission can mutate website settings, game modes, announcements, events, staff roster, leaderboard configs, or RBAC roles.
2. **PII Isolation**: User emails and private account metadata live exclusively in `/usersPrivate/{uid}` and are readable/writable only by the verified owner (`request.auth.uid == uid`) or an authorized administrator. Self-escalation of `websiteRole` or `accountStatus` is strictly blocked.
3. **Support Ticket Privacy**: Support tickets (`/supportTickets/{ticketId}`) and messages (`/supportTickets/{ticketId}/messages/{messageId}`) are readable and writable only by the ticket's `ownerUid` or authorized staff/admins (`support_tickets` permission or Super Admin).
4. **Immutable Audit Trail**: `/auditLogs/{logId}` entries can only be created by verified staff/admins with `actorUid == request.auth.uid` and server timestamp `request.time`. Updates and deletes are unconditionally denied.
5. **Path & Payload Bounding**: All document IDs match `^[a-zA-Z0-9_-]{1,128}$` and all string/list fields enforce explicit `.size()` ceilings.
6. **Event Registration Integrity**: Event registrations at `/events/{eventId}/registrations/{uid}` require `exists(/databases/$(database)/documents/events/$(eventId))`, verified auth, `uid == request.auth.uid`, and atomic participant count increment (`getAfter`).

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated write to `/siteSettings/global` -> `PERMISSION_DENIED`
2. Unverified email admin spoofing (`email == 'aquinanil79@gmail.com'`, `email_verified == false`) -> `PERMISSION_DENIED`
3. Privilege self-escalation on `/usersPrivate/{uid}` (`websiteRole: 'Super Admin'` by regular player) -> `PERMISSION_DENIED`
4. Shadow field injection on `/supportTickets/{id}` (extra ghost key `isStaffApproved: true`) -> `PERMISSION_DENIED`
5. ID poisoning with oversized 500-char document ID -> `PERMISSION_DENIED`
6. Cross-user PII read on `/usersPrivate/{otherUid}` by non-admin -> `PERMISSION_DENIED`
7. Blanket list scrape on `/supportTickets` by non-owner without `ownerUid == auth.uid` filter -> `PERMISSION_DENIED`
8. Support ticket message spoofing (`authorUid != request.auth.uid` or `isStaff: true` by player) -> `PERMISSION_DENIED`
9. Audit log tampering (`update` or `delete` on `/auditLogs/{logId}`) -> `PERMISSION_DENIED`
10. Orphaned event registration referencing non-existent `/events/fake-event` -> `PERMISSION_DENIED`
11. Terminal state bypass updating a `Closed` support ticket by non-admin -> `PERMISSION_DENIED`
12. Client-forged `createdAt` timestamp not equal to `request.time` -> `PERMISSION_DENIED`
