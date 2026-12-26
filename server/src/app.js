import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { getDbStatus } from './config/db.js';
import { ApiError } from './utils/ApiError.js';
import { errorHandler } from './middlewares/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import habitRoutes from './routes/habit.routes.js';
import monthTargetRoutes from './routes/monthTarget.routes.js';
import monthRoutes from './routes/month.routes.js';
import monthlyGoalRoutes from './routes/monthlyGoal.routes.js';
import logRoutes from './routes/log.routes.js';
import todayRoutes from './routes/today.routes.js';
import urgeRoutes from './routes/urge.routes.js';
import yearRoutes from './routes/year.routes.js';
import revisionRoutes from './routes/revision.routes.js';
import exportRoutes from './routes/export.routes.js';

const app = express();

if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(helmet());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.ALLOWED_ORIGINS.includes(origin)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, 'FORBIDDEN', 'Origin not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '100kb' }));

app.use('/api/auth', authRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/months', monthTargetRoutes);
app.use('/api/months', monthRoutes);
app.use('/api/goals', monthlyGoalRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/today', todayRoutes);
app.use('/api/urges', urgeRoutes);
app.use('/api/year', yearRoutes);
app.use('/api/revisions', revisionRoutes);
app.use('/api/export', exportRoutes);

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    db: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.use((_req, _res, next) => {
  next(new ApiError(404, 'NOT_FOUND', 'Route not found'));
});

app.use(errorHandler);

export default app;
