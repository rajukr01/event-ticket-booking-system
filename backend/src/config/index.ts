import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET || '';

if (isProduction && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters in production');
}

export const config = {
  port: Number.parseInt(process.env.PORT || '8000', 10),
  jwtSecret: jwtSecret || 'local-development-only-secret-change-before-deploy-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  firstAdmin: {
    email: (process.env.FIRST_ADMIN_EMAIL || 'admin@example.com').trim().toLowerCase(),
    password: process.env.FIRST_ADMIN_PASSWORD || 'Admin@12345',
    name: process.env.FIRST_ADMIN_NAME || 'System Admin',
  },
};
