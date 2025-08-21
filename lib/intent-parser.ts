import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ParsedIntent {
  locations: string[];
  service: string;
  date_range: { from: string; to: string };
  time_window: { from: string; to: string };
}

export async function parseIntent(requestText: string): Promise<ParsedIntent> {
  const prompt = `
Parse this appointment request into structured JSON. Use Europe/Berlin timezone and ISO dates (YYYY-MM-DD), 24-hour times (HH:MM).

Request: "${requestText}"

Rules:
- locations: array of Hamburg districts (default: ["Harburg"])
- service: passport, id_card, registration, deregistration, marriage, birth, death (default: "passport")
- date_range: ISO dates, handle relative dates like "next Tuesday" (default: today to today)
- time_window: 24-hour times, handle relative times like "before noon" = "08:00" to "12:00" (default: "08:00" to "18:00")

Return only valid JSON:
`;

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a precise JSON parser. Return only valid JSON, no explanations.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0,
      max_tokens: 200,
    });

    const response = completion.choices[0]?.message?.content;
    if (!response) {
      throw new Error('No response from OpenAI');
    }

    // Clean the response and parse JSON
    const jsonStr = response.trim().replace(/```json\n?|\n?```/g, '');
    const parsed = JSON.parse(jsonStr);

    // Validate and provide defaults
    return {
      locations: Array.isArray(parsed.locations) ? parsed.locations : ['Harburg'],
      service: parsed.service || 'passport',
      date_range: {
        from: parsed.date_range?.from || new Date().toISOString().split('T')[0],
        to: parsed.date_range?.to || new Date().toISOString().split('T')[0]
      },
      time_window: {
        from: parsed.time_window?.from || '08:00',
        to: parsed.time_window?.to || '18:00'
      }
    };

  } catch (error) {
    console.error('OpenAI intent parsing error:', error);
    
    // Fallback to basic parsing
    return parseIntentFallback(requestText);
  }
}

function parseIntentFallback(requestText: string): ParsedIntent {
  const lowerText = requestText.toLowerCase();
  
  // Extract location
  let locations = ['Harburg'];
  if (lowerText.includes('harburg')) locations = ['Harburg'];
  else if (lowerText.includes('altona')) locations = ['Altona'];
  else if (lowerText.includes('bergedorf')) locations = ['Bergedorf'];
  else if (lowerText.includes('eimsbüttel')) locations = ['Eimsbüttel'];
  else if (lowerText.includes('hamburg-mitte')) locations = ['Hamburg-Mitte'];
  else if (lowerText.includes('hamburg-nord')) locations = ['Hamburg-Nord'];
  else if (lowerText.includes('wandsbek')) locations = ['Wandsbek'];

  // Extract service
  let service = 'passport';
  if (lowerText.includes('passport') || lowerText.includes('reisepass')) service = 'passport';
  else if (lowerText.includes('id card') || lowerText.includes('personalausweis')) service = 'id_card';
  else if (lowerText.includes('registration') || lowerText.includes('anmeldung')) service = 'registration';
  else if (lowerText.includes('deregistration') || lowerText.includes('abmeldung')) service = 'deregistration';
  else if (lowerText.includes('marriage') || lowerText.includes('heirat')) service = 'marriage';
  else if (lowerText.includes('birth') || lowerText.includes('geburt')) service = 'birth';
  else if (lowerText.includes('death') || lowerText.includes('tod')) service = 'death';

  // Extract time window
  let timeWindow = { from: '08:00', to: '18:00' };
  if (lowerText.includes('before noon') || lowerText.includes('vor mittag')) {
    timeWindow = { from: '08:00', to: '12:00' };
  } else if (lowerText.includes('afternoon') || lowerText.includes('nachmittag')) {
    timeWindow = { from: '12:00', to: '18:00' };
  } else if (lowerText.includes('morning') || lowerText.includes('vormittag')) {
    timeWindow = { from: '08:00', to: '12:00' };
  } else if (lowerText.includes('evening') || lowerText.includes('abend')) {
    timeWindow = { from: '17:00', to: '20:00' };
  }

  // Simple date parsing (default to today)
  const today = new Date().toISOString().split('T')[0];
  const dateRange = { from: today, to: today };

  return {
    locations,
    service,
    date_range: dateRange,
    time_window: timeWindow
  };
} 