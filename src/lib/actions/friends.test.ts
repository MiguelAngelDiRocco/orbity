import { describe, it, expect, vi, beforeEach } from 'vitest';

const {
  mockFRFindFirst,
  mockFRFindUnique,
  mockFRCreate,
  mockFRDelete,
  mockFRDeleteMany,
  mockFRUpdate,
  mockFRUpsert,
  mockFRCount,
  mockFRFindMany,
  mockFriendshipFindFirst,
  mockFriendshipFindUnique,
  mockFriendshipFindMany,
  mockFriendshipCreate,
  mockFriendshipDelete,
  mockFriendshipDeleteMany,
  mockTransaction,
} = vi.hoisted(() => ({
  mockFRFindFirst: vi.fn(),
  mockFRFindUnique: vi.fn(),
  mockFRCreate: vi.fn(),
  mockFRDelete: vi.fn(),
  mockFRDeleteMany: vi.fn(),
  mockFRUpdate: vi.fn(),
  mockFRUpsert: vi.fn(),
  mockFRCount: vi.fn(),
  mockFRFindMany: vi.fn(),
  mockFriendshipFindFirst: vi.fn(),
  mockFriendshipFindUnique: vi.fn(),
  mockFriendshipFindMany: vi.fn(),
  mockFriendshipCreate: vi.fn(),
  mockFriendshipDelete: vi.fn(),
  mockFriendshipDeleteMany: vi.fn(),
  mockTransaction: vi.fn(),
}));

vi.mock('@/lib/db', () => ({
  db: {
    friendRequest: {
      findFirst: mockFRFindFirst,
      findUnique: mockFRFindUnique,
      findMany: mockFRFindMany,
      create: mockFRCreate,
      delete: mockFRDelete,
      deleteMany: mockFRDeleteMany,
      update: mockFRUpdate,
      upsert: mockFRUpsert,
      count: mockFRCount,
    },
    friendship: {
      findFirst: mockFriendshipFindFirst,
      findUnique: mockFriendshipFindUnique,
      findMany: mockFriendshipFindMany,
      create: mockFriendshipCreate,
      delete: mockFriendshipDelete,
      deleteMany: mockFriendshipDeleteMany,
    },
    $transaction: mockTransaction,
  },
}));

import {
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  cancelFriendRequest,
  removeFriend,
  getFriendshipStatus,
  getPendingRequestCount,
} from './friends';

const USER_A = 'user-a';
const USER_B = 'user-b';

beforeEach(() => {
  vi.clearAllMocks();
  mockTransaction.mockImplementation((arr: unknown[]) => Promise.resolve(arr));
});

describe('sendFriendRequest', () => {
  it('throws if sending to self', async () => {
    await expect(sendFriendRequest(USER_A, USER_A)).rejects.toThrow('yourself');
  });

  it('creates PENDING request when no prior relationship', async () => {
    mockFRFindFirst.mockResolvedValueOnce(null);
    mockFriendshipFindFirst.mockResolvedValueOnce(null);
    mockFRCreate.mockResolvedValueOnce({ id: 'fr-1', status: 'PENDING' });

    const result = await sendFriendRequest(USER_A, USER_B);
    expect(result.status).toBe('PENDING');
    expect(mockFRCreate).toHaveBeenCalledWith({
      data: { senderId: USER_A, receiverId: USER_B, status: 'PENDING' },
    });
  });

  it('throws if request is already pending', async () => {
    mockFRFindFirst.mockResolvedValueOnce({ status: 'PENDING' });
    await expect(sendFriendRequest(USER_A, USER_B)).rejects.toThrow('pending');
  });

  it('throws if already friends', async () => {
    mockFRFindFirst.mockResolvedValueOnce(null);
    mockFriendshipFindFirst.mockResolvedValueOnce({ id: 'f-1' });
    await expect(sendFriendRequest(USER_A, USER_B)).rejects.toThrow('Already friends');
  });
});

describe('acceptFriendRequest', () => {
  it('throws if request not found or not receiver', async () => {
    mockFRFindUnique.mockResolvedValueOnce(null);
    await expect(acceptFriendRequest(USER_B, 'fr-1')).rejects.toThrow('Invalid');
  });

  it('creates friendship and updates request status', async () => {
    mockFRFindUnique.mockResolvedValueOnce({
      id: 'fr-1',
      senderId: USER_A,
      receiverId: USER_B,
      status: 'PENDING',
    });
    mockTransaction.mockResolvedValueOnce([]);

    await acceptFriendRequest(USER_B, 'fr-1');
    expect(mockTransaction).toHaveBeenCalledOnce();
  });
});

describe('rejectFriendRequest', () => {
  it('deletes pending request', async () => {
    mockFRFindUnique.mockResolvedValueOnce({
      id: 'fr-1',
      senderId: USER_A,
      receiverId: USER_B,
      status: 'PENDING',
    });
    mockFRDelete.mockResolvedValueOnce({});

    await rejectFriendRequest(USER_B, 'fr-1');
    expect(mockFRDelete).toHaveBeenCalledWith({ where: { id: 'fr-1' } });
  });
});

describe('cancelFriendRequest', () => {
  it('allows sender to cancel their pending request', async () => {
    mockFRFindUnique.mockResolvedValueOnce({
      id: 'fr-1',
      senderId: USER_A,
      receiverId: USER_B,
      status: 'PENDING',
    });
    mockFRDelete.mockResolvedValueOnce({});

    await cancelFriendRequest(USER_A, 'fr-1');
    expect(mockFRDelete).toHaveBeenCalledOnce();
  });

  it('throws if not the sender', async () => {
    mockFRFindUnique.mockResolvedValueOnce({
      id: 'fr-1',
      senderId: USER_A,
      receiverId: USER_B,
      status: 'PENDING',
    });
    await expect(cancelFriendRequest(USER_B, 'fr-1')).rejects.toThrow('Invalid');
  });
});

describe('removeFriend', () => {
  it('deletes friendship and request', async () => {
    mockFriendshipFindUnique.mockResolvedValueOnce({ id: 'f-1', userAId: USER_A, userBId: USER_B });

    await removeFriend(USER_A, 'f-1');
    expect(mockTransaction).toHaveBeenCalledOnce();
  });
});

describe('getFriendshipStatus', () => {
  it('returns FRIENDS when friendship exists', async () => {
    mockFriendshipFindFirst.mockResolvedValueOnce({ id: 'f-1' });
    expect(await getFriendshipStatus(USER_A, USER_B)).toBe('FRIENDS');
  });

  it('returns PENDING_SENT when user sent request', async () => {
    mockFriendshipFindFirst.mockResolvedValueOnce(null);
    mockFRFindFirst.mockResolvedValueOnce({ senderId: USER_A, status: 'PENDING' });
    expect(await getFriendshipStatus(USER_A, USER_B)).toBe('PENDING_SENT');
  });

  it('returns PENDING_RECEIVED when user received request', async () => {
    mockFriendshipFindFirst.mockResolvedValueOnce(null);
    mockFRFindFirst.mockResolvedValueOnce({ senderId: USER_B, status: 'PENDING' });
    expect(await getFriendshipStatus(USER_A, USER_B)).toBe('PENDING_RECEIVED');
  });

  it('returns NONE when no relationship', async () => {
    mockFriendshipFindFirst.mockResolvedValueOnce(null);
    mockFRFindFirst.mockResolvedValueOnce(null);
    mockFRFindFirst.mockResolvedValueOnce(null); // blocked check
    expect(await getFriendshipStatus(USER_A, USER_B)).toBe('NONE');
  });
});

describe('getPendingRequestCount', () => {
  it('returns count of incoming pending requests', async () => {
    mockFRCount.mockResolvedValueOnce(3);
    expect(await getPendingRequestCount(USER_A)).toBe(3);
  });
});
