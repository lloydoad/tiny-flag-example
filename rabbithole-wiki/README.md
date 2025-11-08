# Wikipedia Rabbithole

A web application that simulates the experience of "rabbitholing" through Wikipedia articles by extracting and displaying the 6 most interesting pieces of information from any Wikipedia article.

## Features

- **Article Input**: Enter any Wikipedia article title or URL
- **Smart Extraction**: Automatically identifies the 6 most interesting sections from the article
- **Text Summarization**: Condenses content into digestible summaries
- **Clean UI**: Minimal, distraction-free interface
- **Responsive Design**: Works on desktop and mobile devices
- **Image Placeholders**: Ready for future image generation integration

## How to Use

1. Open `index.html` in a web browser
2. Enter a Wikipedia article title (e.g., "Quantum Physics", "Marie Curie", "Ancient Rome")
   - You can also paste a full Wikipedia URL
3. Click "Generate Panels" or press Enter
4. View the 6 generated panels with interesting information from the article

## How It Works

### Panel Selection Algorithm

The application uses a scoring system to identify the most interesting content:

1. **Introduction Panel**: Always includes a summary of the article introduction
2. **Section Scoring**: Ranks sections based on:
   - Presence of interesting keywords (history, discovery, theory, controversy, etc.)
   - Section importance (heading level)
   - Content length (substantial but not overwhelming)
3. **Content Extraction**: Pulls the most relevant paragraphs from top-scored sections
4. **Summarization**: Condenses text to ~250 characters per panel
5. **Diversity**: Ensures panels cover different aspects of the topic

### Text Summarization

Currently uses a simple extractive summarization approach:
- Selects the first 2-3 sentences that capture the main idea
- Limits to ~300 characters for readability
- Can be enhanced with AI-powered summarization in the future

## Project Structure

```
rabbithole-wiki/
├── index.html      # Main HTML structure
├── styles.css      # Styling and layout
├── app.js          # Wikipedia API integration and logic
└── README.md       # This file
```

## Future Enhancements

- [ ] AI-powered image generation for each panel
- [ ] Better summarization using LLM APIs
- [ ] Panel navigation and expansion
- [ ] Save/share favorite rabbitholes
- [ ] Link to related articles for deeper exploration
- [ ] Dark mode support

## Technical Details

- **No build tools required**: Pure HTML, CSS, and JavaScript
- **API**: Uses Wikipedia's REST API with CORS support
- **No server needed**: Runs entirely in the browser
- **No dependencies**: No external libraries required

## Browser Compatibility

Works in all modern browsers that support:
- ES6+ JavaScript
- Fetch API
- CSS Grid
- DOMParser

## Notes

- The application currently shows placeholders where images will be generated
- Image generation functionality will be added in a future update
- Some Wikipedia articles may not have enough distinct sections to generate 6 unique panels
