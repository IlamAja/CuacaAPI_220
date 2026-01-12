const axios = require('axios');

async function getWeatherByCity(city) {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  
  if (!apiKey) {
    throw new Error('API Key is not configured');
  }

  const url = `https://api.openweathermap.org/data/2.5/weather`;
  
  try {
    const response = await axios.get(url, {
      params: {
        q: city,
        appid: apiKey,
        units: 'metric',
        lang: 'en'
      }
    });

    const data = response.data;
    
    return {
      city: data.name,
      country: data.sys.country,
      temperature: data.main.temp,
      feels_like: data.main.feels_like,
      humidity: data.main.humidity,
      pressure: data.main.pressure,
      weather: data.weather[0].main,
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      wind_speed: data.wind.speed,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    if (error.response) {
      throw new Error(`OpenWeatherMap API Error: ${error.response.data.message}`);
    }
    throw new Error(`Network Error: ${error.message}`);
  }
}

module.exports = { getWeatherByCity };