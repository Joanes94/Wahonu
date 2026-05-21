require('dotenv').config();
const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const cors       = require('cors');
const rateLimit  = require('express-rate-limit');
const helmet     = require('helmet');
const compression = require('compression');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { initSocket } = require('./config/socket');

const app    = express();
const server = http.createServer(app);
const PORT   = process.env.PORT || 5000;

// ── Socket.IO ──────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', methods:['GET','POST'], credentials:true },
  pingTimeout: 60000,
});
initSocket(io);

// Partager io avec les controllers qui envoient des notifications
const orderCtrl  = require('./controllers/orderController');
const adminCtrl  = require('./controllers/adminController');
const msgCtrl    = require('./controllers/messageController');
if (orderCtrl.setIo) orderCtrl.setIo(io);
if (adminCtrl.setIo) adminCtrl.setIo(io);
if (msgCtrl.setIo)   msgCtrl.setIo(io);

// ── SÉCURITÉ & PERF ────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());

// ── CORS ───────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

app.use(express.json({ limit:'10mb' }));
app.use(express.urlencoded({ extended:true, limit:'10mb' }));

// ── RATE LIMITING ──────────────────────────────────────────────────────────
app.use('/api', rateLimit({ windowMs:15*60*1000, max:300, message:{ success:false, message:'Trop de requêtes.' } }));
app.use('/api/auth/login',           rateLimit({ windowMs:15*60*1000, max:10 }));
app.use('/api/auth/register',        rateLimit({ windowMs:15*60*1000, max:10 }));
app.use('/api/auth/forgot-password', rateLimit({ windowMs:15*60*1000, max:5  }));

// ── HEALTH CHECK ───────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status:'OK', app:'Wahonù API', version:'4.0.0', timestamp:new Date().toISOString() }));

// ── ROUTES ─────────────────────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/authRoutes'));
app.use('/api/shops',         require('./routes/shopRoutes'));
app.use('/api/products',      require('./routes/productRoutes'));
app.use('/api/orders',        require('./routes/orderRoutes'));
app.use('/api/messages',      require('./routes/messageRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/admin',         require('./routes/adminRoutes'));

// ── 404 + ERROR HANDLER ────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── DÉMARRAGE ──────────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n🚀 Wahonù API v4 — http://localhost:${PORT}`);
  console.log(`🔌 Socket.IO actif`);
  console.log(`🛡️  Helmet & Compression actifs`);
  console.log(`📋 Env : ${process.env.NODE_ENV || 'development'}\n`);
});

module.exports = { app, server, io };
