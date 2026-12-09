const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { publicJobRouter, adminJobRouter } = require('./routes/jobRoutes');
const mcqRoutes = require('./routes/mcqRoutes');
const screeningRoutes = require('./routes/screeningRoutes');

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

// Serve uploaded candidate resumes
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Mount public routes
app.use('/api', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/jobs', publicJobRouter);
app.use('/api/screening', screeningRoutes);

// Admin routes
app.use('/api/admin', adminRoutes);
app.use('/api/admin/jobs', adminJobRouter);
app.use('/api/admin', mcqRoutes);

// 404 handler for unknown routes
app.use((req, res, next) => {
  const err = new Error(`Route not found: ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
});

// Centralized error-handling middleware
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

module.exports = app;