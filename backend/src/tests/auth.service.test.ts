const mockPrisma: any = {
  user: { create: jest.fn(), findUnique: jest.fn() },
};

jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: mockPrisma,
}));

jest.mock('../utils/auth', () => ({
  hashPassword: jest.fn(async (value: string) => `hashed:${value}`),
  verifyPassword: jest.fn(async (plain: string, hashed: string) => hashed === `hashed:${plain}`),
  signToken: jest.fn(() => 'test.jwt.token'),
}));

import { AuthService } from '../services/auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService();
  });

  it('normalizes email and creates a non-admin user with a password hash', async () => {
    mockPrisma.user.create.mockImplementation(async ({ data }: { data: any }) => ({
      id: 1, ...data, isActive: true, createdAt: new Date(),
    }));

    const user = await service.register(' USER@EXAMPLE.COM ', 'Password123', ' Raju ');

    expect(mockPrisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'user@example.com',
        hashedPassword: 'hashed:Password123',
        fullName: 'Raju',
        isAdmin: false,
      }),
    });
    expect(user.email).toBe('user@example.com');
  });

  it('rejects invalid email and short passwords before database access', async () => {
    await expect(service.register('not-an-email', 'Password123', 'User')).rejects.toThrow('valid email');
    await expect(service.register('user@example.com', 'short', 'User')).rejects.toThrow('8 characters');
    expect(mockPrisma.user.create).not.toHaveBeenCalled();
  });

  it('rejects duplicate email with a clear message', async () => {
    mockPrisma.user.create.mockRejectedValue({ code: 'P2002' });
    await expect(service.register('user@example.com', 'Password123', 'User')).rejects.toThrow('Email already registered');
  });

  it('returns a JWT and normalized user data for valid credentials', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 2, email: 'user@example.com', hashedPassword: 'hashed:Password123',
      fullName: 'Test User', isAdmin: false, isActive: true, createdAt: new Date(),
    });

    const result = await service.login('USER@EXAMPLE.COM', 'Password123');

    expect(result.access_token).toBe('test.jwt.token');
    expect(result.user.email).toBe('user@example.com');
  });

  it('rejects incorrect credentials and inactive accounts', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login('user@example.com', 'bad')).rejects.toThrow('Incorrect email or password');

    mockPrisma.user.findUnique.mockResolvedValue({
      id: 2, email: 'user@example.com', hashedPassword: 'hashed:Password123',
      fullName: 'Test User', isAdmin: false, isActive: false,
    });
    await expect(service.login('user@example.com', 'Password123')).rejects.toThrow('Account is inactive');
  });
});
