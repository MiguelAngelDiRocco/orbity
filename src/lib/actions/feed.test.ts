import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockActivityCreate, mockActivityFindMany, mockActivityFindUnique, mockFriendshipFindMany } =
  vi.hoisted(() => ({
    mockActivityCreate: vi.fn(),
    mockActivityFindMany: vi.fn(),
    mockActivityFindUnique: vi.fn(),
    mockFriendshipFindMany: vi.fn(),
  }));

vi.mock('@/lib/db', () => ({
  db: {
    activity: {
      create: mockActivityCreate,
      findMany: mockActivityFindMany,
      findUnique: mockActivityFindUnique,
    },
    friendship: { findMany: mockFriendshipFindMany },
  },
}));

import { logActivity, getFeed } from './feed';

const USER_ID = 'user-1';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('logActivity', () => {
  it('creates an activity record', async () => {
    mockActivityCreate.mockResolvedValueOnce({ id: 'act-1' });

    await logActivity(USER_ID, 'GAME_STARTED', {
      mediaType: 'game',
      mediaTitle: 'Witcher 3',
      xpGained: 10,
    });

    expect(mockActivityCreate).toHaveBeenCalledOnce();
    const data = mockActivityCreate.mock.calls[0][0].data;
    expect(data.userId).toBe(USER_ID);
    expect(data.type).toBe('GAME_STARTED');
    expect(data.mediaTitle).toBe('Witcher 3');
    expect(data.xpGained).toBe(10);
  });

  it('handles missing optional fields', async () => {
    mockActivityCreate.mockResolvedValueOnce({ id: 'act-2' });

    await logActivity(USER_ID, 'LEVEL_UP');

    const data = mockActivityCreate.mock.calls[0][0].data;
    expect(data.mediaType).toBeNull();
    expect(data.xpGained).toBe(0);
  });
});

describe('getFeed', () => {
  it('returns feed items with pagination', async () => {
    mockFriendshipFindMany.mockResolvedValueOnce([{ userAId: USER_ID, userBId: 'friend-1' }]);

    const items = Array.from({ length: 5 }, (_, i) => ({
      id: `act-${i}`,
      userId: i === 0 ? 'friend-1' : USER_ID,
      type: 'GAME_STARTED',
      createdAt: new Date(),
      user: { username: 'test', name: null, image: null },
    }));
    mockActivityFindMany.mockResolvedValueOnce(items);

    const result = await getFeed(USER_ID, 20);

    expect(result.items).toHaveLength(5);
    expect(result.nextCursor).toBeNull();
  });

  it('returns nextCursor when more items exist', async () => {
    mockFriendshipFindMany.mockResolvedValueOnce([]);

    const items = Array.from({ length: 4 }, (_, i) => ({
      id: `act-${i}`,
      userId: USER_ID,
      type: 'MOVIE_WATCHED',
      createdAt: new Date(),
      user: { username: 'test', name: null, image: null },
    }));
    mockActivityFindMany.mockResolvedValueOnce(items);

    // limit=3, so 4 items means hasMore=true
    const result = await getFeed(USER_ID, 3);
    expect(result.items).toHaveLength(3);
    expect(result.nextCursor).toBe('act-2');
  });
});
