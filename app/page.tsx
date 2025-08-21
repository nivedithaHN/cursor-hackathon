'use client';

import { useState } from 'react';

interface ParsedIntent {
  locations: string[];
  service: string;
  date_range: { from: string; to: string };
  time_window: { from: string; to: string };
}

interface AppointmentSlot {
  date: string;
  time: string;
}

interface Alternative {
  reason: string;
  date: string;
}

interface AvailabilityDecision {
  available: boolean;
  summary: string;
  rationale: string;
  slots: AppointmentSlot[];
  alternatives: Alternative[];
}

interface ApiResponse {
  ok: boolean;
  intent?: ParsedIntent;
  decision?: AvailabilityDecision;
  step?: string;
  error?: string;
}

export default function Home() {
  const [requestText, setRequestText] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<ApiResponse | null>(null);

  const handleSubmit = async () => {
    if (!requestText.trim()) return;
    
    setIsLoading(true);
    setResponse(null);
    
    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestText, email: email || undefined }),
      });
      
      const data = await res.json();
      setResponse(data);
    } catch (error) {
      setResponse({
        ok: false,
        step: 'network',
        error: 'Failed to connect to server'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = () => {
    if (isLoading) return { text: 'Checking...', color: 'bg-blue-100 text-blue-800' };
    if (!response) return null;
    if (!response.ok) return { text: '⚠️ Error', color: 'bg-red-100 text-red-800' };
    if (response.decision?.available) return { text: '✅ Slots', color: 'bg-green-100 text-green-800' };
    return { text: '❌ No slots', color: 'bg-yellow-100 text-yellow-800' };
  };

  const statusBadge = getStatusBadge();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        <header className="text-center py-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">TerminRadar</h1>
          <p className="text-gray-600">Find available appointment slots in Hamburg</p>
        </header>

        <main className="space-y-6">
          {/* Input Section */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">What appointment do you need?</h2>
            <div className="space-y-4">
              <textarea
                value={requestText}
                onChange={(e) => setRequestText(e.target.value)}
                placeholder="anything open in Harburg next Tuesday before noon for passport"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={3}
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com (optional - for notifications)"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={handleSubmit}
                disabled={isLoading || !requestText.trim()}
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? 'Checking appointments...' : 'Check Availability'}
              </button>
            </div>
          </div>

          {/* Status Badge */}
          {statusBadge && (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center justify-between">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusBadge.color}`}>
                  {statusBadge.text}
                </span>
                {response?.step && !response.ok && (
                  <span className="text-sm text-gray-500">Failed at: {response.step}</span>
                )}
              </div>
            </div>
          )}

          {/* Parsed Intent */}
          {response?.ok && response.intent && (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold mb-3">Parsed Intent</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <span className="text-sm text-gray-500">Location</span>
                  <p className="font-medium">{response.intent.locations.join(', ')}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">Service</span>
                  <p className="font-medium">{response.intent.service}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">Date Range</span>
                  <p className="font-medium">
                    {response.intent.date_range.from === response.intent.date_range.to 
                      ? response.intent.date_range.from 
                      : `${response.intent.date_range.from} to ${response.intent.date_range.to}`}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">Time Window</span>
                  <p className="font-medium">
                    {response.intent.time_window.from} - {response.intent.time_window.to}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Results */}
          {response?.ok && response.decision && (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold mb-4">Results</h3>
              
              <div className="mb-4 p-3 bg-gray-100 rounded-lg">
                <p className="text-gray-700 font-medium">{response.decision.summary}</p>
              </div>

              {response.decision.slots.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-md font-semibold text-green-700 mb-3">Available Slots</h4>
                  <div className="grid gap-2">
                    {response.decision.slots.map((slot, index) => (
                      <div key={index} className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">{slot.date}</span>
                          <span className="text-green-700 font-semibold">{slot.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {response.decision.alternatives.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-md font-semibold text-orange-700 mb-3">Alternative Options</h4>
                  <div className="grid gap-2">
                    {response.decision.alternatives.map((alt, index) => (
                      <div key={index} className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">{alt.reason}</span>
                          <span className="text-orange-700 font-semibold">{alt.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Rationale Toggle */}
              <details className="mt-4">
                <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">
                  Show rationale/logs
                </summary>
                <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap">
                    {response.decision.rationale}
                  </pre>
                </div>
              </details>
            </div>
          )}

          {/* Error Display */}
          {response && !response.ok && (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 font-medium">Error: {response.error}</p>
                {response.step && (
                  <p className="text-red-600 text-sm mt-1">Failed at step: {response.step}</p>
                )}
              </div>
            </div>
          )}
        </main>

        <footer className="text-center py-8 text-gray-500 text-sm">
          <p>This is a non-commercial prototype. Please be respectful of the service website.</p>
        </footer>
      </div>
    </div>
  );
}
