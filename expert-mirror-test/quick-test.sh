#!/bin/bash

echo "╔════════════════════════════════════════════════════════════╗"
echo "║       EXPERT MIRROR - GEMINI VIDEO CAPABILITY TEST         ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Check for API key
if [ -z "$GEMINI_API_KEY" ]; then
    echo "❌ GEMINI_API_KEY not set"
    echo ""
    echo "To get started:"
    echo ""
    echo "  1. Get a free API key from:"
    echo "     https://makersuite.google.com/app/apikey"
    echo ""
    echo "  2. Set the key:"
    echo "     export GEMINI_API_KEY='your-key-here'"
    echo ""
    echo "  3. Run this script again:"
    echo "     ./quick-test.sh"
    echo ""
    exit 1
fi

echo "✅ API key found"
echo ""
echo "Running tests..."
echo ""

node test-gemini-video.js
