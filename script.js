// DOM Elements
const form = document.getElementById('locationForm');
const locationInput = document.getElementById('locationInput');
const weatherCard = document.getElementById('weatherCard');
const loadingSpinner = document.getElementById('loadingSpinner');
const errorMessage = document.getElementById('errorMessage');
const themeToggle = document.getElementById('themeToggle');
const tempUnit = document.getElementById('tempUnit');

// Weather data elements
const locationName = document.getElementById('locationName').querySelector('span');
const currentDate = document.getElementById('currentDate');
const temperature = document.getElementById('temperature');
const condition = document.getElementById('condition');
const weatherIcon = document.getElementById('weatherIcon');
const humidity = document.getElementById('humidity');
const wind = document.getElementById('wind');
const visibility = document.getElementById('visibility');
const feelsLike = document.getElementById('feelsLike');
const pressure = document.getElementById('pressure');
const uvIndex = document.getElementById('uvIndex');

// State variables
let currentWeatherData = null;
let isCelsius = true;

// API Configuration
const API_KEY = '38a19b3b403447598ba53326252801';
const API_BASE_URL = 'https://api.weatherapi.com/v1/current.json';

// Theme Management
function initializeTheme() {
    const savedTheme = localStorage.getItem('weather-app-theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('weather-app-theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const icon = themeToggle.querySelector('i');
    icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

// Temperature Unit Conversion
function toggleTemperatureUnit() {
    if (!currentWeatherData) return;
    
    isCelsius = !isCelsius;
    updateTemperatureDisplay();
    tempUnit.textContent = isCelsius ? '°C' : '°F';
}

function updateTemperatureDisplay() {
    if (!currentWeatherData) return;
    
    const { current } = currentWeatherData;
    const temp = isCelsius ? current.temp_c : current.temp_f;
    const feels = isCelsius ? current.feelslike_c : current.feelslike_f;
    
    temperature.textContent = `${Math.round(temp)}°`;
    feelsLike.textContent = `${Math.round(feels)}°`;
}

// Utility Functions
function showElement(element) {
    element.classList.remove('hidden');
}

function hideElement(element) {
    element.classList.add('hidden');
}

function formatDate() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return now.toLocaleDateString('en-US', options);
}

function getWeatherIconUrl(iconCode) {
    return `https://cdn.weatherapi.com/weather/64x64/day/${iconCode}.png`;
}

// Weather API Functions
async function fetchWeatherData(location) {
    const url = `${API_BASE_URL}?key=${API_KEY}&q=${encodeURIComponent(location)}&aqi=yes`;
    
    try {
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching weather data:', error);
        throw error;
    }
}

function displayWeather(data) {
    currentWeatherData = data;
    const { location, current } = data;
    
    // Update location and date
    locationName.textContent = `${location.name}, ${location.country}`;
    currentDate.textContent = formatDate();
    
    // Update weather icon and condition
    weatherIcon.src = getWeatherIconUrl(current.condition.icon.split('/').pop().replace('.png', ''));
    weatherIcon.alt = current.condition.text;
    condition.textContent = current.condition.text;
    
    // Update temperature (respecting current unit preference)
    updateTemperatureDisplay();
    
    // Update weather details
    humidity.textContent = `${current.humidity}%`;
    wind.textContent = `${current.wind_kph} km/h`;
    visibility.textContent = `${current.vis_km} km`;
    pressure.textContent = `${current.pressure_mb} mb`;
    uvIndex.textContent = current.uv;
    
    // Show weather card
    hideElement(loadingSpinner);
    hideElement(errorMessage);
    showElement(weatherCard);
    
    // Add entrance animation
    weatherCard.style.animation = 'none';
    weatherCard.offsetHeight; // Trigger reflow
    weatherCard.style.animation = 'slideUp 0.5s ease';
}

function displayError(message) {
    hideElement(loadingSpinner);
    hideElement(weatherCard);
    
    const errorText = errorMessage.querySelector('p');
    errorText.textContent = message || 'Location not found. Please try again.';
    
    showElement(errorMessage);
    
    // Add shake animation
    errorMessage.style.animation = 'none';
    errorMessage.offsetHeight; // Trigger reflow
    errorMessage.style.animation = 'shake 0.5s ease';
}

// Event Handlers
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const location = locationInput.value.trim();
    if (!location) return;
    
    // Show loading state
    hideElement(weatherCard);
    hideElement(errorMessage);
    showElement(loadingSpinner);
    
    try {
        const weatherData = await fetchWeatherData(location);
        displayWeather(weatherData);
        
        // Clear input
        locationInput.value = '';
        
    } catch (error) {
        let errorMsg = 'Unable to fetch weather data. Please try again.';
        
        if (error.message.includes('400')) {
            errorMsg = 'Location not found. Please check the spelling and try again.';
        } else if (error.message.includes('401')) {
            errorMsg = 'API key error. Please contact support.';
        } else if (error.message.includes('403')) {
            errorMsg = 'API access denied. Please contact support.';
        } else if (!navigator.onLine) {
            errorMsg = 'No internet connection. Please check your connection and try again.';
        }
        
        displayError(errorMsg);
    }
}

// Geolocation Functions
function getCurrentLocationWeather() {
    if (!navigator.geolocation) {
        displayError('Geolocation is not supported by this browser.');
        return;
    }
    
    showElement(loadingSpinner);
    hideElement(errorMessage);
    hideElement(weatherCard);
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            const location = `${latitude},${longitude}`;
            
            try {
                const weatherData = await fetchWeatherData(location);
                displayWeather(weatherData);
            } catch (error) {
                displayError('Unable to fetch weather for your location.');
            }
        },
        (error) => {
            let errorMsg = 'Unable to get your location.';
            
            switch (error.code) {
                case error.PERMISSION_DENIED:
                    errorMsg = 'Location access denied. Please enter a city manually.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMsg = 'Location information unavailable. Please enter a city manually.';
                    break;
                case error.TIMEOUT:
                    errorMsg = 'Location request timed out. Please enter a city manually.';
                    break;
            }
            
            displayError(errorMsg);
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
        }
    );
}

// Keyboard shortcuts
function handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + K to focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        locationInput.focus();
    }
    
    // Ctrl/Cmd + D to toggle theme
    if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        toggleTheme();
    }
    
    // Ctrl/Cmd + L to get current location
    if ((e.ctrlKey || e.metaKey) && e.key === 'l') {
        e.preventDefault();
        getCurrentLocationWeather();
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    initializeTheme();
    
    // Focus on input when page loads
    locationInput.focus();
});

form.addEventListener('submit', handleFormSubmit);
themeToggle.addEventListener('click', toggleTheme);
tempUnit.addEventListener('click', toggleTemperatureUnit);
document.addEventListener('keydown', handleKeyboardShortcuts);

// Input enhancements
locationInput.addEventListener('input', (e) => {
    // Clear previous error when user starts typing
    if (!errorMessage.classList.contains('hidden')) {
        hideElement(errorMessage);
    }
});

// Add a subtle parallax effect to the container
document.addEventListener('mousemove', (e) => {
    const container = document.querySelector('.container');
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    
    const xPos = (clientX / innerWidth) - 0.5;
    const yPos = (clientY / innerHeight) - 0.5;
    
    container.style.transform = `perspective(1000px) rotateY(${xPos * 2}deg) rotateX(${yPos * 2}deg)`;
});

// Reset container transform when mouse leaves
document.addEventListener('mouseleave', () => {
    const container = document.querySelector('.container');
    container.style.transform = 'perspective(1000px) rotateY(0deg) rotateX(0deg)';
});

// Service Worker registration for offline support (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
                console.log('SW registered: ', registration);
            })
            .catch((registrationError) => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}