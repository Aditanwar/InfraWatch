import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface DonutMetricChartProps {
  percentage: number;
  title: string;
  label: string;
  color?: string;
  bgColor?: string;
}

export function DonutMetricChart({ 
  percentage, 
  title, 
  label, 
  color = '#4F46E5', 
  bgColor = '#1F2937' 
}: DonutMetricChartProps) {
  const data = [
    { name: 'Used', value: percentage },
    { name: 'Free', value: Math.max(0, 100 - percentage) }
  ];

  const COLORS = [color, bgColor];

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-panel rounded-lg p-2 border border-cardBorder text-[10px] shadow-md font-medium text-white">
          {payload[0].name}: {payload[0].value.toFixed(1)}%
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col items-center justify-between h-full border border-cardBorder">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 self-start">{title}</h4>
      <div className="relative h-44 w-full flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={<CustomTooltip />} />
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={70}
              paddingAngle={2}
              dataKey="value"
              isAnimationActive={true}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="rgba(11, 15, 25, 0.4)" strokeWidth={1} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute flex flex-col items-center text-center">
          <span className="text-2xl font-bold text-white tracking-tight">{percentage.toFixed(0)}%</span>
          <span className="text-[10px] text-gray-500 font-semibold uppercase">{label}</span>
        </div>
      </div>
      <div className="flex items-center space-x-4 text-[10px] font-bold mt-2">
        <div className="flex items-center space-x-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }}></span>
          <span className="text-gray-300">Used ({percentage.toFixed(0)}%)</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: bgColor }}></span>
          <span className="text-gray-400">Free ({Math.max(0, 100 - percentage).toFixed(0)}%)</span>
        </div>
      </div>
    </div>
  );
}
