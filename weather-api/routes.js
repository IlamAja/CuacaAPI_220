const express = require('express');
const router = express.Router();
const { getWeatherByCity } = require('./weatherData');
const auth = require('./auth');

// Middleware untuk logging IP
const getClientIp = (req) => {
  return req.ip || 
         req.headers['x-forwarded-for'] || 
         req.connection.remoteAddress || 
         'unknown';
};

// Public endpoint untuk check API status
router.get('/api-key-status', (req, res) => {
  const hasApiKey = !!process.env.OPENWEATHER_API_KEY;
  res.json({ 
    hasApiKey,
    message: hasApiKey ? 'API Key is set' : 'API Key is missing'
  });
});

// Weather endpoint dengan API key authentication + DEMO MODE
router.get('/weather', async (req, res) => {
  try {
    const apiKey = req.query.apiKey || req.headers['x-api-key'];
    const city = req.query.city || 'Jakarta';
    
    // DEMO MODE: Jika tidak ada API key, gunakan demo key
    let userInfo = { name: 'Demo User', id: 'demo_user', apiKey: 'demo_key' };
    let isDemoMode = false;
    
    if (!apiKey) {
      // Mode demo
      isDemoMode = true;
      console.log(`🌐 Demo mode request: ${city} from ${getClientIp(req)}`);
    } else if (apiKey !== 'demo_key') {
      // Validate API key untuk user registered
      const validation = await auth.validateApiKey(apiKey);
      if (!validation.valid) {
        return res.status(403).json({ 
          error: 'Invalid API key',
          message: 'The provided API key is invalid or expired'
        });
      }
      userInfo = validation.user;
    }
    
    // Get weather data
    const weatherData = await getWeatherByCity(city);
    
    // Log the access
    const ipAddress = getClientIp(req);
    await auth.logAccess(userInfo.id, apiKey || 'demo_key', '/api/weather', city, ipAddress);
    
    // Add user info to response
    weatherData.requestedBy = userInfo.name;
    weatherData.apiKeyValid = !isDemoMode;
    weatherData.demoMode = isDemoMode;
    if (isDemoMode) {
      weatherData.note = 'Demo mode - limited requests. Get API key for full access.';
    }
    
    res.json(weatherData);
    
  } catch (error) {
    console.error('❌ Weather API error:', error);
    res.status(500).json({ 
      error: error.message,
      details: 'Check if the city name is correct'
    });
  }
});

// Endpoint untuk mendapatkan API key baru
router.post('/request-api-key', async (req, res) => {
  try {
    const { name, email } = req.body;
    
    console.log('📨 API Key request for:', email);
    
    if (!name || !email) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Name and email are required'
      });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        error: 'Invalid email format',
        message: 'Please provide a valid email address'
      });
    }
    
    const result = await auth.createApiKey({ name, email });
    
    if (result.success) {
      console.log('✅ API Key created for:', email);
      res.json({
        success: true,
        message: 'API key created successfully',
        apiKey: result.apiKey,
        userId: result.userId,
        note: 'Save this API key securely. You will not be able to retrieve it again.'
      });
    } else {
      console.log('❌ API Key creation failed:', result.error);
      res.status(400).json({
        success: false,
        error: result.error,
        existingKey: result.existingKey
      });
    }
    
  } catch (error) {
    console.error('❌ Error in request-api-key:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Admin endpoints - SIMPLE AUTH
router.post('/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    console.log('🔐 Admin login attempt:', username);
    
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: 'Username and password required'
      });
    }
    
    const isValid = await auth.validateAdmin(username, password);
    
    if (isValid) {
      console.log('✅ Admin login successful:', username);
      res.json({
        success: true,
        message: 'Login successful',
        // Return simple token for session
        token: 'admin_authenticated'
      });
    } else {
      console.log('❌ Admin login failed:', username);
      res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }
    
  } catch (error) {
    console.error('❌ Admin login error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get all users (admin only) - NO TOKEN REQUIRED FOR NOW
router.get('/admin/users', async (req, res) => {
  try {
    console.log('👥 Admin requesting users list');
    
    // SIMPLE CHECK - In production, use proper authentication
    // For demo purposes, allow access without token
    // const token = req.headers['authorization'];
    // if (!token || !token.includes('admin')) {
    //   return res.status(401).json({ error: 'Unauthorized' });
    // }
    
    const users = await auth.getAllUsers();
    
    console.log(`📊 Returning ${users.length} users`);
    
    res.json({
      success: true,
      count: users.length,
      users: users,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Error getting users:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get access logs (admin only) - NO TOKEN REQUIRED FOR NOW
router.get('/admin/logs', async (req, res) => {
  try {
    console.log('📋 Admin requesting access logs');
    
    // SIMPLE CHECK
    // const token = req.headers['authorization'];
    // if (!token || !token.includes('admin')) {
    //   return res.status(401).json({ error: 'Unauthorized' });
    // }
    
    const limit = parseInt(req.query.limit) || 50;
    const logs = await auth.getAccessLogs(limit);
    
    console.log(`📈 Returning ${logs.length} logs`);
    
    res.json({
      success: true,
      count: logs.length,
      logs: logs,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Error getting logs:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Test endpoint
router.get('/test', (req, res) => {
  res.json({ 
    message: 'API is working!',
    version: '1.0.0',
    endpoints: [
      'GET /api/weather?city={name}',
      'POST /api/request-api-key',
      'POST /api/admin/login',
      'GET /api/admin/users',
      'GET /api/admin/logs',
      'GET /api/test'
    ]
  });
});

module.exports = router;