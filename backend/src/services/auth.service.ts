import prisma from '../config/prisma';
import { hashPassword, verifyPassword, signToken } from '../utils/auth';

export class AuthService {
  async register(email: string, password: string, fullName: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = fullName.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error('A valid email address is required');
    }
    if (typeof password !== 'string' || password.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }
    if (!normalizedName) throw new Error('Full name is required');

    try {
      const user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          hashedPassword: await hashPassword(password),
          fullName: normalizedName,
          isAdmin: false,
        },
      });

      return {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        isAdmin: user.isAdmin,
        isActive: user.isActive,
        createdAt: user.createdAt,
      };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new Error('Email already registered');
      }
      throw error;
    }
  }

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    // Keep the same response for unknown users and wrong passwords.
    if (!user || !(await verifyPassword(password, user.hashedPassword))) {
      throw new Error('Incorrect email or password');
    }
    if (!user.isActive) throw new Error('Account is inactive');

    const token = signToken({ userId: user.id, isAdmin: user.isAdmin });

    return {
      access_token: token,
      token_type: 'bearer',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        isAdmin: user.isAdmin,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    };
  }
}
