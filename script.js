// API Configuration
// IMPORTANT: Get your FREE Gemini API key from: https://aistudio.google.com/app/apikey
// Replace 'YOUR_GEMINI_API_KEY' below with your actual API key
// Note: Make sure Gemini API is enabled in your Google Cloud project
const GEMINI_API_KEY = 'AIzaSyARLZTYWj6z_nuGPt3k4mQBWT12HAy7DPQ'; // Replace with your API key from https://aistudio.google.com/app/apikey

// DOM Elements
const destinationInput = document.getElementById('destinationInput');
const searchBtn = document.getElementById('searchBtn');
const errorMessage = document.getElementById('errorMessage');
const destinationInfo = document.getElementById('destinationInfo');
const weatherSection = document.getElementById('weatherSection');
const currencySection = document.getElementById('currencySection');
const recommendationsSection = document.getElementById('recommendationsSection');
const plannerSection = document.getElementById('plannerSection');
const qaSection = document.getElementById('qaSection');
const questionInput = document.getElementById('questionInput');
const askBtn = document.getElementById('askBtn');
const qaResponse = document.getElementById('qaResponse');
const generatePlanBtn = document.getElementById('generatePlanBtn');
const numDaysInput = document.getElementById('numDaysInput');
const saveTripBtn = document.getElementById('saveTripBtn');
const savedTrips = document.getElementById('savedTrips');
const nightModeToggle = document.getElementById('nightModeToggle');

let currentCountryData = null;
let currentDestination = null;

// Initialize - Load saved trips
document.addEventListener('DOMContentLoaded', () => {
    loadSavedTrips();
    
    // Search on button click
    searchBtn.addEventListener('click', handleSearch);
    
    // Search on Enter key
    destinationInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
    
    // Save trip button
    saveTripBtn.addEventListener('click', saveTrip);
    
    // Generate plan button
    generatePlanBtn.addEventListener('click', generateTravelPlan);
    
    // Q&A button
    askBtn.addEventListener('click', handleQuestion);
    
    // Q&A on Enter key
    questionInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleQuestion();
        }
    });
    
    // Night mode toggle
    nightModeToggle.addEventListener('click', toggleNightMode);
    
    // Load saved night mode preference
    const savedNightMode = localStorage.getItem('nightMode') === 'true';
    if (savedNightMode) {
        document.body.classList.add('night-mode');
    }
});

// Handle search
async function handleSearch() {
    const query = destinationInput.value.trim();
    
    if (!query) {
        showError('Please enter a destination name');
        return;
    }
    
    // Check if API key is configured
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY') {
        showError('⚠️ API Key Not Configured! Please open script.js and replace YOUR_GEMINI_API_KEY with your actual API key. Get a free key at: https://aistudio.google.com/app/apikey');
        return;
    }
    
    hideError();
    searchBtn.disabled = true;
    searchBtn.textContent = 'Searching...';
    
    try {
        // Use Gemini API to get all destination information
        const destinationData = await fetchDestinationDataFromGemini(query);
        
        if (destinationData) {
            currentCountryData = destinationData;
            currentDestination = query;
            displayCountryInfo(destinationData);
            
            // Show Q&A section after successful search
            qaSection.classList.remove('hidden');
            
            // Get AI recommendations
            await fetchRecommendationsFromGemini(query);
            
            // Get weather data
            await fetchWeatherFromGemini(query);
            
            // Get currency exchange rates
            if (destinationData.currencies) {
                const currencyCode = Object.keys(destinationData.currencies)[0];
                await fetchCurrencyFromGemini(currencyCode);
            }
        } else {
            showError('Destination not found. Please try again with a different name.');
        }
    } catch (error) {
        console.error('Error:', error);
        const errorMsg = error.message || 'An error occurred. Please try again.';
        
        // Provide helpful error messages
        if (errorMsg.includes('quota') || errorMsg.includes('Quota') || errorMsg.includes('QUOTA_EXCEEDED')) {
            showError('⚠️ API Quota Exceeded: You have reached the free tier limit (20 requests/day). Please wait 24 hours or upgrade your API plan. Visit https://ai.google.dev/gemini-api/docs/rate-limits for more information.');
        } else if (errorMsg.includes('API key') || errorMsg.includes('API_KEY_INVALID') || errorMsg.includes('INVALID_ARGUMENT')) {
            showError('⚠️ Invalid API Key! Please check your Gemini API key in script.js. Get a free key at: https://aistudio.google.com/app/apikey');
        } else if (errorMsg.includes('API request failed') || errorMsg.includes('Failed to fetch')) {
            showError('⚠️ Network Error: Could not reach Gemini API. Please check your internet connection and try again.');
        } else if (errorMsg.includes('parse') || errorMsg.includes('Invalid')) {
            showError('Unable to process the destination information. Please try a different destination name or check the browser console for details.');
        } else {
            showError('Error: ' + errorMsg);
        }
    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = 'Search';
    }
}

// Fetch destination data from Gemini API
async function fetchDestinationDataFromGemini(destination) {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY') {
        showError('Please configure Gemini API key');
        return null;
    }
    
    try {
        const prompt = `Provide information about ${destination} in JSON format with these exact fields:
{
  "name": "full name",
  "capital": "capital city name",
  "population": "population number",
  "region": "region/continent",
  "languages": "comma-separated languages",
  "currency": "currency code (like USD, EUR, INR)",
  "currencyName": "full currency name",
  "currencySymbol": "currency symbol",
  "timezone": "timezone",
  "flag": "emoji flag if country, or location emoji",
  "latitude": "latitude coordinate",
  "longitude": "longitude coordinate",
  "description": "brief description"
}
Return ONLY valid JSON, no other text.`;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }]
                })
            }
        );
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('HTTP Error:', response.status, errorData);
            if (errorData.error) {
                const errorMsg = errorData.error.message || 'API request failed';
                if (errorMsg.includes('API_KEY_INVALID') || errorMsg.includes('API key') || errorMsg.includes('INVALID_ARGUMENT')) {
                    throw new Error('Invalid API key. Please check your Gemini API key configuration.');
                }
                if (errorMsg.includes('quota') || errorMsg.includes('Quota') || errorMsg.includes('QUOTA_EXCEEDED')) {
                    throw new Error('⚠️ API Quota Exceeded: You have reached the free tier limit (20 requests/day). Please wait or upgrade your API plan. Visit https://ai.google.dev/gemini-api/docs/rate-limits for more information.');
                }
                throw new Error(errorMsg);
            }
            throw new Error(`API request failed: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        
        // Check for API errors (even if response.ok is true, API can return errors)
        if (data.error) {
            console.error('Gemini API Error:', data.error);
            const errorMsg = data.error.message || 'API request failed';
            if (errorMsg.includes('API_KEY_INVALID') || errorMsg.includes('API key') || errorMsg.includes('INVALID_ARGUMENT')) {
                throw new Error('Invalid API key. Please check your Gemini API key configuration.');
            }
            if (errorMsg.includes('quota') || errorMsg.includes('Quota') || errorMsg.includes('QUOTA_EXCEEDED')) {
                throw new Error('⚠️ API Quota Exceeded: You have reached the free tier limit (20 requests/day). Please wait or upgrade your API plan. Visit https://ai.google.dev/gemini-api/docs/rate-limits for more information.');
            }
            throw new Error(errorMsg);
        }
        
        // Check if response has candidates
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts) {
            console.error('Unexpected API response structure:', data);
            throw new Error('Invalid API response format');
        }
        
        const text = data.candidates[0].content.parts[0].text;
        
        // Extract JSON from response (remove markdown code blocks if present)
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            try {
                const jsonData = JSON.parse(jsonMatch[0]);
                
                // Convert to our expected format
                return {
                    name: { common: jsonData.name || destination },
                    capital: jsonData.capital ? [jsonData.capital] : null,
                    population: jsonData.population ? parseInt(String(jsonData.population).replace(/,/g, '')) || 0 : 0,
                    region: jsonData.region || 'Unknown',
                    languages: jsonData.languages ? Object.fromEntries(String(jsonData.languages).split(',').map(lang => [lang.trim(), lang.trim()])) : {},
                    currencies: jsonData.currency ? {
                        [jsonData.currency]: {
                            name: jsonData.currencyName || jsonData.currency,
                            symbol: jsonData.currencySymbol || jsonData.currency
                        }
                    } : null,
                    timezones: jsonData.timezone ? [jsonData.timezone] : [],
                    flag: jsonData.flag || '📍',
                    latlng: jsonData.latitude && jsonData.longitude ? [parseFloat(jsonData.latitude), parseFloat(jsonData.longitude)] : null,
                    description: jsonData.description || ''
                };
            } catch (parseError) {
                console.error('JSON Parse Error:', parseError, 'Text:', text);
                throw new Error('Failed to parse API response');
            }
        }
        
        console.error('No JSON found in response:', text);
        throw new Error('Invalid response format from API');
    } catch (error) {
        console.error('Error fetching destination data:', error);
        throw error;
    }
}

// Display country information
function displayCountryInfo(data) {
    document.getElementById('countryName').textContent = data.name.common;
    document.getElementById('countryFlag').textContent = data.flag || '📍';
    document.getElementById('capital').textContent = data.capital ? data.capital[0] : 'N/A';
    document.getElementById('population').textContent = formatNumber(data.population);
    document.getElementById('region').textContent = data.region || 'N/A';
    
    // Languages
    const languages = data.languages ? Object.values(data.languages).join(', ') : 'N/A';
    document.getElementById('languages').textContent = languages;
    
    // Currency
    if (data.currencies) {
        const currencyKey = Object.keys(data.currencies)[0];
        const currencyName = data.currencies[currencyKey].name;
        const currencySymbol = data.currencies[currencyKey].symbol;
        document.getElementById('currency').textContent = `${currencyName} (${currencySymbol}) - ${currencyKey}`;
    } else {
        document.getElementById('currency').textContent = 'N/A';
    }
    
    // Timezone
    document.getElementById('timezone').textContent = data.timezones ? data.timezones[0] : 'N/A';
    
    destinationInfo.classList.remove('hidden');
}

// Fetch weather data from Gemini API
async function fetchWeatherFromGemini(location) {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY') {
        weatherSection.classList.add('hidden');
        return;
    }
    
    try {
        const prompt = `Provide current weather and 7-day forecast for ${location}. Return JSON format:
{
  "city": "city name",
  "country": "country code",
  "temperature": "current temperature in Celsius",
  "feelsLike": "feels like temperature in Celsius",
  "description": "current weather description",
  "humidity": "humidity percentage",
  "windSpeed": "wind speed in m/s",
  "condition": "weather condition (Clear, Clouds, Rain, etc)",
  "forecast": [
    {"day": "Day 1", "date": "date string", "temp": "temperature in Celsius", "condition": "weather condition", "description": "brief description"},
    {"day": "Day 2", "date": "date string", "temp": "temperature in Celsius", "condition": "weather condition", "description": "brief description"},
    {"day": "Day 3", "date": "date string", "temp": "temperature in Celsius", "condition": "weather condition", "description": "brief description"},
    {"day": "Day 4", "date": "date string", "temp": "temperature in Celsius", "condition": "weather condition", "description": "brief description"},
    {"day": "Day 5", "date": "date string", "temp": "temperature in Celsius", "condition": "weather condition", "description": "brief description"},
    {"day": "Day 6", "date": "date string", "temp": "temperature in Celsius", "condition": "weather condition", "description": "brief description"},
    {"day": "Day 7", "date": "date string", "temp": "temperature in Celsius", "condition": "weather condition", "description": "brief description"}
  ]
}
Return ONLY valid JSON, no other text.`;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }]
                })
            }
        );
        
        if (!response.ok) {
            throw new Error('Weather data not available');
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message || 'Weather API request failed');
        }
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts) {
            throw new Error('Invalid API response format');
        }
        
        const text = data.candidates[0].content.parts[0].text;
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        
        if (jsonMatch) {
            try {
                const weatherData = JSON.parse(jsonMatch[0]);
                displayWeather(weatherData);
                weatherSection.classList.remove('hidden');
            } catch (parseError) {
                console.error('Weather JSON Parse Error:', parseError);
            }
        }
    } catch (error) {
        console.error('Error fetching weather:', error);
        weatherSection.classList.add('hidden');
    }
}

// Display weather information
function displayWeather(data) {
    document.getElementById('weatherCity').textContent = `${data.city || 'Unknown'}, ${data.country || ''}`;
    
    const weatherIcon = getWeatherIcon(data.condition || data.description);
    document.getElementById('weatherIcon').textContent = weatherIcon;
    
    document.getElementById('temperature').textContent = `${Math.round(parseFloat(data.temperature) || 0)}°C`;
    document.getElementById('weatherDescription').textContent = (data.description || 'N/A').toLowerCase();
    document.getElementById('feelsLike').textContent = `${Math.round(parseFloat(data.feelsLike) || 0)}°C`;
    document.getElementById('humidity').textContent = `${data.humidity || 'N/A'}%`;
    document.getElementById('windSpeed').textContent = `${data.windSpeed || 'N/A'} m/s`;
    
    // Display 7-day forecast
    if (data.forecast && Array.isArray(data.forecast)) {
        displayForecast(data.forecast);
    }
}

// Display 7-day forecast
function displayForecast(forecast) {
    const forecastList = document.getElementById('forecastList');
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    forecastList.innerHTML = forecast.slice(0, 7).map((day, index) => {
        const dayName = day.day || dayNames[new Date().getDay() + index] || `Day ${index + 1}`;
        const date = day.date || '';
        const temp = Math.round(parseFloat(day.temp) || 0);
        const condition = day.condition || day.description || 'Clear';
        const icon = getWeatherIcon(condition);
        
        return `
            <div class="forecast-item">
                <div class="forecast-day">${dayName}</div>
                ${date ? `<div class="forecast-date">${date}</div>` : ''}
                <div class="forecast-icon">${icon}</div>
                <div class="forecast-temp">${temp}°C</div>
                <div class="forecast-desc">${condition}</div>
            </div>
        `;
    }).join('');
}

// Get weather icon emoji
function getWeatherIcon(condition) {
    const cond = (condition || '').toLowerCase();
    if (cond.includes('clear') || cond.includes('sunny')) return '☀️';
    if (cond.includes('cloud')) return '☁️';
    if (cond.includes('rain')) return '🌧️';
    if (cond.includes('drizzle')) return '🌦️';
    if (cond.includes('thunder')) return '⛈️';
    if (cond.includes('snow')) return '❄️';
    if (cond.includes('mist') || cond.includes('fog')) return '🌫️';
    return '🌤️';
}

// Fetch currency exchange rates from Gemini API
async function fetchCurrencyFromGemini(currencyCode) {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY') {
        currencySection.classList.add('hidden');
        return;
    }
    
    try {
        const prompt = `What is the current exchange rate for 1 ${currencyCode} to INR (Indian Rupee)? 
Also provide the reverse rate (1 INR to ${currencyCode}).
Return JSON format:
{
  "currencyCode": "${currencyCode}",
  "currencyName": "full currency name",
  "currencySymbol": "currency symbol",
  "oneINRToCurrency": "rate for 1 INR to ${currencyCode}",
  "oneCurrencyToINR": "rate for 1 ${currencyCode} to INR"
}
Return ONLY valid JSON, no other text.`;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }]
                })
            }
        );
        
        if (!response.ok) {
            throw new Error('Currency rates not available');
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message || 'Currency API request failed');
        }
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts) {
            throw new Error('Invalid API response format');
        }
        
        const text = data.candidates[0].content.parts[0].text;
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        
        if (jsonMatch) {
            try {
                const currencyData = JSON.parse(jsonMatch[0]);
                displayCurrencyRates(currencyData);
                currencySection.classList.remove('hidden');
            } catch (parseError) {
                console.error('Currency JSON Parse Error:', parseError);
            }
        }
    } catch (error) {
        console.error('Error fetching currency rates:', error);
        currencySection.classList.add('hidden');
    }
}

// Display currency exchange rates (INR as base)
function displayCurrencyRates(currencyData) {
    const currencyName = currencyData.currencyName || currencyData.currencyCode;
    const currencySymbol = currencyData.currencySymbol || currencyData.currencyCode;
    
    document.getElementById('destCurrency').textContent = `${currencyName} (${currencySymbol}) - ${currencyData.currencyCode}`;
    document.getElementById('inrToDest').textContent = `${parseFloat(currencyData.oneINRToCurrency || 0).toFixed(4)} ${currencyData.currencyCode}`;
}

// Fetch AI recommendations from Gemini API
async function fetchRecommendationsFromGemini(location) {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY') {
        recommendationsSection.classList.add('hidden');
        return;
    }
    
    try {
        const prompt = `Provide travel recommendations for ${location} in JSON format:
{
  "recommendations": [
    {"title": "Must-visit attraction", "description": "Brief recommendation", "type": "Attraction/Food/Culture/etc"},
    {"title": "Local experience", "description": "Brief recommendation", "type": "Experience"},
    {"title": "Hidden gem", "description": "Brief recommendation", "type": "Place"},
    {"title": "Best time to visit", "description": "Brief recommendation", "type": "Tip"},
    {"title": "Local cuisine", "description": "Brief recommendation", "type": "Food"}
  ]
}
Return ONLY valid JSON, no other text. Include 4-5 diverse recommendations.`;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }]
                })
            }
        );
        
        if (!response.ok) {
            throw new Error('Recommendations not available');
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message || 'Recommendations API request failed');
        }
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts) {
            throw new Error('Invalid API response format');
        }
        
        const text = data.candidates[0].content.parts[0].text;
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        
        if (jsonMatch) {
            try {
                const recommendationsData = JSON.parse(jsonMatch[0]);
                displayRecommendations(recommendationsData);
                recommendationsSection.classList.remove('hidden');
            } catch (parseError) {
                console.error('Recommendations JSON Parse Error:', parseError);
            }
        }
    } catch (error) {
        console.error('Error fetching recommendations:', error);
        recommendationsSection.classList.add('hidden');
    }
}

// Display AI recommendations
function displayRecommendations(data) {
    const recommendationsContent = document.getElementById('recommendationsContent');
    
    if (!data.recommendations || !Array.isArray(data.recommendations)) {
        recommendationsSection.classList.add('hidden');
        return;
    }
    
    recommendationsContent.innerHTML = data.recommendations.map(rec => `
        <div class="recommendation-item">
            <h4>${rec.title || 'Recommendation'}</h4>
            <p>${rec.description || ''}</p>
            ${rec.type ? `<span class="recommendation-type">${rec.type}</span>` : ''}
        </div>
    `).join('');
}

// Handle question submission
async function handleQuestion() {
    const question = questionInput.value.trim();
    
    if (!question) {
        return;
    }
    
    if (!currentDestination) {
        showError('Please search for a destination first');
        return;
    }
    
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY') {
        showError('⚠️ API Key Not Configured! Please configure your Gemini API key.');
        return;
    }
    
    askBtn.disabled = true;
    askBtn.textContent = 'Asking...';
    qaResponse.classList.remove('hidden');
    const responseContent = qaResponse.querySelector('.qa-response-content');
    responseContent.innerHTML = '<p class="qa-loading">Thinking...</p>';
    
    try {
        const answer = await askQuestionToGemini(question, currentDestination);
        responseContent.innerHTML = `<div class="qa-answer">${answer}</div>`;
    } catch (error) {
        console.error('Error getting answer:', error);
        responseContent.innerHTML = '<p class="qa-error">Sorry, I could not process your question. Please try again.</p>';
    } finally {
        askBtn.disabled = false;
        askBtn.textContent = 'Ask';
        questionInput.value = '';
    }
}

// Ask question to Gemini API
async function askQuestionToGemini(question, destination) {
    try {
        const prompt = `User is asking about ${destination}: "${question}". Provide a helpful and concise answer. Keep the response clear and informative.`;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }]
                })
            }
        );
        
        if (!response.ok) {
            throw new Error('Question API request failed');
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message || 'Question API request failed');
        }
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts) {
            throw new Error('Invalid API response format');
        }
        
        const text = data.candidates[0].content.parts[0].text;
        return text.trim();
    } catch (error) {
        console.error('Error asking question:', error);
        throw error;
    }
}

// Generate itinerary using Gemini API
async function generateItineraryFromGemini(location, numDays) {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY') {
        throw new Error('API key not configured');
    }
    
    try {
        const prompt = `Create a ${numDays}-day travel itinerary for ${location} (capital city only, not other states/cities). Focus on popular tourist attractions that people love to visit: landmarks, monuments, museums, art galleries, parks, gardens, temples, churches, historical sites, palaces, markets, local cuisine spots, viewpoints, and cultural centers. For each place, provide estimated budget/expense in local currency. Return JSON format with day-by-day plans:
{
  "itinerary": [
    {
      "day": 1,
      "title": "Day 1 title",
      "places": [
        {"name": "Place name", "description": "Brief description", "type": "Landmark/Museum/Park/etc", "icon": "appropriate emoji", "budget": "estimated cost in local currency (e.g., '500 INR' or 'Free')"}
      ]
    }
  ]
}
Return ONLY valid JSON, no other text. Include ${numDays} days with 2-4 places per day for capital city attractions only. Include budget/expense for each place.`;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }]
                })
            }
        );
        
        if (!response.ok) {
            throw new Error('Itinerary generation failed');
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message || 'Itinerary API request failed');
        }
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts) {
            throw new Error('Invalid API response format');
        }
        
        const text = data.candidates[0].content.parts[0].text;
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        
        if (jsonMatch) {
            try {
                const itineraryData = JSON.parse(jsonMatch[0]);
                if (itineraryData.itinerary && Array.isArray(itineraryData.itinerary)) {
                    return itineraryData.itinerary;
                } else {
                    console.error('Invalid itinerary structure:', itineraryData);
                    throw new Error('Invalid itinerary format: missing itinerary array');
                }
            } catch (parseError) {
                console.error('JSON Parse Error:', parseError);
                console.error('Response text:', text);
                throw new Error('Failed to parse itinerary JSON: ' + parseError.message);
            }
        }
        
        console.error('No JSON found in response:', text);
        throw new Error('No valid JSON found in API response');
    } catch (error) {
        console.error('Error generating itinerary:', error);
        throw error;
    }
}

// Generate travel plan based on number of days using Gemini API
async function generateTravelPlan() {
    if (!currentCountryData) {
        showError('Please search for a destination first');
        return;
    }
    
    const numDays = parseInt(numDaysInput.value) || 3;
    
    if (numDays < 1 || numDays > 10) {
        showError('Please enter a number of days between 1 and 10');
        return;
    }
    
    const capital = currentCountryData.capital ? currentCountryData.capital[0] : currentCountryData.name.common;
    const countryName = currentCountryData.name.common;
    const location = `${capital}, ${countryName}`;
    
    document.getElementById('plannerLocation').textContent = location;
    document.getElementById('planDaysText').textContent = numDays;
    
    // Show loading state
    generatePlanBtn.disabled = true;
    generatePlanBtn.textContent = 'Generating Plan...';
    const dayPlanList = document.getElementById('dayPlanList');
    dayPlanList.innerHTML = '<p style="text-align: center; padding: 2rem;">Generating your travel itinerary...</p>';
    plannerSection.classList.remove('hidden');
    
    try {
        // Use Gemini API to generate itinerary
        const itinerary = await generateItineraryFromGemini(location, numDays);
        
        if (itinerary && itinerary.length > 0) {
            displayDayByDayPlan(itinerary);
        } else {
            dayPlanList.innerHTML = '<p style="text-align: center; padding: 2rem; color: #e74c3c;">Could not generate itinerary. Please try again.</p>';
        }
    } catch (error) {
        console.error('Error generating itinerary:', error);
        const errorMessage = error.message || 'Unknown error occurred';
        dayPlanList.innerHTML = `<p style="text-align: center; padding: 2rem; color: #e74c3c;">Error generating itinerary: ${errorMessage}<br><small>Please check the browser console for more details.</small></p>`;
    } finally {
        generatePlanBtn.disabled = false;
        generatePlanBtn.textContent = 'Generate Travel Plan';
        plannerSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

// Distribute places across days
function distributePlacesAcrossDays(places, numDays) {
    const dayPlans = [];
    const placesPerDay = Math.ceil(places.length / numDays);
    
    for (let day = 0; day < numDays; day++) {
        const startIdx = day * placesPerDay;
        const endIdx = Math.min(startIdx + placesPerDay, places.length);
        const dayPlaces = places.slice(startIdx, endIdx);
        
        if (dayPlaces.length > 0) {
            dayPlans.push({
                day: day + 1,
                places: dayPlaces
            });
        }
    }
    
    return dayPlans;
}

// Display day-by-day plan
function displayDayByDayPlan(dayPlans) {
    const dayPlanList = document.getElementById('dayPlanList');
    
    // Calculate total budget
    let totalBudget = 0;
    dayPlans.forEach(dayPlan => {
        if (dayPlan.places) {
            dayPlan.places.forEach(place => {
                if (place.budget) {
                    const budgetMatch = place.budget.match(/[\d.]+/);
                    if (budgetMatch && !place.budget.toLowerCase().includes('free')) {
                        totalBudget += parseFloat(budgetMatch[0]) || 0;
                    }
                }
            });
        }
    });
    
    dayPlanList.innerHTML = `
        <div class="budget-summary">
            <h3>💰 Estimated Total Budget: ${totalBudget > 0 ? totalBudget.toFixed(0) + ' (local currency)' : 'Varies'}</h3>
        </div>
        ${dayPlans.map(dayPlan => {
            const dayBudget = (dayPlan.places || []).reduce((sum, place) => {
                if (place.budget) {
                    const budgetMatch = place.budget.match(/[\d.]+/);
                    if (budgetMatch && !place.budget.toLowerCase().includes('free')) {
                        return sum + (parseFloat(budgetMatch[0]) || 0);
                    }
                }
                return sum;
            }, 0);
            
            return `
                <div class="day-card">
                    <div class="day-header">
                        <div class="day-number">${dayPlan.day}</div>
                        <div class="day-title">${dayPlan.title || `Day ${dayPlan.day}`}</div>
                        ${dayBudget > 0 ? `<div class="day-budget">💰 ${dayBudget.toFixed(0)}</div>` : ''}
                    </div>
                    <div class="day-places">
                        ${(dayPlan.places || []).map(place => `
                            <div class="place-item">
                                <h4>
                                    <span class="place-icon">${place.icon || '📍'}</span>
                                    ${place.name}
                                </h4>
                                <p>${place.description || ''}</p>
                                ${place.type ? `<p><strong>Type:</strong> ${place.type}</p>` : ''}
                                ${place.budget ? `<p class="place-budget"><strong>💰 Budget:</strong> ${place.budget}</p>` : ''}
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }).join('')}
    `;
}

// Get popular places/destinations for capital city only
function getPopularPlaces(countryName, capital) {
    // Popular destinations in capital cities only (not states/cities)
    const capitalDestinations = {
        'France': [ // Paris
            { name: 'Eiffel Tower', description: 'Iconic iron lattice tower', type: 'Landmark', icon: '🗼' },
            { name: 'Louvre Museum', description: 'World\'s largest art museum', type: 'Museum', icon: '🖼️' },
            { name: 'Notre-Dame Cathedral', description: 'Medieval Catholic cathedral', type: 'Religious Site', icon: '⛪' },
            { name: 'Arc de Triomphe', description: 'Monumental arch', type: 'Landmark', icon: '🏛️' }
        ],
        'Italy': [ // Rome
            { name: 'Colosseum', description: 'Ancient Roman amphitheatre', type: 'Historical Site', icon: '🏛️' },
            { name: 'Vatican City', description: 'Independent city-state', type: 'Religious Site', icon: '⛪' },
            { name: 'Trevi Fountain', description: 'Baroque fountain', type: 'Landmark', icon: '⛲' },
            { name: 'Pantheon', description: 'Ancient Roman temple', type: 'Historical Site', icon: '🏛️' }
        ],
        'Japan': [ // Tokyo
            { name: 'Tokyo Skytree', description: 'Tallest tower in Japan', type: 'Landmark', icon: '🗼' },
            { name: 'Shibuya Crossing', description: 'World\'s busiest intersection', type: 'Urban', icon: '🚦' },
            { name: 'Sensō-ji Temple', description: 'Ancient Buddhist temple', type: 'Religious Site', icon: '⛩️' },
            { name: 'Imperial Palace', description: 'Residence of the Emperor', type: 'Historical Site', icon: '🏰' }
        ],
        'United States': [ // Washington D.C.
            { name: 'White House', description: 'Presidential residence', type: 'Historical Site', icon: '🏛️' },
            { name: 'Lincoln Memorial', description: 'Memorial to Abraham Lincoln', type: 'Landmark', icon: '🗽' },
            { name: 'National Mall', description: 'Historic park area', type: 'Park', icon: '🌳' },
            { name: 'Capitol Building', description: 'US Capitol', type: 'Historical Site', icon: '🏛️' }
        ],
        'United Kingdom': [ // London
            { name: 'Big Ben', description: 'Historic clock tower', type: 'Landmark', icon: '🕐' },
            { name: 'Buckingham Palace', description: 'Royal residence', type: 'Historical Site', icon: '🏰' },
            { name: 'Tower Bridge', description: 'Victorian bridge over Thames', type: 'Landmark', icon: '🌉' },
            { name: 'Westminster Abbey', description: 'Historic church', type: 'Religious Site', icon: '⛪' }
        ],
        'Spain': [ // Madrid
            { name: 'Royal Palace of Madrid', description: 'Official residence of Spanish Royal Family', type: 'Historical Site', icon: '👑' },
            { name: 'Prado Museum', description: 'Major art museum', type: 'Museum', icon: '🖼️' },
            { name: 'Retiro Park', description: 'Large public park', type: 'Park', icon: '🌳' },
            { name: 'Plaza Mayor', description: 'Historic public square', type: 'Landmark', icon: '🏛️' }
        ],
        'India': [ // New Delhi
            { name: 'Red Fort', description: 'Historic fort', type: 'Historical Site', icon: '🏰' },
            { name: 'India Gate', description: 'War memorial', type: 'Landmark', icon: '🏛️' },
            { name: 'Lotus Temple', description: 'Baháʼí House of Worship', type: 'Religious Site', icon: '⛪' },
            { name: 'Humayun\'s Tomb', description: 'Mughal mausoleum', type: 'Historical Site', icon: '🏛️' }
        ]
    };
    
    // Return capital city destinations if available, otherwise generic ones
    if (capitalDestinations[countryName]) {
        return capitalDestinations[countryName];
    }
    
    // Generic popular destinations for any country
    return [
        { name: `${capital} City Center`, description: 'Explore the heart of the capital city', type: 'Urban', icon: '🏙️' },
        { name: 'National Museum', description: 'Learn about local history and culture', type: 'Museum', icon: '🏛️' },
        { name: 'Main Cathedral/Temple', description: 'Visit the primary religious site', type: 'Religious Site', icon: '⛪' },
        { name: 'Central Park', description: 'Relax in the main public park', type: 'Park', icon: '🌳' },
        { name: 'Local Markets', description: 'Experience authentic local culture', type: 'Market', icon: '🛍️' },
        { name: 'Historic Quarter', description: 'Walk through the old town area', type: 'Historical Site', icon: '🏘️' }
    ];
}

// Save trip to localStorage
function saveTrip() {
    if (!currentCountryData) return;
    
    const trip = {
        name: currentCountryData.name.common,
        flag: currentCountryData.flag,
        capital: currentCountryData.capital ? currentCountryData.capital[0] : 'N/A',
        region: currentCountryData.region,
        currency: currentCountryData.currencies ? Object.keys(currentCountryData.currencies)[0] : 'N/A',
        savedAt: new Date().toLocaleDateString()
    };
    
    let trips = JSON.parse(localStorage.getItem('savedTrips') || '[]');
    
    // Check if trip already exists
    if (!trips.some(t => t.name === trip.name)) {
        trips.push(trip);
        localStorage.setItem('savedTrips', JSON.stringify(trips));
        loadSavedTrips();
        alert(`${trip.name} has been saved to your trips!`);
    } else {
        alert(`${trip.name} is already in your saved trips!`);
    }
}

// Load and display saved trips
function loadSavedTrips() {
    const trips = JSON.parse(localStorage.getItem('savedTrips') || '[]');
    
    if (trips.length === 0) {
        savedTrips.innerHTML = '<p class="empty-state">No saved trips yet. Search for a destination and save it to your trips!</p>';
        return;
    }
    
    savedTrips.innerHTML = trips.map((trip, index) => `
        <div class="trip-card">
            <h4>
                ${trip.name}
                <span class="trip-flag">${trip.flag}</span>
            </h4>
            <p><strong>Capital:</strong> ${trip.capital}</p>
            <p><strong>Region:</strong> ${trip.region}</p>
            <p><strong>Currency:</strong> ${trip.currency}</p>
            <p><strong>Saved:</strong> ${trip.savedAt}</p>
            <button class="delete-btn" onclick="deleteTrip(${index})">Delete</button>
        </div>
    `).join('');
}

// Delete trip
window.deleteTrip = function(index) {
    let trips = JSON.parse(localStorage.getItem('savedTrips') || '[]');
    const tripName = trips[index].name;
    trips.splice(index, 1);
    localStorage.setItem('savedTrips', JSON.stringify(trips));
    loadSavedTrips();
    alert(`${tripName} has been removed from your trips.`);
}

// Helper functions
function formatNumber(num) {
    return new Intl.NumberFormat().format(num);
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
}

function hideError() {
    errorMessage.classList.remove('show');
}

// Toggle night mode
function toggleNightMode() {
    document.body.classList.toggle('night-mode');
    const isNightMode = document.body.classList.contains('night-mode');
    localStorage.setItem('nightMode', isNightMode);
}
