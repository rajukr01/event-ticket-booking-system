import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { config } from './config';
import prisma from './config/prisma';
import { hashPassword } from './utils/auth';
import authRoutes from './routes/auth.routes';
import eventsRoutes from './routes/events.routes';
import bookingsRoutes from './routes/bookings.routes';

const app = express();

app.disable('x-powered-by');
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/bookings', bookingsRoutes);

app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'connected', version: '1.0.0' });
  } catch {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

// Centralized fallback for unexpected errors. Do not expose stack traces to clients.
app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled request error:', error);
  res.status(500).json({ detail: 'An unexpected server error occurred' });
});

async function bootstrap(): Promise<void> {
  const existingAdmin = await prisma.user.findUnique({
    where: { email: config.firstAdmin.email },
  });

  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: config.firstAdmin.email,
        hashedPassword: await hashPassword(config.firstAdmin.password),
        fullName: config.firstAdmin.name,
        isAdmin: true,
        isActive: true,
      },
    });
    console.log(`Bootstrap admin created: ${config.firstAdmin.email}`);
  }

  const server = app.listen(config.port, () => {
    console.log(`API running at http://localhost:${config.port}`);
    console.log(`Health check: http://localhost:${config.port}/health`);
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} received. Shutting down gracefully.`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  bootstrap().catch(async (error) => {
    console.error('Failed to start API:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
}

export default app;
