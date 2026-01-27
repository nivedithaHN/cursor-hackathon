# Expert Mirror - Gemini Video Capability Test

## Quick Start

### 1. Get a Gemini API Key

1. Go to: https://makersuite.google.com/app/apikey
2. Click "Create API Key"
3. Copy the key

### 2. Set the API Key

```bash
export GEMINI_API_KEY='your-api-key-here'
```

### 3. Run the Tests

```bash
cd /workspace/expert-mirror-test
node test-gemini-video.js
```

## What This Tests

| Test | Purpose | Expert Mirror Feature |
|------|---------|----------------------|
| Model Capabilities | Which Gemini models support video | Baseline |
| Video Understanding | Can Gemini understand video content | Core feature |
| SOP Generation | Can it extract steps from task sequence | Document generation |
| Q&A | Can workers ask follow-up questions | Interactive help |
| Live Guidance | Can it provide real-time context-aware help | Live mode |
| Video File Upload | Can we upload actual video files | Recording feature |

## Optional: Test with a Real Video

Place a short video file (< 20MB) at:
```
./test-video.mp4
```

The test will automatically analyze it.

## Expected Results

For Expert Mirror to be feasible, you need:
- ✅ At least one model that supports video (gemini-1.5-pro)
- ✅ SOP generation working well
- ✅ Q&A providing helpful answers
- ✅ Live guidance being context-aware

## Troubleshooting

**"API key not valid"**
- Make sure you copied the full key
- Check if the key is enabled in Google Cloud Console

**"Model not found"**
- Some models may be in preview/limited access
- gemini-1.5-pro should always work

**"Quota exceeded"**
- Free tier has limits
- Wait a minute and try again
