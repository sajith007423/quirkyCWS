import React from 'react';

export default function ChartBoxViewer({ element, isSelected, onEditData }) {
  const chartData = typeof element.content === 'object' && element.content !== null
    ? element.content
    : {
        title: 'Quarterly Metrics ($k)',
        chartType: 'bar',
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
              <line x1="0" y1={y} x2={width} y2={y} stroke="currentColor" strokeOpacity="0.12" strokeDasharray="3 3" />
              <text x="0" y={y - 3} fill="currentColor" opacity="0.6" fontSize="9" fontFamily="sans-serif">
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
              <text x={x + barWidth / 2} y={y - 6} fill="currentColor" fontSize="10" fontWeight="bold" textAnchor="middle">
                {val}
              </text>
              <text x={x + barWidth / 2} y={height - 4} fill="currentColor" opacity="0.8" fontSize="10" textAnchor="middle">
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
            <line key={i} x1="0" y1={y} x2={width} y2={y} stroke="currentColor" strokeOpacity="0.12" strokeDasharray="3 3" />
          );
        })}

        {/* Path line */}
        <path d={pathD} fill="none" stroke="var(--ui-primary, #06b6d4)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Points & Labels */}
        {points.map((pt, idx) => (
          <g key={idx}>
            <circle cx={pt.x} cy={pt.y} r="5" fill="var(--ui-primary, #38bdf8)" stroke="var(--ui-surface-strong, #0f172a)" strokeWidth="2" />
            <text x={pt.x} y={pt.y - 10} fill="currentColor" fontSize="10" fontWeight="bold" textAnchor="middle">
              {pt.val}
            </text>
            <text x={pt.x} y={height - 4} fill="currentColor" opacity="0.8" fontSize="10" textAnchor="middle">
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
              stroke="var(--ui-surface-strong, rgba(15,23,42,0.6))"
              strokeWidth="2"
            />
          );
        })}
      </svg>
    );
  };

  return (
    <div className="spatial-chartbox-container flex flex-col w-full h-full p-3 rounded-2xl border shadow-lg select-none overflow-hidden"
      style={{
        background: 'var(--ui-surface, rgba(15, 23, 42, 0.4))',
        borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.2))',
        color: 'var(--ui-text, #f8fafc)'
      }}
    >
      {/* Chart Title Bar */}
      <div className="flex items-center justify-between border-b pb-2 mb-2" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.1))' }}>
        <h4 className="font-display font-bold text-xs truncate pr-2" style={{ color: 'var(--ui-text, #f8fafc)' }}>
          {chartData.title || 'Data Chart Widget'}
        </h4>
        {onEditData && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onEditData(); }}
            className="text-[10px] font-display font-semibold px-2.5 py-1 rounded-xl transition-all hover:scale-105"
            style={{
              background: 'var(--ui-primary, #6366f1)',
              color: '#ffffff',
              border: 'none'
            }}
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
