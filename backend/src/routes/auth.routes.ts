import { Router, Request, Response } from 'express';
import { AuthService } from '../services/auth.service';

const router = Router();
const authService = new AuthService();

router.post('/register', async (req: Request, res: Response) => {
  try {
    const email = req.body.email;
    const password = req.body.password;
    const fullName = req.body.full_name ?? req.body.fullName;

    if (!email || !password || !fullName) {
      res.status(400).json({ detail: 'email, password and full_name are required' });
      return;
    }

    const user = await authService.register(email, password, fullName);
    res.status(201).json(user);
  } catch (err: any) {
    const status = err.message === 'Email already registered' ? 409 : 400;
    res.status(status).json({ detail: err.message || 'Registration failed' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ detail: 'email and password are required' });
      return;
    }

    const result = await authService.login(email, password);
    res.json(result);
  } catch (err: any) {
    res.status(401).json({ detail: err.message || 'Login failed' });
  }
});

export default router;
