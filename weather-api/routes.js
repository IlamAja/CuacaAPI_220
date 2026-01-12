const express = require('express');
const router = express.Router();
const { getWeatherByCity } = require('./weatherData');

router.get('/weather', async (req, res) => {
  try {
    const city = req.query.city || 'Jakarta';
    const weatherData = await getWeatherByCity(city);
    res.json(weatherData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/api-key-status', (req, res) => {
  const hasApiKey = !!process.env.OPENWEATHER_API_KEY;
  res.json({ 
    hasApiKey,
    message: hasApiKey ? 'API Key is set' : 'API Key is missing'
  });
});

module.exports = router;