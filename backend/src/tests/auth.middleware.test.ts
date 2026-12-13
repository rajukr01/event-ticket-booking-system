
const mockPrisma: any = { user: { findUnique: jest.fn() } };

jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: mockPrisma,
}));

jest.mock('../utils/auth', () => ({
  verifyToken: jest.fn(),
}));

import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';
import { verifyToken } from '../utils/auth';

function responseMock() {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('authentication middleware', () => {
  beforeEach(() => jest.clearAllMocks());

  it('rejects requests without a bearer token', async () => {
    const req = { headers: {} } as AuthRequest;
    const res = responseMock();
    const next = jest.fn();

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects invalid or expired tokens', async () => {
    (verifyToken as jest.Mock).mockReturnValue(null);
    const req = { headers: { authorization: 'Bearer invalid' } } as AuthRequest;
    const res = responseMock();
    const next = jest.fn();

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('loads the active user from the database for a valid token', async () => {
    (verifyToken as jest.Mock).mockReturnValue({ userId: 9, isAdmin: false });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 9, email: 'customer@example.com', fullName: 'Customer',
      isAdmin: false, isActive: true,
    });
    const req = { headers: { authorization: 'Bearer valid' } } as AuthRequest;
    const res = responseMock();
    const next = jest.fn();

    await authenticate(req, res, next);

    expect(req.user).toEqual({
      id: 9, email: 'customer@example.com', fullName: 'Customer', isAdmin: false,
    });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('forbids a non-admin user from admin-only actions', () => {
    const req = { user: { id: 9, email: 'customer@example.com', fullName: 'Customer', isAdmin: false } } as AuthRequest;
    const res = responseMock();
    const next = jest.fn();

    requireAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
