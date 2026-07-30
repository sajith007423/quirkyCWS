import React from 'react';

export default function ChartBoxViewer({ element, isSelected, onEditData }) {
  const chartData = typeof element.content === 'object' && element.content !== null
    ? element.content
    : {
        title: 'Quarterly Metrics ($k)',
        chartType: 'bar', // 'bar', 'line', 'pie'
        labels: ['Q1', 'Q2', 'Q3', 'Q4'],
        values: [45, 78, 92, 120],
        colors: ['#6366f1', '#06b6d4', '#10b981', '#fbbf24']
      };

  const chartType = chartData.chartType || 'bar';
  const labels = chartData.labels || ['Q1', 'Q2', 'Q3', 'Q4'];
  const values = chartData.values || [40, 70, 90, 110];
  const colors = chartData.colors || ['#6366f1', '#06b6d4', '#10b981', '#fbbf24'];

  const width = Math.max(120, (element.w || 340) - 24);
  const height = Math.max(100, (element.h || 240) - 50);

  const maxValue = Math.max(...values, 1);

  // BAR CHART
  const renderBarChart = () => {
    const barWidth = Math.max(12, (width / values.length) - 16);
    return (
      <svg width={width} height={height} className="overflow-visible">
        {/* Y-axis grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = height - (ratio * (height - 30)) - 20;
          return (
            <g key={i}>
              <line x1="0" y1={y} x2={width} y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
              <text x="0" y={y - 3} fill="#94a3b8" fontSize="9" fontFamily="sans-serif">
                {Math.round(maxValue * ratio)}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {values.map((val, idx) => {
          const barHeight = (val / maxValue) * (height - 30);
          const x = idx * (width / values.length) + ((width / values.length) - barWidth) / 2;
          const y = height - barHeight - 20;
          const color = colors[idx % colors.length];

          return (
            <g key={idx} className="transition-all duration-300">
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx="6"
                fill={color}
                opacity="0.9"
                className="hover:opacity-100 transition-opacity"
              />
              <text x={x + barWidth / 2} y={y - 6} fill="#f8fafc" fontSize="10" fontWeight="bold" textAnchor="middle">
                {val}
              </text>
              <text x={x + barWidth / 2} y={height - 4} fill="#cbd5e1" fontSize="10" textAnchor="middle">
                {labels[idx] || ''}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  // LINE CHART
  const renderLineChart = () => {
    const points = values.map((val, idx) => {
      const x = (idx / (values.length - 1 || 1)) * (width - 40) + 20;
      const y = height - ((val / maxValue) * (height - 40)) - 20;
      return { x, y, val, label: labels[idx] };
    });

    const pathD = points.reduce((acc, pt, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`, '');

    return (
      <svg width={width} height={height} className="overflow-visible">
        {/* Grid lines */}
        {[0, 0.5, 1].map((ratio, i) => {
          const y = height - (ratio * (height - 40)) - 20;
          return (
            <line key={i} x1="0" y1={y} x2={width} y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
          );
        })}

        {/* Path line */}
        <path d={pathD} fill="none" stroke="#06b6d4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Points & Labels */}
        {points.map((pt, idx) => (
          <g key={idx}>
            <circle cx={pt.x} cy={pt.y} r="5" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
            <text x={pt.x} y={pt.y - 10} fill="#f8fafc" fontSize="10" fontWeight="bold" textAnchor="middle">
              {pt.val}
            </text>
            <text x={pt.x} y={height - 4} fill="#cbd5e1" fontSize="10" textAnchor="middle">
              {pt.label}
            </text>
          </g>
        ))}
      </svg>
    );
  };

  // PIE CHART
  const renderPieChart = () => {
    const total = values.reduce((a, b) => a + b, 0) || 1;
    const radius = Math.min(width, height - 30) / 2 - 10;
    const cx = width / 2;
    const cy = (height - 20) / 2;

    let startAngle = 0;

    return (
      <svg width={width} height={height} className="overflow-visible">
        {values.map((val, idx) => {
          const sliceAngle = (val / total) * 2 * Math.PI;
          const endAngle = startAngle + sliceAngle;

          const x1 = cx + radius * Math.cos(startAngle);
          const y1 = cy + radius * Math.sin(startAngle);
          const x2 = cx + radius * Math.cos(endAngle);
          const y2 = cy + radius * Math.sin(endAngle);

          const largeArc = sliceAngle > Math.PI ? 1 : 0;
          const pathData = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

          const color = colors[idx % colors.length];
          startAngle = endAngle;

          return (
            <path
              key={idx}
              d={pathData}
              fill={color}
              opacity="0.9"
              className="hover:opacity-100 transition-opacity cursor-pointer"
              stroke="rgba(15,23,42,0.6)"
              strokeWidth="2"
            />
          );
        })}
      </svg>
    );
  };

  return (
    <div className="spatial-chartbox-container flex flex-col w-full h-full p-3 bg-slate-900/40 backdrop-blur-md rounded-2xl border border-slate-700/60 shadow-lg select-none overflow-hidden">
      {/* Chart Title Bar */}
      <div className="flex items-center justify-between border-b border-slate-700/50 pb-2 mb-2">
        <h4 className="font-display font-bold text-xs text-slate-100 truncate pr-2">
          {chartData.title || 'Data Chart Widget'}
        </h4>
        {onEditData && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onEditData(); }}
            className="text-[10px] font-display font-semibold text-cyan-400 hover:text-cyan-300 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/60 transition-all hover:scale-105"
          >
            Edit Chart
          </button>
        )}
      </div>

      {/* SVG Chart Graphic Area */}
      <div className="flex-1 flex items-center justify-center overflow-hidden">
        {chartType === 'bar' && renderBarChart()}
        {chartType === 'line' && renderLineChart()}
        {chartType === 'pie' && renderPieChart()}
      </div>
    </div>
  );
}
