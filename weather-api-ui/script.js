document.addEventListener('DOMContentLoaded', function() {
    // Elements
    const cityInput = document.getElementById('cityInput');
    const getWeatherBtn = document.getElementById('getWeatherBtn');
    const getLocationBtn = document.getElementById('getLocationBtn');
    const apiStatus = document.getElementById('apiStatus');
    const weatherContent = document.getElementById('weatherContent');
    const detailsGrid = document.getElementById('detailsGrid');
    const currentTime = document.getElementById('currentTime');
    const lastUpdated = document.getElementById('lastUpdated');
    const refreshBtn = document.getElementById('refreshData');
    const loadingOverlay = document.getElementById('loadingOverlay');
    
    // Base URL
    const baseUrl = window.location.origin;
    
    // Initialize
    updateTime();
    setInterval(updateTime, 1000);
    checkApiStatus();
    
    // Event Listeners
    getWeatherBtn.addEventListener('click', () => getWeatherData(cityInput.value.trim()));
    getLocationBtn.addEventListener('click', getUserLocation);
    refreshBtn.addEventListener('click', () => getWeatherData(cityInput.value.trim()));
    
    cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            getWeatherData(cityInput.value.trim());
        }
    });
    
    // Popular cities chips
    document.querySelectorAll('.city-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const city = chip.getAttribute('data-city');
            cityInput.value = city;
            getWeatherData(city);
        });
    });
    
    // Update current time
    function updateTime() {
        const now = new Date();
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        };
        currentTime.textContent = now.toLocaleDateString('en-US', options);
    }
    
    // Check API status
    async function checkApiStatus() {
        try {
            const response = await fetch(`${baseUrl}/api/api-key-status`);
            const data = await response.json();
            
            let statusHtml, statusClass;
            if (data.hasApiKey) {
                statusHtml = `<span class="status-badge success">
                    <i class="fas fa-check-circle"></i> API Ready
                </span>`;
                statusClass = 'success';
                
                // Auto-fetch weather for default city
                setTimeout(() => getWeatherData('Jakarta'), 1000);
            } else {
                statusHtml = `<span class="status-badge error">
                    <i class="fas fa-exclamation-triangle"></i> API Key Missing
                </span>`;
                statusClass = 'error';
            }
            
            apiStatus.innerHTML = statusHtml;
            apiStatus.className = `status-badge ${statusClass}`;
        } catch (error) {
            apiStatus.innerHTML = `<span class="status-badge error">
                <i class="fas fa-exclamation-triangle"></i> Connection Error
            </span>`;
            console.error('API Status Check Error:', error);
        }
    }
    
    // Get user location
    function getUserLocation() {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser');
            return;
        }
        
        showLoading();
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    // Reverse geocoding - get city from coordinates
                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.coords.latitude}&lon=${position.coords.longitude}`
                    );
                    const data = await response.json();
                    const city = data.address.city || data.address.town || data.address.village;
                    
                    if (city) {
                        cityInput.value = city;
                        getWeatherData(city);
                    } else {
                        hideLoading();
                        alert('Could not determine city name from location');
                    }
                } catch (error) {
                    hideLoading();
                    alert('Error getting location: ' + error.message);
                }
            },
            (error) => {
                hideLoading();
                alert('Error getting location: ' + error.message);
            }
        );
    }
    
    // Get weather data

async function getWeatherData(city) {
    const apiKey = apiKeyInput.value.trim();
    
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    
    showLoading();
    
    try {
        let url = `/api/weather?city=${encodeURIComponent(city)}`;
        
        // Only add API key if user has one
        if (apiKey && apiKey !== 'demo_key') {
            url += `&apiKey=${encodeURIComponent(apiKey)}`;
        }
        
        console.log('Fetching from:', url); // Debug
        
        const response = await fetch(url);
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || `HTTP ${response.status}`);
        }
        
        const data = await response.json();
        updateWeatherDisplay(data, city);
        hideLoading();
        
    } catch (error) {
        hideLoading();
        
        // User-friendly error messages
        let errorMessage = error.message;
        
        if (error.message.includes('401')) {
            errorMessage = 'API key required. Please get an API key or use demo mode.';
        } else if (error.message.includes('403')) {
            errorMessage = 'Invalid API key. Please check your key or request a new one.';
        } else if (error.message.includes('404')) {
            errorMessage = 'City not found. Please check the city name.';
        } else if (error.message.includes('429')) {
            errorMessage = 'Too many requests. Please wait a moment before trying again.';
        }
        
        showError(errorMessage);
        console.error('Weather Fetch Error:', error);
    }
}
    
    // Update weather display
    function updateWeatherDisplay(data, city) {
        // Update last updated time
        lastUpdated.textContent = `Last updated: ${new Date().toLocaleTimeString()}`;
        
        // Show details grid
        detailsGrid.style.display = 'grid';
        
        // Update weather data
        document.getElementById('feelsLike').textContent = `${Math.round(data.feels_like)}°C`;
        document.getElementById('humidity').textContent = `${data.humidity}%`;
        document.getElementById('windSpeed').textContent = `${data.wind_speed} m/s`;
        document.getElementById('pressure').textContent = `${data.pressure} hPa`;
        
        // Get weather icon
        const iconCode = data.icon;
        const iconClass = getWeatherIconClass(iconCode);
        
        // Update main weather display
        weatherContent.innerHTML = `
            <div class="weather-data">
                <div class="weather-main">
                    <div class="location-info">
                        <h3>${data.city}</h3>
                        <div class="location-country">
                            <i class="fas fa-globe-americas"></i>
                            ${data.country}
                        </div>
                    </div>
                    
                    <div class="temperature-display">
                        <div class="temperature">${Math.round(data.temperature)}°C</div>
                        <div class="weather-condition">
                            <div class="weather-icon ${iconClass}">
                                <i class="${getWeatherIcon(iconCode)}"></i>
                            </div>
                            <span>${data.description}</span>
                        </div>
                    </div>
                </div>
                
                <div class="weather-extra">
                    <p><i class="fas fa-info-circle"></i> Weather: ${data.weather}</p>
                    <p><i class="fas fa-calendar-alt"></i> Retrieved: ${new Date(data.timestamp).toLocaleString()}</p>
                </div>
            </div>
        `;
        
        // Apply weather theme
        applyWeatherTheme(data.weather.toLowerCase());
        
        // Log success
        console.log('Weather data loaded for:', city);
    }
    
    // Get weather icon class
    function getWeatherIconClass(iconCode) {
        if (iconCode.includes('01')) return 'sunny';
        if (iconCode.includes('02') || iconCode.includes('03') || iconCode.includes('04')) return 'cloudy';
        if (iconCode.includes('09') || iconCode.includes('10')) return 'rainy';
        if (iconCode.includes('11')) return 'stormy';
        if (iconCode.includes('13')) return 'snowy';
        if (iconCode.includes('50')) return 'misty';
        return 'default';
    }
    
    // Get Font Awesome icon
    function getWeatherIcon(iconCode) {
        if (iconCode.includes('01d')) return 'fas fa-sun';
        if (iconCode.includes('01n')) return 'fas fa-moon';
        if (iconCode.includes('02')) return 'fas fa-cloud-sun';
        if (iconCode.includes('03') || iconCode.includes('04')) return 'fas fa-cloud';
        if (iconCode.includes('09') || iconCode.includes('10')) return 'fas fa-cloud-rain';
        if (iconCode.includes('11')) return 'fas fa-bolt';
        if (iconCode.includes('13')) return 'fas fa-snowflake';
        if (iconCode.includes('50')) return 'fas fa-smog';
        return 'fas fa-cloud-sun';
    }
    
    // Apply weather theme
    function applyWeatherTheme(weather) {
        // Remove existing themes
        document.body.classList.remove('sunny-theme', 'cloudy-theme', 'rainy-theme');
        
        // Add new theme based on weather
        if (weather.includes('clear') || weather.includes('sun')) {
            document.body.classList.add('sunny-theme');
        } else if (weather.includes('cloud')) {
            document.body.classList.add('cloudy-theme');
        } else if (weather.includes('rain') || weather.includes('drizzle') || weather.includes('storm')) {
            document.body.classList.add('rainy-theme');
        }
    }
    
    // Show error
    function showError(message) {
        weatherContent.innerHTML = `
            <div class="weather-placeholder">
                <i class="fas fa-exclamation-triangle" style="color: #f56565; font-size: 4rem;"></i>
                <h3>Error Loading Weather</h3>
                <p>${message}</p>
                <p style="margin-top: 15px; font-size: 0.9rem;">
                    <i class="fas fa-lightbulb"></i> Try checking your API key in the .env file
                </p>
            </div>
        `;
        detailsGrid.style.display = 'none';
    }
    
    // Loading functions
    function showLoading() {
        loadingOverlay.style.display = 'flex';
        getWeatherBtn.disabled = true;
        getWeatherBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
    }
    
    function hideLoading() {
        loadingOverlay.style.display = 'none';
        getWeatherBtn.disabled = false;
        getWeatherBtn.innerHTML = '<i class="fas fa-cloud-sun-rain"></i> Get Weather';
    }
    
    // Initial message
    console.log('WeatherFlow initialized successfully!');
});