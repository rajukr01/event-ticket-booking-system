import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/auth';
import prisma from '../config/prisma';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    fullName: string;
    isAdmin: boolean;
  };
}

export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ detail: 'Authentication required' });
      return;
    }

    const payload = verifyToken(authHeader.slice(7));
    if (!payload) {
      res.status(401).json({ detail: 'Invalid or expired token' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || !user.isActive) {
      res.status(401).json({ detail: 'User not found or inactive' });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      isAdmin: user.isAdmin,
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user?.isAdmin) {
    res.status(403).json({ detail: 'Admin privileges required' });
    return;
  }
  next();
}
