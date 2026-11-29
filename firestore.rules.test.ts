/**
 * Payload-First Security TDD Spec & Rule Audit Matrix ("Dirty Dozen")
 * Verifies every adversarial payload expected to return PERMISSION_DENIED
 * against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  docId: string;
  operation: 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; emailVerified: boolean } | null;
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated user writing cast_members/cindy',
    collection: 'cast_members',
    docId: 'cindy',
    operation: 'create',
    auth: null,
    payload: { memberId: 'cindy', role: 'Hacked' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Signed-in non-admin user updating cast_members/cindy',
    collection: 'cast_members',
    docId: 'cindy',
    operation: 'update',
    auth: { uid: 'user-123', email: 'intruder@example.com', emailVerified: true },
    payload: { memberId: 'cindy', role: 'Hacked' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Update: admin injecting ghost field isVerified on cast_members',
    collection: 'cast_members',
    docId: 'cindy',
    operation: 'update',
    auth: { uid: 'admin-1', email: 'cindy.hillary@ui.ac.id', emailVerified: true },
    payload: {
      memberId: 'cindy',
      role: 'Ketua PK',
      bio: 'Updated',
      imageUrl: 'https://example.com/a.jpg',
      handle: '@cindy',
      instagramUrl: 'https://instagram.com/cindy',
      linkedinUrl: '',
      isVerified: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Invalid member ID injection on cast_members/unknown_person',
    collection: 'cast_members',
    docId: 'unknown_person',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'cindy.hillary@ui.ac.id', emailVerified: true },
    payload: { memberId: 'unknown_person', role: 'Ghost' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Email Spoof: unverified admin email trying to write cast_members',
    collection: 'cast_members',
    docId: 'cindy',
    operation: 'create',
    auth: { uid: 'spoof-1', email: 'cindy.hillary@ui.ac.id', emailVerified: false },
    payload: { memberId: 'cindy', role: 'Spoofed' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unauthenticated create on custom_polaroids',
    collection: 'custom_polaroids',
    docId: 'pol-1',
    operation: 'create',
    auth: null,
    payload: { title: 'Fake memory', imageUrl: 'https://example.com/a.jpg' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Identity Spoof: forged createdBy on custom_polaroids',
    collection: 'custom_polaroids',
    docId: 'pol-2',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'cindy.hillary@ui.ac.id', emailVerified: true },
    payload: {
      title: 'Memory',
      date: 'NOV 2026',
      caption: 'Cap',
      location: 'Manado',
      imageUrl: 'https://example.com/a.jpg',
      story: 'Story',
      taggedIds: ['cindy'],
      createdBy: 'someone-else',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Array Overflow: >16 castNames on custom_episodes',
    collection: 'custom_episodes',
    docId: 'ep-overflow',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'cindy.hillary@ui.ac.id', emailVerified: true },
    payload: {
      code: 'S06 • EP 09',
      year: '2026',
      dateLocation: 'NOV 2026 • MANADO',
      title: 'Overflow',
      synopsis: 'Syn',
      location: 'Manado',
      duration: '18m',
      imageUrl: 'https://example.com/a.jpg',
      directorNote: 'Note',
      castNames: Array.from({ length: 17 }, (_, i) => `Name ${i}`),
      createdBy: 'admin-1',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Guestbook daily-limit bypass using arbitrary entryId',
    collection: 'guestbook_messages',
    docId: 'random-bypass-id',
    operation: 'create',
    auth: null,
    payload: {
      author: 'Anon',
      text: 'Bypass test',
      dateKey: '2026-11-29',
      visitorId: 'visitor_123456',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Guestbook overwrite existing message on same day',
    collection: 'guestbook_messages',
    docId: '2026-11-29_visitor_123456',
    operation: 'update',
    auth: null,
    payload: { text: 'Second post today' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Non-admin deleting guestbook message',
    collection: 'guestbook_messages',
    docId: '2026-11-29_visitor_123456',
    operation: 'delete',
    auth: { uid: 'user-123', email: 'visitor@example.com', emailVerified: true },
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Guestbook text exceeding 140 character limit',
    collection: 'guestbook_messages',
    docId: '2026-11-29_visitor_123456',
    operation: 'create',
    auth: null,
    payload: {
      author: 'Anon',
      text: 'x'.repeat(141),
      dateKey: '2026-11-29',
      visitorId: 'visitor_123456',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
