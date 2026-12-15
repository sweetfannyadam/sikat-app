import express from 'express';
import cors from 'cors';
import { authenticate } from './middlewares/auth.js';
import clientRoutes from './routes/clientRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import nextStepRoutes from './routes/nextStepRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import settingRoutes from './routes/settingRoutes.js';
import userRoutes from './routes/userRoutes.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'SIKAT Funding API berjalan.' });
});

app.get('/api/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

app.use('/api/clients', clientRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/next-steps', nextStepRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api', settingRoutes);
app.use('/api/users', userRoutes);

export default app;
