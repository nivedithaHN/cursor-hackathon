#!/bin/bash

# Quick API test using curl

if [ -z "$GEMINI_API_KEY" ]; then
    echo "❌ Set GEMINI_API_KEY first"
    echo "   export GEMINI_API_KEY='your-key'"
    exit 1
fi

echo "Testing Gemini 1.5 Pro..."
echo ""

# Test basic text generation
curl -s "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=$GEMINI_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{
    "contents": [{
      "parts":[{
        "text": "In one sentence, can you analyze video content if I upload it?"
      }]
    }]
  }' | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    if 'candidates' in data:
        print('✅ API Working!')
        print('')
        print('Response:', data['candidates'][0]['content']['parts'][0]['text'])
    elif 'error' in data:
        print('❌ Error:', data['error']['message'])
    else:
        print('⚠️ Unexpected response:', data)
except Exception as e:
    print('❌ Parse error:', e)
"

echo ""
echo "Testing video capability..."
echo ""

# Test if we can ask about video features
curl -s "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=$GEMINI_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{
    "contents": [{
      "parts":[{
        "text": "If someone uploads a video of a manufacturing process (like changing a filter), can you: 1) Extract step-by-step instructions 2) Identify tools used 3) Note safety considerations? Answer with YES or NO for each, and briefly explain your video analysis capabilities."
      }]
    }]
  }' | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    if 'candidates' in data:
        print('📝 Video Capabilities:')
        print('')
        print(data['candidates'][0]['content']['parts'][0]['text'])
    elif 'error' in data:
        print('❌ Error:', data['error']['message'])
except Exception as e:
    print('❌ Parse error:', e)
"
