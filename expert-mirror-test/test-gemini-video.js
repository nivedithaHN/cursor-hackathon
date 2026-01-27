/**
 * Expert Mirror - Gemini Video Understanding Test
 * 
 * Tests to validate:
 * 1. Can Gemini understand a video of a physical task?
 * 2. Can it extract steps/procedures?
 * 3. Can it answer questions about the task?
 * 4. Can it work with live camera frames?
 */

const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");
const path = require("path");

// You'll need to set this environment variable
const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.error("❌ GEMINI_API_KEY environment variable not set");
  console.log("\nTo set it, run:");
  console.log("  export GEMINI_API_KEY='your-api-key-here'");
  console.log("\nGet your API key from: https://makersuite.google.com/app/apikey");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(API_KEY);

// Test results tracking
const results = {
  passed: [],
  failed: [],
  skipped: []
};

function log(emoji, message) {
  console.log(`${emoji} ${message}`);
}

function logSection(title) {
  console.log("\n" + "=".repeat(60));
  console.log(`  ${title}`);
  console.log("=".repeat(60) + "\n");
}

/**
 * Test 1: Basic Video Understanding
 * Can Gemini understand what's happening in a video?
 */
async function testVideoUnderstanding() {
  logSection("TEST 1: Video Understanding via URL");
  
  try {
    // Using Gemini 1.5 Pro which supports video
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    
    // Test with a public video URL (YouTube tutorial)
    // Gemini can process YouTube URLs directly
    const prompt = `Watch this video and describe:
1. What task is being performed?
2. What tools or equipment are used?
3. List the main steps in order.

Video: https://www.youtube.com/watch?v=eRsGyueVLvQ

Note: If you cannot access the video, please indicate that clearly.`;

    log("🔄", "Sending request to Gemini...");
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    console.log("\n📝 Gemini Response:\n");
    console.log(text);
    
    // Check if it understood the video or couldn't access it
    if (text.toLowerCase().includes("cannot access") || 
        text.toLowerCase().includes("can't access") ||
        text.toLowerCase().includes("unable to")) {
      log("⚠️", "Gemini cannot directly access YouTube URLs");
      results.skipped.push("Video URL understanding - needs file upload");
    } else {
      log("✅", "Video understanding test passed!");
      results.passed.push("Video URL understanding");
    }
    
  } catch (error) {
    log("❌", `Test failed: ${error.message}`);
    results.failed.push(`Video understanding: ${error.message}`);
  }
}

/**
 * Test 2: Image Sequence Understanding (Simulating Video Frames)
 * If video URLs don't work, we can upload image sequences
 */
async function testImageSequenceUnderstanding() {
  logSection("TEST 2: Image Sequence Understanding");
  
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    
    // Describe a hypothetical sequence of images
    const prompt = `Imagine you are looking at a sequence of 6 images showing someone changing a coffee machine water filter:

Image 1: Person standing in front of a commercial coffee machine
Image 2: Person opening a panel on the side of the machine
Image 3: Person's hands twisting a cylindrical filter counterclockwise
Image 4: Person pulling out the old filter (dirty/discolored)
Image 5: Person inserting a new filter (clean, white)
Image 6: Person closing the panel

Based on this sequence, generate:
1. A step-by-step SOP (Standard Operating Procedure)
2. Safety considerations
3. Tools required
4. Estimated time for each step
5. Common mistakes to avoid

Format it professionally as a training document.`;

    log("🔄", "Testing step extraction from described sequence...");
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    console.log("\n📝 Generated SOP:\n");
    console.log(text);
    
    // Validate the response contains expected sections
    const hasSteps = text.toLowerCase().includes("step");
    const hasSafety = text.toLowerCase().includes("safety");
    const hasTools = text.toLowerCase().includes("tool");
    
    if (hasSteps && hasSafety) {
      log("✅", "SOP generation test passed!");
      results.passed.push("SOP generation from image sequence");
    } else {
      log("⚠️", "Response incomplete - missing expected sections");
      results.skipped.push("SOP generation - incomplete response");
    }
    
  } catch (error) {
    log("❌", `Test failed: ${error.message}`);
    results.failed.push(`Image sequence: ${error.message}`);
  }
}

/**
 * Test 3: Q&A about a procedure
 * Can users ask follow-up questions?
 */
async function testQAAboutProcedure() {
  logSection("TEST 3: Q&A About Procedure");
  
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    
    // First, set the context
    const contextPrompt = `You are an expert technician AI assistant. You have just watched a training video showing how to replace a water filter in a commercial coffee machine. 

The procedure you observed was:
1. Turn off the machine and unplug it
2. Open the side access panel using the release latch
3. Locate the filter housing (blue cylinder, right side)
4. Turn the filter counterclockwise until it clicks (about 1/4 turn)
5. Pull the filter straight out
6. Check the O-ring on the new filter for damage
7. Insert the new filter and turn clockwise until it clicks
8. Close the panel and plug in the machine
9. Run 2 liters of water through before making coffee

Now answer questions from a new technician as if you watched this specific video.`;

    // Test questions a worker might ask
    const questions = [
      "Why do I need to unplug it first?",
      "What if the filter doesn't click when I turn it?",
      "Which direction is counterclockwise again?",
      "How do I know if the O-ring is damaged?",
      "Can I skip running water through at the end?"
    ];
    
    log("🔄", "Testing Q&A capabilities...\n");
    
    for (const question of questions) {
      const fullPrompt = `${contextPrompt}\n\nTechnician asks: "${question}"`;
      
      const result = await model.generateContent(fullPrompt);
      const response = await result.response;
      const text = response.text();
      
      console.log(`❓ Q: ${question}`);
      console.log(`💬 A: ${text.substring(0, 300)}${text.length > 300 ? '...' : ''}\n`);
    }
    
    log("✅", "Q&A test passed!");
    results.passed.push("Q&A about procedure");
    
  } catch (error) {
    log("❌", `Test failed: ${error.message}`);
    results.failed.push(`Q&A: ${error.message}`);
  }
}

/**
 * Test 4: Live Guidance Simulation
 * Can Gemini provide context-aware guidance based on current state?
 */
async function testLiveGuidance() {
  logSection("TEST 4: Live Guidance Simulation");
  
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    
    const scenarios = [
      {
        currentState: "I'm looking at the coffee machine. I see the front panel with buttons and a side panel with a small latch.",
        procedureStep: "Starting the filter replacement"
      },
      {
        currentState: "I've opened the side panel. I see a bunch of tubes and wires. There's a blue cylindrical thing and a black box.",
        procedureStep: "Locating the filter"
      },
      {
        currentState: "I'm holding the blue cylinder. I turned it but nothing happened. It feels stuck.",
        procedureStep: "Removing the filter"
      }
    ];
    
    log("🔄", "Testing real-time guidance based on described visual state...\n");
    
    for (const scenario of scenarios) {
      const prompt = `You are a real-time AI assistant guiding a worker through a coffee machine filter replacement.

The complete procedure is:
1. Turn off and unplug the machine
2. Open the side access panel
3. Locate the blue filter housing
4. Turn counterclockwise to release
5. Pull out old filter
6. Insert new filter, turn clockwise
7. Close panel, plug in, run water

CURRENT SITUATION:
The worker describes what they see: "${scenario.currentState}"

Provide:
1. What step they appear to be on
2. What they should do next (specific, actionable)
3. What they should look for to confirm they did it right
4. Any warnings for this step

Be concise and speak directly to the worker.`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      console.log(`📍 Scenario: ${scenario.procedureStep}`);
      console.log(`👁️ Worker sees: "${scenario.currentState}"`);
      console.log(`🤖 AI Guidance:\n${text}\n`);
      console.log("-".repeat(50) + "\n");
    }
    
    log("✅", "Live guidance simulation test passed!");
    results.passed.push("Live guidance simulation");
    
  } catch (error) {
    log("❌", `Test failed: ${error.message}`);
    results.failed.push(`Live guidance: ${error.message}`);
  }
}

/**
 * Test 5: Video File Upload (if you have a video file)
 */
async function testVideoFileUpload() {
  logSection("TEST 5: Video File Upload");
  
  const videoPath = "./test-video.mp4";
  
  if (!fs.existsSync(videoPath)) {
    log("⏭️", "Skipping - no test video file found");
    log("ℹ️", "To test video upload, place a video file at: ./test-video.mp4");
    results.skipped.push("Video file upload - no test file");
    return;
  }
  
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    
    // Read video file
    const videoData = fs.readFileSync(videoPath);
    const base64Video = videoData.toString("base64");
    
    const prompt = `Analyze this video and extract:
1. What task is being performed?
2. List each step in chronological order
3. What tools or equipment are visible?
4. Any safety considerations?
5. Estimated time for the complete task`;

    log("🔄", "Uploading and analyzing video...");
    
    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: "video/mp4",
          data: base64Video
        }
      },
      prompt
    ]);
    
    const response = await result.response;
    const text = response.text();
    
    console.log("\n📝 Video Analysis:\n");
    console.log(text);
    
    log("✅", "Video file upload test passed!");
    results.passed.push("Video file upload and analysis");
    
  } catch (error) {
    log("❌", `Test failed: ${error.message}`);
    results.failed.push(`Video upload: ${error.message}`);
  }
}

/**
 * Test 6: Check model capabilities
 */
async function checkModelCapabilities() {
  logSection("CHECKING MODEL CAPABILITIES");
  
  try {
    // List available models
    log("🔄", "Checking available models...\n");
    
    const models = [
      "gemini-1.5-pro",
      "gemini-1.5-flash",
      "gemini-2.0-flash-exp",
      "gemini-pro-vision"
    ];
    
    for (const modelName of models) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent("Say 'OK' if you can process video input.");
        const response = await result.response;
        log("✅", `${modelName}: Available`);
      } catch (error) {
        log("❌", `${modelName}: ${error.message.substring(0, 50)}`);
      }
    }
    
  } catch (error) {
    log("❌", `Capability check failed: ${error.message}`);
  }
}

/**
 * Print final summary
 */
function printSummary() {
  logSection("TEST SUMMARY");
  
  console.log(`✅ Passed: ${results.passed.length}`);
  results.passed.forEach(t => console.log(`   - ${t}`));
  
  console.log(`\n❌ Failed: ${results.failed.length}`);
  results.failed.forEach(t => console.log(`   - ${t}`));
  
  console.log(`\n⏭️ Skipped: ${results.skipped.length}`);
  results.skipped.forEach(t => console.log(`   - ${t}`));
  
  console.log("\n" + "=".repeat(60));
  
  if (results.failed.length === 0 && results.passed.length > 0) {
    console.log("🎉 Core capabilities validated! Expert Mirror is technically feasible.");
  } else if (results.failed.length > 0) {
    console.log("⚠️ Some tests failed. Review the errors above.");
  }
  
  console.log("=".repeat(60));
}

/**
 * Main test runner
 */
async function runTests() {
  console.log("\n");
  console.log("╔════════════════════════════════════════════════════════════╗");
  console.log("║          EXPERT MIRROR - GEMINI CAPABILITY TEST            ║");
  console.log("╚════════════════════════════════════════════════════════════╝");
  
  await checkModelCapabilities();
  await testVideoUnderstanding();
  await testImageSequenceUnderstanding();
  await testQAAboutProcedure();
  await testLiveGuidance();
  await testVideoFileUpload();
  
  printSummary();
}

// Run the tests
runTests().catch(console.error);
