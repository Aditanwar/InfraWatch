import React from 'react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { ArrowUpRight, ArrowDownRight, Activity } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: number;
  unit: string;
  history: number[];
  icon: React.ElementType;
  thresholds: { warning: number; critical: number };
  trend?: string;
  isTrendUp?: boolean;
}

export function MetricCard({ 
  title, 
  value, 
  unit, 
  history, 
  icon: Icon, 
  thresholds, 
  trend, 
  isTrendUp = false 
}: MetricCardProps) {
  // Determine status color
  let statusColor = "text-emerald-400 border-emerald-500/20 bg-emerald-500/5";
  let ringColor = "#10B981";
  let ringBg = "rgba(16, 185, 129, 0.1)";
  
  if (value >= thresholds.critical) {
    statusColor = "text-red-400 border-red-500/20 bg-red-500/5";
    ringColor = "#EF4444";
    ringBg = "rgba(239, 68, 68, 0.1)";
  } else if (value >= thresholds.warning) {
    statusColor = "text-amber-400 border-amber-500/20 bg-amber-500/5";
    ringColor = "#F59E0B";
    ringBg = "rgba(245, 158, 11, 0.1)";
  }

  // Radial Progress Ring calculations
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(value, 100) / 100) * circumference;

  // Prepare chart data
  const chartData = history.map((val, idx) => ({ id: idx, value: val }));

  return (
    <div className="glass-panel glass-panel-hover rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
      {/* Background glowing gradient */}
      <div className="absolute -top-12 -right-12 w-24 h-24 rounded-full bg-indigo-500/5 blur-2xl"></div>

      {/* Card Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-gray-800/60 border border-cardBorder text-indigo-400">
            <Icon className="h-4.5 w-4.5" />
          </div>
          <span className="text-sm font-semibold text-gray-400 tracking-wide uppercase">{title}</span>
        </div>
        
        {trend && (
          <div className={`flex items-center space-x-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${isTrendUp ? 'text-amber-400 border-amber-500/20 bg-amber-500/5' : 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5'}`}>
            {isTrendUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            <span>{trend}</span>
          </div>
        )}
      </div>

      {/* Card Body (Value & Radial Progress Ring) */}
      <div className="flex items-end justify-between">
        <div>
          <span className="text-3xl font-bold tracking-tight text-white">{value.toFixed(1)}</span>
          <span className="text-sm text-gray-500 ml-1 font-semibold">{unit}</span>
        </div>

        {/* Circular Progress Ring */}
        <div className="relative h-14 w-14 flex items-center justify-center">
          <svg className="h-14 w-14 transform -rotate-90">
            <circle
              cx="28"
              cy="28"
              r={radius}
              stroke={ringBg}
              strokeWidth="4.5"
              fill="transparent"
            />
            <circle
              cx="28"
              cy="28"
              r={radius}
              stroke={ringColor}
              strokeWidth="4.5"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="progress-ring-circle"
            />
          </svg>
          <span className="absolute text-[10px] font-bold text-gray-300">{Math.round(value)}%</span>
        </div>
      </div>

      {/* Sparkline Visualisation */}
      <div className="h-12 w-full mt-4 -mx-5 -mb-5 rounded-b-2xl overflow-hidden opacity-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData.length > 0 ? chartData : [{ id: 0, value: 0 }]}>
            <defs>
              <linearGradient id={`grad-${title}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={ringColor} stopOpacity={0.2} />
                <stop offset="100%" stopColor={ringColor} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke={ringColor} 
              strokeWidth={1.5} 
              fillOpacity={1} 
              fill={`url(#grad-${title})`}
              dot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
