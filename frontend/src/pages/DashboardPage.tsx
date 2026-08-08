import React, { useState } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { MetricCard } from '../components/MetricCard';
import { SystemStatus } from '../components/SystemStatus';
import { AreaHistoryChart } from '../charts/AreaHistoryChart';
import { DonutMetricChart } from '../charts/DonutMetricChart';
import { 
  Cpu, 
  HardDrive, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  Network, 
  Terminal, 
  ListRestart,
  Activity,
  AlertOctagon
} from 'lucide-react';

export function DashboardPage() {
  const { status: wsStatus, data: current, history } = useWebSocket();
  const [activeChart, setActiveChart] = useState<'cpu' | 'memory' | 'network' | 'latency' | 'errors'>('cpu');

  // Load default settings/thresholds (or fetch from backend settings)
  const thresholds = {
    cpu: { warning: 75, critical: 85 },
    memory: { warning: 80, critical: 90 },
    disk: { warning: 85, critical: 95 },
  };

  const lastUpdatedDate = current ? new Date() : null;

  // Extract history values for sparklines
  const cpuHistory = history.map(h => h.cpu);
  const memHistory = history.map(h => h.memory);
  const diskHistory = history.map(h => h.disk);
  const netSentHistory = history.map(h => h.network.sent_speed || 0);

  // Network speeds format
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 KB/s';
    const k = 1024;
    const sizes = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {/* Intro section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide">SYSTEM OVERVIEW</h2>
          <p className="text-xs text-gray-400">Live hardware telemetry and HTTP transaction analyzer</p>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricCard
          title="CPU Usage"
          value={current?.cpu ?? 0}
          unit="%"
          history={cpuHistory}
          icon={Cpu}
          thresholds={thresholds.cpu}
          trend="-2.4% last min"
          isTrendUp={false}
        />
        <MetricCard
          title="RAM Usage"
          value={current?.memory ?? 0}
          unit="%"
          history={memHistory}
          icon={Activity}
          thresholds={thresholds.memory}
          trend="+0.8% last min"
          isTrendUp={true}
        />
        <MetricCard
          title="Disk Storage"
          value={current?.disk ?? 0}
          unit="%"
          history={diskHistory}
          icon={HardDrive}
          thresholds={thresholds.disk}
          trend="Static"
          isTrendUp={false}
        />
        <MetricCard
          title="Net Sent Speed"
          value={current?.network.sent_speed ? (current.network.sent_speed / 1024) : 0}
          unit="KB/s"
          history={netSentHistory.map(n => n / 1024)}
          icon={Network}
          thresholds={{ warning: 1024 * 50, critical: 1024 * 100 }} // 50MB/s, 100MB/s
          trend={current ? formatBytes(current.network.sent_speed || 0) : '0 B/s'}
          isTrendUp={true}
        />
      </div>

      {/* Main Graph & Sidebar Info Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Graph Card */}
        <div className="glass-panel rounded-2xl p-5 lg:col-span-2 flex flex-col justify-between border border-cardBorder">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-cardBorder/60 pb-3 mb-4">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Metrics Streaming</span>
            {/* Chart toggle tags */}
            <div className="flex flex-wrap gap-1">
              {(['cpu', 'memory', 'network', 'latency', 'errors'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setActiveChart(type)}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all duration-200 ${
                    activeChart === type 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                      : 'bg-gray-800/40 text-gray-400 hover:text-gray-200 hover:bg-gray-800/80'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex-1 min-h-[260px]">
            <AreaHistoryChart 
              data={history} 
              metricType={activeChart} 
              title={`${activeChart} performance timeline`} 
            />
          </div>
        </div>

        {/* Live Status Indicators */}
        <div className="h-full">
          <SystemStatus wsStatus={wsStatus} lastUpdated={lastUpdatedDate} />
        </div>
      </div>

      {/* Processes & Disk Space Donut Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Processes Table */}
        <div className="glass-panel rounded-2xl p-5 lg:col-span-2 border border-cardBorder flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-cardBorder pb-3 mb-3">
            <div className="flex items-center space-x-2">
              <Terminal className="h-4.5 w-4.5 text-indigo-400" />
              <h4 className="text-xs font-bold text-gray-200 uppercase tracking-wider">Top Running Processes</h4>
            </div>
            <span className="text-[10px] text-gray-500 font-semibold uppercase flex items-center gap-1">
              <ListRestart className="h-3 w-3" /> Auto refresh
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="text-gray-500 font-semibold uppercase tracking-wider text-[10px] border-b border-cardBorder/60">
                  <th className="py-2.5 px-3">PID</th>
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3 text-right">CPU</th>
                  <th className="py-2.5 px-3 text-right">Memory</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cardBorder/30">
                {!current?.processes || current.processes.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500 text-xs">
                      No active processes reported.
                    </td>
                  </tr>
                ) : (
                  current.processes.slice(0, 5).map((p) => (
                    <tr key={p.pid} className="hover:bg-gray-800/10 transition-colors">
                      <td className="py-2.5 px-3 text-gray-400 font-mono">{p.pid}</td>
                      <td className="py-2.5 px-3 text-gray-200 font-semibold">{p.name}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-indigo-300">{p.cpu.toFixed(1)}%</td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-300">{p.memory.toFixed(1)}%</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`inline-block h-1.5 w-1.5 rounded-full ${p.status === 'running' ? 'bg-emerald-500' : 'bg-amber-500'}`} title={p.status}></span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Disk Space Allocation Donut */}
        <div>
          <DonutMetricChart 
            percentage={current?.disk ?? 0} 
            title="Storage allocation" 
            label="Disk Volume"
            color="#6366F1"
            bgColor="#1F2937"
          />
        </div>
      </div>
    </div>
  );
}
