import React, { useState } from 'react';
import { X, Plus, Trash2, BarChart2, TrendingUp, PieChart, Check } from 'lucide-react';
import ChartBoxViewer from './ChartBoxViewer';

const PALETTES = [
  { name: 'Electric Indigo', colors: ['#6366f1', '#06b6d4', '#10b981', '#fbbf24', '#f43f5e'] },
  { name: 'Sunset Crimson', colors: ['#e11d48', '#f97316', '#fbbf24', '#a855f7', '#ec4899'] },
  { name: 'Emerald Fresh', colors: ['#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#14b8a6'] },
  { name: 'Violet Amethyst', colors: ['#a855f7', '#06b6d4', '#6366f1', '#ec4899', '#f43f5e'] }
];

export default function ChartEditorModal({ initialData, onSave, onClose }) {
  const [title, setTitle] = useState(initialData?.title || 'Data Metrics');
  const [chartType, setChartType] = useState(initialData?.chartType || 'bar');
  
  const [rows, setRows] = useState(() => {
    const labels = initialData?.labels || ['Q1', 'Q2', 'Q3', 'Q4'];
    const values = initialData?.values || [45, 80, 95, 120];
    const colors = initialData?.colors || ['#6366f1', '#06b6d4', '#10b981', '#fbbf24'];

    return labels.map((label, idx) => ({
      id: `row-${idx}-${Date.now()}`,
      label: label || `Item ${idx + 1}`,
      value: values[idx] !== undefined ? values[idx] : 50,
      color: colors[idx % colors.length] || '#6366f1'
    }));
  });

  const handleApplyPalette = (paletteColors) => {
    setRows(prev => prev.map((row, idx) => ({
      ...row,
      color: paletteColors[idx % paletteColors.length]
    })));
  };

  const handleAddRow = () => {
    const defaultColors = ['#6366f1', '#06b6d4', '#10b981', '#fbbf24', '#f43f5e'];
    setRows(prev => [
      ...prev,
      {
        id: `row-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        label: `Item ${prev.length + 1}`,
        value: Math.floor(Math.random() * 80) + 20,
        color: defaultColors[prev.length % defaultColors.length]
      }
    ]);
  };

  const handleUpdateRow = (id, key, val) => {
    setRows(prev => prev.map(row => row.id === id ? { ...row, [key]: val } : row));
  };

  const handleDeleteRow = (id) => {
    if (rows.length <= 1) return;
    setRows(prev => prev.filter(r => r.id !== id));
  };

  const handleSave = () => {
    const formattedData = {
      title: title.trim() || 'Data Chart',
      chartType: chartType,
      labels: rows.map(r => r.label.trim() || 'Item'),
      values: rows.map(r => Number(r.value) || 0),
      colors: rows.map(r => r.color || '#6366f1')
    };
    onSave(formattedData);
  };

  const previewElement = {
    w: 380,
    h: 240,
    content: {
      title: title.trim() || 'Live Preview',
      chartType: chartType,
      labels: rows.map(r => r.label.trim() || 'Item'),
      values: rows.map(r => Number(r.value) || 0),
      colors: rows.map(r => r.color || '#6366f1')
    }
  };

  return (
    <div className="webbox-editor-overlay animate-fadeIn">
      <div className="chart-builder-card max-w-4xl w-full flex flex-col gap-5 rounded-3xl p-6 shadow-2xl overflow-hidden max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.15))' }}>
          <div>
            <h3 className="font-display font-bold text-lg flex items-center gap-2" style={{ color: 'var(--ui-text)' }}>
              <BarChart2 className="w-5 h-5" style={{ color: 'var(--ui-primary, #6366f1)' }} /> Visual Chart Builder
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--ui-muted)' }}>
              Customize chart types, labels, numerical values, and colors visually to blend with your active theme.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border transition-all hover:scale-105"
            style={{
              background: 'var(--ui-control)',
              borderColor: 'var(--ui-border)',
              color: 'var(--ui-text)'
            }}
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 overflow-y-auto pr-1">
          
          {/* LEFT COLUMN: Controls & Table Editor */}
          <div className="md:col-span-7 flex flex-col gap-5">
            
            {/* Chart Style Selector */}
            <div className="flex flex-col gap-2">
              <span className="chart-section-title">
                CHART STYLE
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setChartType('bar')}
                  className={`chart-type-btn ${chartType === 'bar' ? 'active' : ''}`}
                >
                  <BarChart2 className="w-4 h-4" /> Bar Chart
                </button>

                <button
                  type="button"
                  onClick={() => setChartType('line')}
                  className={`chart-type-btn ${chartType === 'line' ? 'active' : ''}`}
                >
                  <TrendingUp className="w-4 h-4" /> Line Chart
                </button>

                <button
                  type="button"
                  onClick={() => setChartType('pie')}
                  className={`chart-type-btn ${chartType === 'pie' ? 'active' : ''}`}
                >
                  <PieChart className="w-4 h-4" /> Pie Chart
                </button>
              </div>
            </div>

            {/* Chart Title Input */}
            <div className="flex flex-col gap-2">
              <span className="chart-section-title">
                CHART TITLE
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Performance Metrics 2026"
                className="chart-input-field"
              />
            </div>

            {/* Preset Color Palettes */}
            <div className="flex flex-col gap-2">
              <span className="chart-section-title">
                COLOR PRESET PALETTES
              </span>
              <div className="flex flex-wrap gap-2">
                {PALETTES.map((pal, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPalette(pal.colors)}
                    className="chart-palette-pill"
                  >
                    <span>{pal.name}</span>
                    <div className="flex gap-1">
                      {pal.colors.slice(0, 3).map((c, i) => (
                        <div key={i} className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Data Rows Table Editor */}
            <div className="flex flex-col gap-2.5 border-t pt-4" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.1))' }}>
              <div className="flex items-center justify-between">
                <span className="chart-section-title">
                  DATA VALUES TABLE
                </span>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="chart-add-row-btn"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Row
                </button>
              </div>

              {/* Rows List */}
              <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
                {rows.map((row, index) => (
                  <div key={row.id} className="chart-data-row">
                    <span className="text-[10px] font-mono opacity-60 w-5 text-center">{index + 1}</span>
                    
                    {/* Label Input */}
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) => handleUpdateRow(row.id, 'label', e.target.value)}
                      placeholder="Label name"
                      className="chart-row-input flex-1"
                    />

                    {/* Numerical Value Input */}
                    <input
                      type="number"
                      value={row.value}
                      onChange={(e) => handleUpdateRow(row.id, 'value', e.target.value)}
                      placeholder="Value"
                      className="chart-row-input w-24 text-right font-mono"
                    />

                    {/* Color Picker */}
                    <input
                      type="color"
                      value={row.color}
                      onChange={(e) => handleUpdateRow(row.id, 'color', e.target.value)}
                      className="w-8 h-8 rounded-xl border-0 cursor-pointer bg-transparent"
                      title="Row color"
                    />

                    {/* Delete Row */}
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row.id)}
                        className="p-2 rounded-xl text-rose-400 hover:bg-rose-950/40 transition-all border border-transparent hover:border-rose-800/60"
                        title="Delete row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Live Preview */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <span className="chart-section-title">
              LIVE CHART PREVIEW
            </span>
            <div className="flex-1 min-h-[260px] p-4 rounded-2xl border flex items-center justify-center relative overflow-hidden shadow-inner"
              style={{
                background: 'var(--ui-surface, rgba(15, 23, 42, 0.5))',
                borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.15))'
              }}
            >
              <ChartBoxViewer
                element={previewElement}
                isSelected={false}
              />
            </div>
            <p className="text-[10px] font-mono text-center opacity-70" style={{ color: 'var(--ui-muted)' }}>
              Changes reflect live on preview above before saving to canvas.
            </p>
          </div>

        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 border-t pt-4" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.15))' }}>
          <button
            type="button"
            onClick={onClose}
            className="chart-action-btn secondary"
          >
            Cancel
          </button>
          
          <button
            type="button"
            onClick={handleSave}
            className="chart-action-btn primary"
          >
            <Check className="w-4 h-4" /> Save Chart to Canvas
          </button>
        </div>

      </div>
    </div>
  );
}
