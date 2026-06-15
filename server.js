const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const compression = require('compression');
const morgan = require('morgan');
const Sentry = require('@sentry/node');
const { nodeProfilingIntegration } = require('@sentry/profiling-node');

const connectDB = require('./config/db');
const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');

// Load environment variables
dotenv.config();

// Critical Validation
if (!process.env.JWT_SECRET || !process.env.RAZORPAY_SECRET || !process.env.RAZORPAY_KEY_ID) {
  logger.error('FATAL ERROR: JWT_SECRET, RAZORPAY_SECRET, or RAZORPAY_KEY_ID is missing in environment variables.');
  process.exit(1);
}

// Connect to MongoDB
// Connect to MongoDB connection is resolved before listening

const app = express();

// --- Sentry Init ---
Sentry.init({
  dsn: process.env.SENTRY_DSN || '',
  integrations: [
    nodeProfilingIntegration(),
  ],
  tracesSampleRate: 1.0,
  profilesSampleRate: 1.0,
});
// Sentry Handlers removed due to deprecation

// --- Security Middleware ---
// 1. HTTP Headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// 2. CORS specific origins
const allowedOrigins = process.env.NODE_ENV === 'production' 
  ? ['https://saravanavel-crackers.com'] 
  : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002', 'http://localhost:3003'];

if (process.env.FRONTEND_URL && !allowedOrigins.includes(process.env.FRONTEND_URL)) {
  allowedOrigins.push(process.env.FRONTEND_URL);
}

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

// 2.5 Compression
app.use(compression());

// 3. Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: process.env.NODE_ENV === 'development' ? 5000 : 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again after 15 minutes'
});
app.use('/api', limiter);

// 4. Body Parser
app.use(express.json({ limit: '50mb' })); // Limit body payload
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 5. Data Sanitization against NoSQL Query Injection
app.use(mongoSanitize());

// 6. Data Sanitization against XSS
// Removed xss-clean due to severe performance & OOM issues with large base64 images

// 7. Prevent Parameter Pollution
app.use(hpp());

// --- Logging ---
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

// --- Server Check Route ---
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok', 
    uptime: process.uptime() 
  });
});

app.get('/', (req, res) => res.redirect('/health'));

// --- Import & Mount Routes ---
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const couponRoutes = require('./routes/couponRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const adminRoutes = require('./routes/adminRoutes');
const exportRoutes = require('./routes/exportRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/coupons', couponRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/webhooks', webhookRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/admin/export', exportRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/notifications', notificationRoutes);

// --- 404 Route Error Handler ---
app.use('/api', (req, res, next) => {
  const error = new Error(`API Route Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
});

// Serve frontend static files
const path = require('path');
app.use(express.static(path.join(__dirname, 'public')));

app.get('/admin*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Sentry Error Handler
// app.use(Sentry.Handlers.errorHandler());

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
  try {
    // const Product = require('./models/Product');
    // const count = await Product.countDocuments();
    // if (count === 0) {
    //   console.log('[SERVER] DB is empty, running auto-seed...');
    //   const seedProducts = require('./scripts/seedProducts');
    //   await seedProducts();
    // }
  } catch (err) {
    console.error('Auto-seed failed:', err);
  }

  const server = require('http').createServer(app);
  const { initSocket } = require('./utils/socket');
  initSocket(server);

  server.listen(PORT, () => {
    logger.info(`[SERVER] SARAVANAVEL CRACKERS Backend running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    
    // Initialize Google Sheets Sync Cron Job
    try {
      const initGoogleSheetsCron = require('./services/googleSheetsCron');
      initGoogleSheetsCron();
    } catch (err) {
      logger.error('Failed to initialize Google Sheets Sync:', err.message);
    }
  });
});
