import React, { useState } from 'react';
import { X, Plus, Trash2, BarChart2, TrendingUp, PieChart, Check } from 'lucide-react';
import ChartBoxViewer from './ChartBoxViewer';

const PALETTES = [
  { name: 'Electric Indigo', colors: ['#6366f1', '#06b6d4', '#10b981', '#fbbf24', '#f43f5e'] },
  { name: 'Sunset Warmth', colors: ['#f43f5e', '#f97316', '#fbbf24', '#a855f7', '#ec4899'] },
  { name: 'Emerald Fresh', colors: ['#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#14b8a6'] },
  { name: 'Cyan Pulse', colors: ['#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#d946ef'] }
];

export default function ChartEditorModal({ initialData, onSave, onClose }) {
  const [title, setTitle] = useState(initialData?.title || 'Data Metrics');
  const [chartType, setChartType] = useState(initialData?.chartType || 'bar');
  
  // Rows: [{ label: 'Q1', value: 45, color: '#6366f1' }, ...]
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

  // Apply a preset color palette across rows
  const handleApplyPalette = (paletteColors) => {
    setRows(prev => prev.map((row, idx) => ({
      ...row,
      color: paletteColors[idx % paletteColors.length]
    })));
  };

  // Add a new row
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

  // Update specific row
  const handleUpdateRow = (id, key, val) => {
    setRows(prev => prev.map(row => row.id === id ? { ...row, [key]: val } : row));
  };

  // Delete row
  const handleDeleteRow = (id) => {
    if (rows.length <= 1) {
      alert("Chart requires at least 1 data row.");
      return;
    }
    setRows(prev => prev.filter(r => r.id !== id));
  };

  // Prepare payload for save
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

  // Synthetic element for live preview inside modal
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
      <div className="webbox-editor-card max-w-4xl w-full bg-slate-900/95 border-slate-800 text-slate-100 flex flex-col gap-5 rounded-3xl p-6 shadow-2xl overflow-hidden max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h3 className="font-display font-bold text-lg text-slate-100 flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-cyan-400" /> Visual Chart Builder
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize chart types, labels, numerical values, and colors visually.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-all"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content Grid: Controls Left, Live Preview Right */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 overflow-y-auto pr-1">
          
          {/* LEFT COLUMN: Controls & Table Editor */}
          <div className="md:col-span-7 flex flex-col gap-5">
            
            {/* Chart Type Selector */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-display font-semibold text-slate-400 uppercase tracking-wider">
                Chart Style
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setChartType('bar')}
                  className={`p-3 rounded-2xl border text-xs font-display font-bold flex items-center justify-center gap-2 transition-all ${
                    chartType === 'bar' 
                      ? 'bg-cyan-950/80 border-cyan-500 text-cyan-300 shadow-md' 
                      : 'bg-slate-800/40 border-slate-700/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <BarChart2 className="w-4 h-4" /> Bar Chart
                </button>

                <button
                  type="button"
                  onClick={() => setChartType('line')}
                  className={`p-3 rounded-2xl border text-xs font-display font-bold flex items-center justify-center gap-2 transition-all ${
                    chartType === 'line' 
                      ? 'bg-indigo-950/80 border-indigo-500 text-indigo-300 shadow-md' 
                      : 'bg-slate-800/40 border-slate-700/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" /> Line Chart
                </button>

                <button
                  type="button"
                  onClick={() => setChartType('pie')}
                  className={`p-3 rounded-2xl border text-xs font-display font-bold flex items-center justify-center gap-2 transition-all ${
                    chartType === 'pie' 
                      ? 'bg-amber-950/80 border-amber-500 text-amber-300 shadow-md' 
                      : 'bg-slate-800/40 border-slate-700/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <PieChart className="w-4 h-4" /> Pie Chart
                </button>
              </div>
            </div>

            {/* Chart Title Input */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-display font-semibold text-slate-400 uppercase tracking-wider">
                Chart Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sales Metrics 2026"
                className="ai-input-styled px-4 py-2.5 rounded-xl bg-slate-950 border-slate-800 text-slate-100 font-sans text-xs focus:border-cyan-500 outline-none"
              />
            </div>

            {/* Preset Color Palettes */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-display font-semibold text-slate-400 uppercase tracking-wider">
                Color Preset Palettes
              </label>
              <div className="flex flex-wrap gap-2">
                {PALETTES.map((pal, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPalette(pal.colors)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700 hover:border-cyan-500 text-[11px] font-display text-slate-300 flex items-center gap-2 transition-all hover:scale-105"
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
            <div className="flex flex-col gap-2.5 border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-display font-semibold text-slate-400 uppercase tracking-wider">
                  Data Values Table
                </label>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="px-3 py-1 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-display font-bold flex items-center gap-1 transition-all shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Row
                </button>
              </div>

              {/* Rows List */}
              <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
                {rows.map((row, index) => (
                  <div key={row.id} className="flex items-center gap-2 p-2 rounded-xl bg-slate-950/80 border border-slate-800/80">
                    <span className="text-[10px] font-mono text-slate-500 w-5 text-center">{index + 1}</span>
                    
                    {/* Label Input */}
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) => handleUpdateRow(row.id, 'label', e.target.value)}
                      placeholder="Label name"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 text-xs outline-none focus:border-cyan-500"
                    />

                    {/* Numerical Value Input */}
                    <input
                      type="number"
                      value={row.value}
                      onChange={(e) => handleUpdateRow(row.id, 'value', e.target.value)}
                      placeholder="Value"
                      className="w-24 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-cyan-300 font-mono text-xs outline-none focus:border-cyan-500 text-right"
                    />

                    {/* Color Picker */}
                    <input
                      type="color"
                      value={row.color}
                      onChange={(e) => handleUpdateRow(row.id, 'color', e.target.value)}
                      className="w-8 h-8 rounded-lg border-0 cursor-pointer bg-transparent"
                      title="Row color"
                    />

                    {/* Delete Row */}
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(row.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition-all"
                      title="Delete row"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Real-Time Live Preview */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <label className="text-xs font-display font-semibold text-slate-400 uppercase tracking-wider">
              Live Chart Preview
            </label>
            <div className="flex-1 min-h-[260px] p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center relative overflow-hidden">
              <ChartBoxViewer
                element={previewElement}
                isSelected={false}
              />
            </div>
            <p className="text-[11px] text-slate-500 font-mono text-center">
              Changes reflect live on preview above before saving to spatial canvas.
            </p>
          </div>

        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-display font-semibold transition-all"
          >
            Cancel
          </button>
          
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-display font-bold flex items-center gap-2 shadow-lg transition-all hover:scale-105"
          >
            <Check className="w-4 h-4" /> Save Chart to Canvas
          </button>
        </div>

      </div>
    </div>
  );
}
