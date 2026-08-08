import React, { useState, useEffect } from 'react';
import { Database, RefreshCw, Terminal, ArrowUpRight, ExternalLink } from 'lucide-react';

export function PrometheusPage() {
  const [rawMetrics, setRawMetrics] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const fetchRawMetrics = async () => {
    setLoading(true);
    try {
      const res = await fetch('/metrics');
      if (res.ok) {
        const text = await res.text();
        setRawMetrics(text);
      } else {
        setRawMetrics('Failed to load metrics. HTTP Status ' + res.status);
      }
    } catch (err) {
      setRawMetrics('Failed to fetch raw metrics from backend. Verify the API server is online.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRawMetrics();
  }, []);

  const prometheusYml = `global:
  scrape_interval: 5s
  evaluation_interval: 5s

scrape_configs:
  - job_name: 'infrawatch-backend'
    static_configs:
      - targets: ['backend:8000']
    metrics_path: '/metrics'`;

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide">PROMETHEUS SCRAPER</h2>
          <p className="text-xs text-gray-400">View scraped Prometheus metrics and collector configuration</p>
        </div>
        <a 
          href="/metrics" 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center space-x-1 px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700/80 border border-cardBorder text-xs font-semibold text-indigo-400 hover:text-indigo-300 self-start"
        >
          <span>Open raw /metrics</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Configuration & Scraper guidelines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scraper Config detail */}
        <div className="glass-panel rounded-2xl p-5 border border-cardBorder flex flex-col justify-between lg:col-span-1">
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Database className="h-4.5 w-4.5 text-indigo-400" />
              <h3 className="text-xs font-bold text-gray-200 uppercase tracking-wider">Prometheus Scraper Config</h3>
            </div>
            <p className="text-xs text-gray-400 mb-4 leading-relaxed">
              InfraWatch exposes metrics in Prometheus open standards. Below is the configuration placed in your <code className="text-indigo-300 bg-indigo-950/20 px-1 py-0.5 rounded text-[10px]">prometheus.yml</code>.
            </p>
            <pre className="p-3 rounded-xl bg-gray-900/60 border border-cardBorder/50 font-mono text-[10px] text-gray-300 overflow-x-auto select-all leading-normal">
              {prometheusYml}
            </pre>
          </div>
          <div className="mt-4 pt-3 border-t border-cardBorder/35 text-[10px] text-gray-500 font-semibold uppercase">
            <span>Scraping Mode: Active</span>
          </div>
        </div>

        {/* Live Raw metrics block */}
        <div className="glass-panel rounded-2xl p-5 border border-cardBorder lg:col-span-2 flex flex-col h-[400px]">
          <div className="flex items-center justify-between border-b border-cardBorder pb-3 mb-4">
            <div className="flex items-center space-x-2">
              <Terminal className="h-4.5 w-4.5 text-indigo-400" />
              <h3 className="text-xs font-bold text-gray-200 uppercase tracking-wider">Raw Collector Output</h3>
            </div>
            <button 
              onClick={fetchRawMetrics} 
              disabled={loading}
              className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700/80 border border-cardBorder text-[10px] font-bold text-white transition-colors"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Output</span>
            </button>
          </div>

          <div className="flex-1 w-full bg-gray-950/80 border border-cardBorder/50 rounded-xl p-4 overflow-y-auto font-mono text-[10px] text-emerald-400 select-all leading-relaxed whitespace-pre scrollbar-thin scrollbar-thumb-gray-800">
            {loading ? (
              <span className="text-gray-500">Querying /metrics stream...</span>
            ) : (
              rawMetrics
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
