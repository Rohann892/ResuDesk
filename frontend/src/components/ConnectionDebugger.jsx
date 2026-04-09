import React, { useState, useEffect } from 'react';
import { runConnectionDiagnostics, getSuggestedFixes } from '../utils/connectionTest';
import { BASE_URL } from '../utils/apiPaths';

const ConnectionDebugger = () => {
  const [diagnostics, setDiagnostics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showDebugger, setShowDebugger] = useState(false);

  const runDiagnostics = async () => {
    setLoading(true);
    try {
      const results = await runConnectionDiagnostics();
      setDiagnostics(results);
    } catch (error) {
      console.error('Diagnostics failed:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Auto-run diagnostics on component mount in development
    if (import.meta.env.MODE === 'development') {
      runDiagnostics();
    }
  }, []);

  if (!showDebugger && import.meta.env.MODE === 'production') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!showDebugger ? (
        <button
          onClick={() => setShowDebugger(true)}
          className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-lg text-sm shadow-lg"
          title="Open Connection Debugger"
        >
          🔧 Debug
        </button>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-4 w-96 max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-800">Connection Debugger</h3>
            <button
              onClick={() => setShowDebugger(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-sm text-gray-600">Backend URL:</p>
              <p className="text-xs font-mono bg-gray-100 p-1 rounded">{BASE_URL}</p>
            </div>

            <button
              onClick={runDiagnostics}
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white py-2 px-4 rounded"
            >
              {loading ? 'Testing...' : 'Test Connection'}
            </button>

            {diagnostics && (
              <div className="space-y-2">
                <div className={`p-2 rounded ${
                  diagnostics.connection.isConnected 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  <p className="text-sm font-medium">
                    {diagnostics.connection.isConnected ? '✅ Connected' : '❌ Connection Failed'}
                  </p>
                  {diagnostics.connection.responseTime && (
                    <p className="text-xs">Response time: {diagnostics.connection.responseTime}ms</p>
                  )}
                  {diagnostics.connection.error && (
                    <p className="text-xs mt-1">{diagnostics.connection.error}</p>
                  )}
                </div>

                {diagnostics.connection.serverInfo && (
                  <div className="bg-gray-100 p-2 rounded">
                    <p className="text-xs font-medium text-gray-700">Server Info:</p>
                    <pre className="text-xs text-gray-600 mt-1">
                      {JSON.stringify(diagnostics.connection.serverInfo, null, 2)}
                    </pre>
                  </div>
                )}

                {!diagnostics.connection.isConnected && (
                  <div className="bg-yellow-100 p-2 rounded">
                    <p className="text-xs font-medium text-yellow-800">Suggested Fixes:</p>
                    <ul className="text-xs text-yellow-700 mt-1 space-y-1">
                      {getSuggestedFixes(diagnostics).map((fix, index) => (
                        <li key={index}>
                          <strong>{fix.issue}:</strong>
                          <ul className="ml-2 mt-1">
                            {fix.fixes.map((solution, i) => (
                              <li key={i}>• {solution}</li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ConnectionDebugger;