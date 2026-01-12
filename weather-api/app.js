const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key']
}));

app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.originalUrl;
  const ip = req.ip || req.connection.remoteAddress;
  
  console.log(`[${timestamp}] ${method} ${url} from ${ip}`);
  
  // Log API key if present
  const apiKey = req.headers['x-api-key'] || req.query.apiKey;
  if (apiKey) {
    console.log(`   API Key: ${apiKey.substring(0, 10)}...`);
  }
  
  next();
});

// Serve static files dari weather-api-ui
const uiPath = path.join(__dirname, '../weather-api-ui');
console.log('📁 Serving UI from:', uiPath);

// Serve static files
app.use(express.static(uiPath));

// Serve additional admin files
app.use('/admin-style.css', express.static(path.join(uiPath, 'admin-style.css')));
app.use('/admin.js', express.static(path.join(uiPath, 'admin.js')));

// Import dan gunakan routes
const weatherRoutes = require('./routes');
app.use('/api', weatherRoutes);

// Route untuk root
app.get('/', (req, res) => {
  res.sendFile(path.join(uiPath, 'index.html'));
});

// Route untuk admin
app.get('/admin.html', (req, res) => {
  res.sendFile(path.join(uiPath, 'admin.html'));
});

// Route untuk get-api-key
app.get('/get-api-key.html', (req, res) => {
  res.sendFile(path.join(uiPath, 'get-api-key.html'));
});

// Handle 404 untuk API
app.use('/api/*', (req, res) => {
  console.log(`❌ 404: ${req.originalUrl}`);
  res.status(404).json({ 
    error: 'API endpoint not found',
    availableEndpoints: [
      'GET /api/weather?city={name}',
      'GET /api/api-key-status',
      'POST /api/request-api-key',
      'POST /api/admin/login',
      'GET /api/admin/users',
      'GET /api/admin/logs',
      'GET /api/test'
    ]
  });
});

// Handle 404 untuk lainnya
app.use((req, res) => {
  console.log(`❌ 404 Page not found: ${req.originalUrl}`);
  res.status(404).sendFile(path.join(uiPath, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

app.listen(port, () => {
  console.log('='.repeat(60));
  console.log(`🚀 WeatherFlow Server v2.0`);
  console.log(`📍 http://localhost:${port}`);
  console.log(`📁 UI: ${uiPath}`);
  console.log(`🔑 OpenWeatherMap API: ${process.env.OPENWEATHER_API_KEY ? '✅ CONFIGURED' : '❌ NOT SET'}`);
  console.log('='.repeat(60));
  console.log('\n📡 API ENDPOINTS:');
  console.log(`👉 ${'http://localhost:' + port}/ - Main Dashboard`);
  console.log(`👉 ${'http://localhost:' + port}/admin.html - Admin Dashboard`);
  console.log(`👉 ${'http://localhost:' + port}/get-api-key.html - Get API Key`);
  console.log(`👉 ${'http://localhost:' + port}/api/weather?city=Jakarta - Weather API`);
  console.log(`👉 ${'http://localhost:' + port}/api/admin/users - List Users (Admin)`);
  console.log(`👉 ${'http://localhost:' + port}/api/test - Test API`);
  console.log('\n🔐 ADMIN LOGIN: admin / admin123');
  console.log('='.repeat(60));
  console.log('\n⚠️  Debug mode: ON');
  console.log('📝 All requests will be logged to console');
  console.log('='.repeat(60));
});