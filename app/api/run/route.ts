import { NextRequest, NextResponse } from 'next/server';
import { parseIntent } from '@/lib/intent-parser';
import { checkAvailability } from '@/lib/availability-checker';

export async function POST(request: NextRequest) {
  try {
    const { requestText, email } = await request.json();

    if (!requestText || typeof requestText !== 'string') {
      return NextResponse.json(
        { ok: false, step: 'input', error: 'Request text is required' },
        { status: 400 }
      );
    }

    // Step 1: Parse intent using OpenAI
    let intent;
    try {
      intent = await parseIntent(requestText);
    } catch (error) {
      console.error('Intent parsing error:', error);
      return NextResponse.json({
        ok: false,
        step: 'parse',
        error: 'Failed to parse request intent'
      });
    }

    // Step 2: Check availability using Playwright + OpenAI
    let decision;
    try {
      decision = await checkAvailability(intent);
    } catch (error) {
      console.error('Availability check error:', error);
      return NextResponse.json({
        ok: false,
        step: 'check',
        error: error instanceof Error ? error.message : 'Failed to check availability'
      });
    }

    // Step 3: Optional email notification
    if (email) {
      try {
        // For this prototype, just log the notification
        // In production, you'd store this in a database and set up background jobs
        console.log('Email notification requested:', {
          email,
          requestText,
          intent,
          decision
        });
      } catch (error) {
        console.error('Email notification error:', error);
        // Don't fail the request if email fails
      }
    }

    return NextResponse.json({
      ok: true,
      intent,
      decision
    });

  } catch (error) {
    console.error('Error in /api/run:', error);
    return NextResponse.json({
      ok: false,
      step: 'unknown',
      error: 'Internal server error'
    }, { status: 500 });
  }
} 