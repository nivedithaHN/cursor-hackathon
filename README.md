# TerminRadar

A minimal Next.js app that helps users find available appointment slots in Hamburg's public services using natural language processing and web scraping.

## Features

- **Natural Language Input**: Type requests like "anything open in Harburg next Tuesday before noon for passport"
- **Intent Parsing**: Uses OpenAI to extract structured intent (location, service, date range, time window)
- **Web Scraping**: Uses Playwright to navigate the Hamburg appointments website
- **Smart Analysis**: OpenAI analyzes scraped content to find available slots
- **Email Notifications**: Optional email subscription for slot availability updates

## Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Create environment file**:
   Create `.env.local` with:
   ```env
   # OpenAI Configuration
   OPENAI_API_KEY=your_openai_api_key_here
   OPENAI_MODEL=gpt-4o-mini

   # Playwright Configuration
   HEADLESS=false
   PLAYWRIGHT_TIMEOUT_MS=30000

   # Optional: Email Configuration
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_app_password
   ```

3. **Install Playwright browsers**:
   ```bash
   npx playwright install chromium
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

## Usage

1. Open the app in your browser
2. Enter a natural language request like:
   - "anything open in Harburg next Tuesday before noon for passport"
   - "passport appointment in Altona this week"
   - "registration service in Bergedorf morning hours"
3. Click "Check Availability"
4. View parsed intent and available slots
5. Optionally provide email for notifications

## Architecture

- **Frontend**: Next.js with TypeScript and Tailwind CSS
- **API Routes**: `/api/run` orchestrates the entire flow
- **Intent Parsing**: OpenAI GPT-4o-mini extracts structured data from natural language
- **Web Scraping**: Playwright navigates the Hamburg appointments website
- **Content Analysis**: OpenAI analyzes scraped content to find available slots

## API Response Format

```json
{
  "ok": true,
  "intent": {
    "locations": ["Harburg"],
    "service": "passport",
    "date_range": {"from": "2025-01-21", "to": "2025-01-21"},
    "time_window": {"from": "08:00", "to": "12:00"}
  },
  "decision": {
    "available": true,
    "summary": "2 slots on Tue before 12:00",
    "rationale": "Found available times 09:30, 10:15",
    "slots": [
      {"date": "2025-01-21", "time": "09:30"},
      {"date": "2025-01-21", "time": "10:15"}
    ],
    "alternatives": []
  }
}
```

## Ethical Considerations

- **Non-commercial prototype**: This is for demonstration purposes only
- **Respectful scraping**: Single request per query, no rapid retries
- **Read-only access**: Only extracts information, doesn't book appointments
- **Rate limiting**: Built-in delays and timeouts to avoid overwhelming the service

## Supported Services

- Passport (Reisepass)
- ID Card (Personalausweis)
- Registration (Anmeldung)
- Deregistration (Abmeldung)
- Marriage (Heirat)
- Birth (Geburt)
- Death (Tod)

## Supported Locations

- Harburg
- Altona
- Bergedorf
- Eimsbüttel
- Hamburg-Mitte
- Hamburg-Nord
- Wandsbek

## Development

- **Node.js runtime**: Required for Playwright compatibility
- **TypeScript**: Full type safety throughout the application
- **Error handling**: Comprehensive error handling with fallback mechanisms
- **Logging**: Detailed console logging for debugging

## License

This is a non-commercial prototype. Please be respectful of the Hamburg public service website.
