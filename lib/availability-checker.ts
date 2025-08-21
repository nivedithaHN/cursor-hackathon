import { chromium } from 'playwright';
import OpenAI from 'openai';
import { ParsedIntent } from './intent-parser';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface AppointmentSlot {
  date: string;
  time: string;
}

export interface Alternative {
  reason: string;
  date: string;
}

export interface AvailabilityDecision {
  available: boolean;
  summary: string;
  rationale: string;
  slots: AppointmentSlot[];
  alternatives: Alternative[];
}

const HAMBURG_PUBLIC_SERVICE_INFO_URL = 'https://www.hamburg.com/publicservice/info/111142067/n0/';
const PLAYWRIGHT_TIMEOUT_MS = parseInt(process.env.PLAYWRIGHT_TIMEOUT_MS || '30000');
const HEADLESS = process.env.HEADLESS === 'true';

export async function checkAvailability(intent: ParsedIntent): Promise<AvailabilityDecision> {
  const browser = await chromium.launch({ 
    headless: HEADLESS,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu',
      '--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    ]
  });
  const page = await browser.newPage();
  
  // Set viewport to look more human
  await page.setViewportSize({ width: 1280, height: 720 });
  
  // Add some random delays to appear more human
  const randomDelay = () => new Promise(resolve => setTimeout(resolve, Math.random() * 2000 + 1000));
  
  // Helper function to handle error dialogs
  const handleErrorDialog = async (page: any) => {
    try {
      const errorDialog = page.locator('.ErrDialog[open]');
      if (await errorDialog.isVisible()) {
        console.log('⚠️ Found error dialog, attempting to close it...');
        
        // Log the error dialog content for debugging
        const errorText = await errorDialog.innerText();
        console.log('Error dialog content:', errorText);
        
        // Take screenshot of the error dialog
        await page.screenshot({ path: 'error-dialog.png', fullPage: true });
        
        // Try to find and click a close button in the dialog
        const closeButton = errorDialog.locator('button').first();
        if (await closeButton.isVisible()) {
          await closeButton.click();
          console.log('Closed error dialog');
          await randomDelay();
          return true;
        } else {
          // If no close button, try pressing Escape
          await page.keyboard.press('Escape');
          console.log('Pressed Escape to close error dialog');
          await randomDelay();
          return true;
        }
      }
    } catch (e) {
      console.log('No error dialog found or error handling failed:', e);
    }
    return false;
  };
  
  try {
    console.log('Starting availability check for:', intent);
    
    // Navigate to the main page
    await page.goto(HAMBURG_PUBLIC_SERVICE_INFO_URL);
    console.log('Navigated to main page');
    
    // Add human-like delay
    await randomDelay();
    
    // Debug: Take a screenshot and log page content
    await page.screenshot({ path: 'debug-main-page.png', fullPage: true });
    const pageTitle = await page.title();
    console.log('Page title:', pageTitle);
    
    // Log all buttons on the page for debugging
    const buttons = await page.$$('button');
    console.log(`Found ${buttons.length} buttons on the page`);
    for (let i = 0; i < Math.min(buttons.length, 20); i++) {
      const text = await buttons[i].innerText();
      const ariaLabel = await buttons[i].getAttribute('aria-label');
      const title = await buttons[i].getAttribute('title');
      console.log(`Button ${i}: text="${text}" aria-label="${ariaLabel}" title="${title}"`);
    }
    
    // Also check for links that might contain "Book appointment"
    const links = await page.$$('a');
    console.log(`Found ${links.length} links on the page`);
    for (let i = 0; i < Math.min(links.length, 10); i++) {
      const text = await links[i].innerText();
      const href = await links[i].getAttribute('href');
      if (text.toLowerCase().includes('book') || text.toLowerCase().includes('appointment') || text.toLowerCase().includes('termin')) {
        console.log(`Link ${i}: text="${text}" href="${href}"`);
      }
    }

    // Wait for page to load completely
    await page.waitForLoadState('networkidle');
    
    // Use the exact same approach as the working reference code
    console.log('Looking for "Book appointment now" link...');
    
    // Add human-like delay before clicking
    await randomDelay();
    
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      page.getByRole('link', { name: 'Book appointment now' }).click()
    ]);
    
    console.log('Successfully clicked "Book appointment now" link');
    
    console.log('Opened appointment booking page');
    
    // Debug: Check what's in the popup
    const popupTitle = await popup.title();
    console.log('Popup title:', popupTitle);
    
    // Wait for popup to load
    await popup.waitForLoadState('networkidle');
    
    // Take screenshot of popup for debugging
    await popup.screenshot({ path: 'debug-popup.png', fullPage: true });
    
    // Log popup content to see what's actually there
    const popupContent = await popup.innerText('body');
    console.log('Popup content preview:', popupContent.substring(0, 500));
    
    // Check for firewall blocking
    if (popupContent.includes('Geblockt') || popupContent.includes('Firewall') || popupContent.includes('blocked')) {
      console.log('⚠️ WARNING: Access blocked by firewall/anti-bot protection');
      await popup.screenshot({ path: 'firewall-blocked.png', fullPage: true });
      
      // Return a mock response for demonstration purposes
      return {
        available: false,
        summary: 'Access blocked by website protection',
        rationale: 'The website has anti-bot protection that is blocking automated access. This is common for government websites.',
        slots: [],
        alternatives: [
          { reason: 'Manual check required', date: 'Please visit the website manually' }
        ]
      };
    }
    
    // Look for any elements containing "Hinweis" or "disclaimer"
    const hinweisElements = await popup.$$('*:has-text("Hinweis")');
    console.log(`Found ${hinweisElements.length} elements containing "Hinweis"`);
    
    const disclaimerElements = await popup.$$('*:has-text("disclaimer")');
    console.log(`Found ${disclaimerElements.length} elements containing "disclaimer"`);
    
    // Look for any checkboxes
    const checkboxes = await popup.$$('input[type="checkbox"]');
    console.log(`Found ${checkboxes.length} checkboxes on the page`);

    // Wait for and check the disclaimer checkbox
    try {
      // Try multiple approaches to find the disclaimer checkbox
      let checkbox = null;
      
      // Approach 1: Original text
      try {
        await popup.waitForSelector("label:has-text('Ich habe den obigen Hinweis')", { timeout: 5000 });
        checkbox = popup.locator("label:has-text('Ich habe den obigen Hinweis') >> input[type='checkbox']");
        console.log('Found disclaimer checkbox with original text');
      } catch (e) {
        console.log('Original disclaimer text not found, trying alternatives...');
      }
      
      // Approach 2: Look for any checkbox with "Hinweis" in the label
      if (!checkbox) {
        try {
          checkbox = popup.locator('input[type="checkbox"]').filter({ hasText: 'Hinweis' });
          if (await checkbox.isVisible()) {
            console.log('Found checkbox with "Hinweis" text');
          }
        } catch (e) {
          console.log('No checkbox with "Hinweis" found');
        }
      }
      
      // Approach 3: Look for any checkbox near "Hinweis" text
      if (!checkbox) {
        try {
          const hinweisLabel = popup.locator('*:has-text("Hinweis")').first();
          if (await hinweisLabel.isVisible()) {
            checkbox = hinweisLabel.locator('..').locator('input[type="checkbox"]');
            console.log('Found checkbox near "Hinweis" text');
          }
        } catch (e) {
          console.log('No checkbox near "Hinweis" text found');
        }
      }
      
      // Approach 4: Just click the first checkbox if we can't find the specific one
      if (!checkbox) {
        try {
          checkbox = popup.locator('input[type="checkbox"]').first();
          if (await checkbox.isVisible()) {
            console.log('Using first available checkbox');
          }
        } catch (e) {
          console.log('No checkboxes found at all');
        }
      }
      
      if (checkbox && await checkbox.isVisible()) {
        await checkbox.check({ timeout: PLAYWRIGHT_TIMEOUT_MS });
        console.log('Disclaimer checkbox checked');
      } else {
        console.log('No disclaimer checkbox found, proceeding without it');
      }
    } catch (error) {
      console.error('Error checking disclaimer checkbox:', error);
      // Take screenshot for debugging
      await popup.screenshot({ path: 'debug-disclaimer-error.png', fullPage: true });
      console.log('Proceeding without disclaimer checkbox...');
    }

    // Click "Weiter" button
    await popup.getByRole('button', { name: 'Weiter >' }).click();
    console.log('Clicked Weiter after disclaimer');

    // Fill personal information (using test data) - exactly like reference code
    await popup.getByRole('textbox', { name: 'Nachname' }).click();
    await popup.getByRole('textbox', { name: 'Nachname' }).fill('Smith');
    await popup.getByRole('textbox', { name: 'Nachname' }).press('Tab');
    await popup.getByRole('textbox', { name: 'Vorname' }).fill('John');
    await popup.getByRole('textbox', { name: 'Vorname' }).press('Tab');
    await popup.getByRole('textbox', { name: 'E-Mail Adresse' }).fill('johnsmith@gmail.com');
    await popup.getByRole('textbox', { name: 'E-Mail Adresse' }).press('Tab');
    await popup.getByRole('textbox', { name: 'Telefonnummer' }).fill('1234567891');
    console.log('Filled personal information with hardcoded values');

    // Click "Weiter" buttons (two sequentially like reference code)
    await popup.getByRole('button', { name: 'Weiter >' }).click();
    await popup.getByRole('button', { name: 'Weiter >' }).click();
    console.log('Clicked Weiter buttons after personal info');

    // Select purpose of visit (assuming number of people)
    await popup.getByLabel('Umzug nach Hamburg aus dem').selectOption('1');
    console.log('Set Umzug nach Hamburg aus einem anderen Bundesland quantity to 1');
    
    // Check for and handle error dialogs before clicking Weiter
    await handleErrorDialog(popup);
    
    await popup.getByRole('button', { name: 'Weiter >' }).click();
    
    // After clicking Weiter, we might need to select a specific service
    // Let's check for service selection options
    try {
      await randomDelay();
      
      // Look for service selection elements
      const serviceElements = await popup.$$('input[type="checkbox"], input[type="radio"]');
      console.log(`Found ${serviceElements.length} service selection elements`);
      
      // If we find service checkboxes/radio buttons, select the first one
      if (serviceElements.length > 0) {
        console.log('Selecting first available service...');
        await serviceElements[0].click();
        await randomDelay();
        
        // Check for error dialogs after service selection
        await handleErrorDialog(popup);
      }
    } catch (e) {
      console.log('No service selection needed or error:', e);
    }

    // Click the button for specific location
    const locationButtonName = `Hamburg Service - Standort ${intent.locations[0]} Einwohnerangelegenheite`;
    console.log(`Clicking on ${locationButtonName}...`);
    await popup.getByRole('button', { name: locationButtonName }).click();

    // Wait for the time selection page to load
    try {
      await popup.waitForSelector(
        "text=Bitte wählen Sie eine Zeit am ausgewählten Standort",
        { timeout: PLAYWRIGHT_TIMEOUT_MS }
      );
      console.log('Time selection page loaded');

      // Wait for appointment times to appear (look for time format like "08:40", "09:00")
      await popup.waitForSelector("text=/\\d{2}:\\d{2}/", { timeout: PLAYWRIGHT_TIMEOUT_MS });
      console.log('Appointment times loaded');
    } catch (error) {
      console.error('Error waiting for time selection page:', error);
      
      // Take screenshot to see what page we're actually on
      await popup.screenshot({ path: 'time-selection-error.png', fullPage: true });
      
      // Log the current page content to understand what's there
      const pageContent = await popup.innerText('body');
      console.log('Current page content preview:', pageContent.substring(0, 1000));
      
      // Check if we're on a different page or if there's an error
      if (pageContent.includes('kein Termin verfügbar') || pageContent.includes('no appointment available')) {
        console.log('No appointments available message found');
        return {
          available: false,
          summary: 'No appointments currently available',
          rationale: 'The system indicates no appointments are currently available for the selected criteria.',
          slots: [],
          alternatives: [
            { reason: 'Check back later', date: 'Appointments are released daily at 7:00 and 10:00 AM' }
          ]
        };
      }
      
      throw new Error('Could not load appointment times');
    }

    // Extract page content
    const pageContent = await popup.innerText('body');
    console.log('Extracted page content, length:', pageContent.length);

    // Analyze content with OpenAI
    const decision = await analyzeAvailabilityWithAI(pageContent, intent);
    
    return decision;

  } catch (error) {
    console.error('Error during availability check:', error);
    throw error;
  } finally {
    await browser.close();
  }
}

async function analyzeAvailabilityWithAI(pageContent: string, intent: ParsedIntent): Promise<AvailabilityDecision> {
  // Trim content to avoid token limits
  const trimmedContent = pageContent.substring(0, 15000);
  
  const prompt = `
Analyze this appointment page content and extract available slots. The user is looking for ${intent.service} appointments in ${intent.locations.join(', ')} between ${intent.date_range.from} and ${intent.date_range.to}, during ${intent.time_window.from}-${intent.time_window.to}.

Page content:
${trimmedContent}

Return JSON with:
- available: boolean (true if slots found in requested time window)
- summary: short description like "2 slots on Tue before 12:00"
- rationale: explanation of what was found and why
- slots: array of {date: "YYYY-MM-DD", time: "HH:MM"} for available slots
- alternatives: array of {reason: "next day", date: "YYYY-MM-DD"} for next-best options

Return only valid JSON:
`;

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a precise JSON analyzer. Return only valid JSON, no explanations.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0,
      max_tokens: 500,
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
      available: Boolean(parsed.available),
      summary: parsed.summary || 'No slots found',
      rationale: parsed.rationale || 'Could not determine availability',
      slots: Array.isArray(parsed.slots) ? parsed.slots : [],
      alternatives: Array.isArray(parsed.alternatives) ? parsed.alternatives : []
    };

  } catch (error) {
    console.error('OpenAI analysis error:', error);
    
    // Fallback to basic analysis
    return analyzeAvailabilityFallback(pageContent, intent);
  }
}

function analyzeAvailabilityFallback(pageContent: string, intent: ParsedIntent): AvailabilityDecision {
  const lowerContent = pageContent.toLowerCase();
  
  // Look for availability indicators
  const hasAvailableSlots = lowerContent.includes('freie termine') || 
                           lowerContent.includes('verfügbar') ||
                           lowerContent.includes('available') ||
                           lowerContent.includes('08:40') || // We saw these specific times
                           lowerContent.includes('09:00') ||
                           lowerContent.includes('09:30');
  
  // Extract time patterns like "08:40", "09:00", "09:30"
  const timeMatches = pageContent.match(/\b\d{2}:\d{2}\b/g);
  const slots: AppointmentSlot[] = [];
  
  if (timeMatches) {
    console.log('Found time matches in fallback:', timeMatches);
    
    // Get current date for tomorrow (since we see "Morgen:" in the content)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0]; // YYYY-MM-DD format
    
    // Create slots for each time found
    for (const time of timeMatches) {
      // Skip times that are clearly not appointment times (like page timestamps)
      if (time !== '00:00' && time !== '12:00') {
        slots.push({
          date: tomorrowStr,
          time: time
        });
      }
    }
  }

  return {
    available: hasAvailableSlots && slots.length > 0,
    summary: slots.length > 0 ? `${slots.length} slots found` : 'No slots found',
    rationale: `Analyzed page content (${pageContent.length} chars). Found ${slots.length} time slots.`,
    slots,
    alternatives: []
  };
} 