# ✈️ Travel Companion

A modern web application that helps you plan your perfect trip with AI-powered travel information, weather forecasts, currency exchange rates, and personalized itinerary generation.

## 🌟 Features

- **Destination Search**: Search for any country, state, or city to get detailed information including capital, population, region, languages, currency, and timezone
- **Weather Forecast**: Get current weather conditions and 7-day forecasts for your destination
- **Currency Exchange**: View real-time currency exchange rates (INR to destination currency)
- **AI Recommendations**: Receive personalized travel recommendations powered by Google Gemini AI
- **Travel Planner**: Generate customized day-by-day travel itineraries (1-10 days) with budget estimates
- **Q&A System**: Ask any questions about your destination and get AI-powered answers
- **Saved Trips**: Save your favorite destinations locally and access them anytime
- **Night Mode**: Toggle between light and dark themes for comfortable browsing

## 🚀 Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Safari, Edge)
- A Google Gemini API key (free tier available)

### API Setup

1. **Get a Gemini API Key**:
   - Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
   - Sign in with your Google account
   - Click "Create API Key" to generate a new key
   - Copy your API key

2. **Configure the API Key**:
   - Open `script.js` in a text editor
   - Find line 5 where `GEMINI_API_KEY` is defined:
   ```javascript
   const GEMINI_API_KEY = 'YOUR_GEMINI_API_KEY';
   ```
   - Replace `'YOUR_GEMINI_API_KEY'` with your actual API key:
   ```javascript
   const GEMINI_API_KEY = 'your-actual-api-key-here';
   ```

### Installation

1. Clone or download this repository
2. Open `index.html` in your web browser
3. That's it! No build process or dependencies required.

## 📖 Usage

### Searching for a Destination

1. Enter a country, state, or city name in the search box
2. Click "Search" or press Enter
3. View comprehensive destination information including:
   - Capital city
   - Population
   - Region/continent
   - Languages spoken
   - Currency information
   - Timezone

### Getting Weather Information

- Weather forecast is automatically displayed when you search for a destination
- View current conditions and 7-day forecast
- Information includes temperature, humidity, wind speed, and weather conditions

### Viewing Currency Exchange Rates

- Currency exchange rates are automatically shown after searching
- Base currency: Indian Rupee (INR)
- Shows conversion rate: 1 INR = X [Destination Currency]

### AI Recommendations

- After searching, AI-powered recommendations are displayed automatically
- Includes must-visit attractions, local experiences, hidden gems, and travel tips

### Generating Travel Itineraries

1. Search for a destination
2. Enter the number of days (1-10) for your trip
3. Click "Generate Travel Plan"
4. View a day-by-day itinerary with:
   - Places to visit each day
   - Descriptions and types of attractions
   - Budget estimates for each place
   - Total estimated budget

### Asking Questions

1. Search for a destination first
2. Type your question in the Q&A section
3. Click "Ask" or press Enter
4. Get AI-powered answers about the destination

### Saving Trips

1. Search for a destination
2. Click "Save to My Trips" button
3. View all saved trips in the "My Saved Trips" section
4. Delete saved trips by clicking the "Delete" button on any trip card

### Night Mode

- Click the moon/sun icon in the header to toggle night mode
- Your preference is saved automatically
- Night mode provides a darker theme for reduced eye strain

## 🛠️ Technologies Used

- **HTML5**: Structure and semantic markup
- **CSS3**: Styling with gradients, animations, and responsive design
- **JavaScript (ES6+)**: Application logic and API integration
- **Google Gemini AI API**: AI-powered content generation
  - Model: `gemini-2.5-flash`
  - Endpoint: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`
- **localStorage**: Client-side data persistence for saved trips and preferences

## 📁 Project Structure

```
travel-companion/
│
├── index.html          # Main HTML file
├── styles.css          # Stylesheet with responsive design and night mode
├── script.js           # JavaScript application logic
└── README.md           # This file
```

## 🎨 Features in Detail

### Responsive Design
- Mobile-friendly layout that adapts to different screen sizes
- Optimized for tablets and desktop computers
- Touch-friendly interface elements

### Error Handling
- Clear error messages for API issues
- Helpful guidance for API key configuration
- Graceful handling of network errors and quota limits

### Data Persistence
- Saved trips stored in browser localStorage
- Night mode preference persists across sessions
- No server required - everything runs client-side

## ⚠️ Important Notes

### API Limits
- Free tier: 20 requests/day (24-hour rolling window)
- If you exceed the quota, wait 24 hours or upgrade your API plan
- Visit [Gemini API Rate Limits](https://ai.google.dev/gemini-api/docs/rate-limits) for more information

### Security
- **Never commit your API key to version control**
- The API key is stored in the JavaScript file (client-side)
- For production use, consider using environment variables or a backend proxy

### Browser Compatibility
- Works best in modern browsers (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- Requires JavaScript enabled
- No external dependencies or frameworks required

## 🔧 Customization

### Changing Base Currency
The currency exchange section uses INR (Indian Rupee) as the base currency. To change this:

1. Update the currency section heading in `index.html` (line 128)
2. Modify the currency API prompt in `script.js` (line 427-428)
3. Update the display function in `script.js` (line 489-494)

### Styling
- All styles are in `styles.css`
- Primary color: `#0EA5E9` (Sky Blue)
- Modify CSS variables or color values to match your brand

### API Model
- Currently using `gemini-2.5-flash`
- To use a different model, update the API endpoint in `script.js`

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest new features
- Submit pull requests
- Improve documentation

## 📝 License

This project is open source and available for personal and educational use.

## 🙏 Acknowledgments

- Powered by [Google Gemini AI](https://ai.google.dev/gemini-api)
- Icons and emojis used for visual elements
- Designed with user experience in mind

## 📧 Support

If you encounter any issues:
1. Check that your API key is correctly configured
2. Verify you haven't exceeded API rate limits
3. Ensure JavaScript is enabled in your browser
4. Check the browser console for error messages

---

**Happy Travel Planning! ✈️🌍**
