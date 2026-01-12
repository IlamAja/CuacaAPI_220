const fs = require('fs').promises;
const path = require('path');

// File paths - FIX ABSOLUTE PATHS
const API_KEYS_FILE = path.join(__dirname, 'api-keys.json');
const ACCESS_LOGS_FILE = path.join(__dirname, 'access-logs.json');
const ADMIN_CREDENTIALS_FILE = path.join(__dirname, 'admin-credentials.json');

console.log('📁 File paths initialized:');
console.log('API Keys:', API_KEYS_FILE);
console.log('Access Logs:', ACCESS_LOGS_FILE);
console.log('Admin Creds:', ADMIN_CREDENTIALS_FILE);

// Initialize files if they don't exist
async function initializeFiles() {
  try {
    // Check if api-keys.json exists
    try {
      await fs.access(API_KEYS_FILE);
      console.log('✅ api-keys.json exists');
    } catch {
      const initialData = {
        users: [],
        settings: {
          keyPrefix: 'weather_',
          keyLength: 20,
          totalUsers: 0
        }
      };
      await fs.writeFile(API_KEYS_FILE, JSON.stringify(initialData, null, 2));
      console.log('✅ Created api-keys.json');
    }
    
    // Check if access-logs.json exists
    try {
      await fs.access(ACCESS_LOGS_FILE);
      console.log('✅ access-logs.json exists');
    } catch {
      await fs.writeFile(ACCESS_LOGS_FILE, JSON.stringify([], null, 2));
      console.log('✅ Created access-logs.json');
    }
    
    // Check if admin-credentials.json exists
    try {
      await fs.access(ADMIN_CREDENTIALS_FILE);
      console.log('✅ admin-credentials.json exists');
    } catch {
      const adminData = {
        username: "admin",
        password: "admin123",
        email: "admin@weatherflow.com"
      };
      await fs.writeFile(ADMIN_CREDENTIALS_FILE, JSON.stringify(adminData, null, 2));
      console.log('✅ Created admin-credentials.json with default: admin/admin123');
    }
    
  } catch (error) {
    console.error('❌ Error initializing files:', error);
  }
}

// Call initialization
initializeFiles();

// Generate random API key
function generateApiKey() {
  const prefix = 'weather_';
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let key = prefix;
  for (let i = 0; i < 16; i++) {
    key += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return key;
}

// Check if API key is valid
async function validateApiKey(apiKey) {
  try {
    const data = await fs.readFile(API_KEYS_FILE, 'utf8');
    const apiKeys = JSON.parse(data);
    
    const user = apiKeys.users.find(user => user.apiKey === apiKey);
    return user ? { valid: true, user } : { valid: false };
  } catch (error) {
    console.error('❌ Error validating API key:', error);
    return { valid: false };
  }
}

// Log API access
async function logAccess(userId, apiKey, endpoint, city, ipAddress) {
  try {
    const data = await fs.readFile(ACCESS_LOGS_FILE, 'utf8');
    const logs = JSON.parse(data);
    
    const newLog = {
      timestamp: new Date().toISOString(),
      userId,
      apiKey: apiKey || 'demo_key',
      endpoint,
      city: city || 'unknown',
      ipAddress: ipAddress || 'unknown',
      userAgent: 'weather-app'
    };
    
    logs.push(newLog);
    
    // Keep only last 1000 logs
    if (logs.length > 1000) {
      logs.splice(0, logs.length - 1000);
    }
    
    await fs.writeFile(ACCESS_LOGS_FILE, JSON.stringify(logs, null, 2));
    
    // Update user's last access time and count (if not demo)
    if (userId !== 'demo_user') {
      try {
        const apiKeysData = await fs.readFile(API_KEYS_FILE, 'utf8');
        const apiKeys = JSON.parse(apiKeysData);
        
        const userIndex = apiKeys.users.findIndex(user => user.id === userId);
        if (userIndex !== -1) {
          apiKeys.users[userIndex].lastAccess = new Date().toISOString();
          apiKeys.users[userIndex].accessCount = (apiKeys.users[userIndex].accessCount || 0) + 1;
          
          await fs.writeFile(API_KEYS_FILE, JSON.stringify(apiKeys, null, 2));
        }
      } catch (updateError) {
        console.error('Error updating user access:', updateError);
      }
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error logging access:', error);
    return false;
  }
}

// Create new API key for user
async function createApiKey(userData) {
  try {
    console.log('🔑 Creating API key for:', userData.email);
    
    const data = await fs.readFile(API_KEYS_FILE, 'utf8');
    const apiKeys = JSON.parse(data);
    
    // Check if email already exists
    const existingUser = apiKeys.users.find(user => user.email.toLowerCase() === userData.email.toLowerCase());
    if (existingUser) {
      console.log('⚠️ Email already registered:', userData.email);
      return { 
        success: false, 
        error: 'Email already registered',
        existingKey: existingUser.apiKey 
      };
    }
    
    const newUser = {
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: userData.name,
      email: userData.email,
      apiKey: generateApiKey(),
      createdAt: new Date().toISOString(),
      lastAccess: null,
      accessCount: 0,
      status: 'active'
    };
    
    apiKeys.users.push(newUser);
    apiKeys.settings.totalUsers = apiKeys.users.length;
    
    await fs.writeFile(API_KEYS_FILE, JSON.stringify(apiKeys, null, 2));
    
    console.log('✅ API key created for:', userData.email);
    
    return {
      success: true,
      apiKey: newUser.apiKey,
      userId: newUser.id,
      user: newUser
    };
  } catch (error) {
    console.error('❌ Error creating API key:', error);
    return { success: false, error: error.message };
  }
}

// Get all users (for admin) - SIMPLIFIED
async function getAllUsers() {
  try {
    console.log('📋 Getting all users...');
    
    const data = await fs.readFile(API_KEYS_FILE, 'utf8');
    const apiKeys = JSON.parse(data);
    
    console.log(`✅ Found ${apiKeys.users.length} users`);
    
    // Return users sorted by creation date (newest first)
    return apiKeys.users.sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );
  } catch (error) {
    console.error('❌ Error getting users:', error);
    return [];
  }
}

// Get access logs (for admin)
async function getAccessLogs(limit = 50) {
  try {
    console.log('📊 Getting access logs...');
    
    const data = await fs.readFile(ACCESS_LOGS_FILE, 'utf8');
    const logs = JSON.parse(data);
    
    console.log(`✅ Found ${logs.length} total logs, returning ${limit} latest`);
    
    return logs.slice(-limit).reverse(); // Return latest logs first
  } catch (error) {
    console.error('❌ Error getting access logs:', error);
    return [];
  }
}

// Validate admin credentials - SIMPLIFIED
async function validateAdmin(username, password) {
  try {
    console.log('🔐 Validating admin:', username);
    
    const data = await fs.readFile(ADMIN_CREDENTIALS_FILE, 'utf8');
    const credentials = JSON.parse(data);
    
    // Trim and compare
    const isValid = username.trim() === credentials.username.trim() && 
                   password === credentials.password;
    
    console.log(`✅ Admin validation: ${isValid ? 'SUCCESS' : 'FAILED'}`);
    
    return isValid;
    
  } catch (error) {
    console.error('❌ Error validating admin:', error);
    
    // If file doesn't exist, create default
    if (error.code === 'ENOENT') {
      console.log('📝 Creating default admin credentials...');
      
      const defaultAdmin = {
        username: "admin",
        password: "admin123",
        email: "admin@weatherflow.com"
      };
      
      await fs.writeFile(ADMIN_CREDENTIALS_FILE, JSON.stringify(defaultAdmin, null, 2));
      
      return username === "admin" && password === "admin123";
    }
    
    return false;
  }
}

module.exports = {
  validateApiKey,
  logAccess,
  createApiKey,
  getAllUsers,
  getAccessLogs,
  validateAdmin,
  generateApiKey
};