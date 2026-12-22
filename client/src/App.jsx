import { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function App() {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  useEffect(() => {
    let active = true;

    async function checkHealth() {
      try {
        const res = await axios.get(`${API_BASE}/health`, { timeout: 5000 });
        if (!active) return;
        setState({ status: 'ok', data: res.data, error: null });
      } catch (err) {
        if (!active) return;
        const message =
          err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to reach Cadence API';
        setState({ status: 'error', data: null, error: message });
      }
    }

    checkHealth();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#080808] text-[#F2F2F2] flex items-center justify-center p-4">
      <section className="w-full max-w-sm border border-[#1F1F1F] bg-[#101010] rounded-[6px] p-6">
        <h1 className="font-mono text-xs tracking-[0.14em] uppercase text-[#8A8A8A]">
          CADENCE
        </h1>
        <p className="mt-2 text-sm text-[#F2F2F2]">System Health</p>

        <div className="mt-4 border-t border-[#1F1F1F] pt-4 font-mono text-xs tabular-nums space-y-2">
          {state.status === 'loading' && (
            <p className="text-[#8A8A8A]">Checking API...</p>
          )}

          {state.status === 'error' && (
            <div className="space-y-1">
              <p className="text-[#D96B6B]">API: unreachable</p>
              <p className="text-[#8A8A8A] break-words">{state.error}</p>
            </div>
          )}

          {state.status === 'ok' && state.data && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[#8A8A8A]">API</span>
                <span className="text-[#d9ff36]">{state.data.status}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8A8A8A]">DATABASE</span>
                <span
                  className={
                    state.data.db === 'connected'
                      ? 'text-[#d9ff36]'
                      : 'text-[#D96B6B]'
                  }
                >
                  {state.data.db}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8A8A8A]">TIMESTAMP</span>
                <span className="text-[#F2F2F2]">{state.data.timestamp}</span>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
