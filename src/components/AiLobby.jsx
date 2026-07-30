import React, { useState, useEffect, useRef } from 'react';
import { 
  Cpu, Key, Sparkles, CheckCircle2, AlertCircle, RefreshCw, Loader2, 
  ShieldCheck, Eye, EyeOff, Radio, Sliders, Server, Zap, Check, Bot, ExternalLink,
  Download, Upload, SlidersHorizontal
} from 'lucide-react';
import { 
  loadAiLobbyConfig, 
  saveAiLobbyConfig, 
  testAiProviderConnection,
  exportAiLobbyPresets,
  importAiLobbyPresets
} from '../utils/aiLobbyStorage';

export default function AiLobby() {
  const [config, setConfig] = useState(loadAiLobbyConfig());
  const [activeProvider, setActiveProvider] = useState(config.activeProvider || 'nvidia');
  const [providers, setProviders] = useState(config.providers || {});
  
  // Model Parameters State
  const [temperature, setTemperature] = useState(config.temperature !== undefined ? config.temperature : 0.2);
  const [topP, setTopP] = useState(config.topP !== undefined ? config.topP : 0.7);
  const [maxTokens, setMaxTokens] = useState(config.maxTokens || 1800);

  // Show/Hide password states for keys
  const [showKeys, setShowKeys] = useState({});
  
  // Testing & Notification Status
  const [testStatus, setTestStatus] = useState({});
  const [savedSuccess, setSavedSuccess] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const loaded = loadAiLobbyConfig();
    setConfig(loaded);
    setActiveProvider(loaded.activeProvider || 'nvidia');
    setProviders(loaded.providers || {});
    setTemperature(loaded.temperature !== undefined ? loaded.temperature : 0.2);
    setTopP(loaded.topP !== undefined ? loaded.topP : 0.7);
    setMaxTokens(loaded.maxTokens || 1800);
  }, []);

  // Save changes to storage
  const handleSaveAll = (updatedConfig) => {
    const finalConfig = updatedConfig || {
      ...config,
      activeProvider,
      providers,
      temperature,
      topP,
      maxTokens
    };
    setConfig(finalConfig);
    saveAiLobbyConfig(finalConfig);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // Toggle active provider
  const handleSetActiveProvider = (providerId) => {
    setActiveProvider(providerId);
    const updated = {
      ...config,
      activeProvider: providerId,
      providers,
      temperature,
      topP,
      maxTokens
    };
    handleSaveAll(updated);
  };

  // Update specific provider field
  const handleUpdateProvider = (providerId, key, value) => {
    const updatedProviders = {
      ...providers,
      [providerId]: {
        ...providers[providerId],
        [key]: value
      }
    };
    setProviders(updatedProviders);
    handleSaveAll({ 
      ...config, 
      activeProvider, 
      providers: updatedProviders,
      temperature,
      topP,
      maxTokens
    });
  };

  // Handle Export Presets
  const handleExport = () => {
    const currentConfig = {
      ...config,
      activeProvider,
      providers,
      temperature,
      topP,
      maxTokens
    };
    exportAiLobbyPresets(currentConfig);
  };

  // Handle Import Presets File Upload
  const handleImportFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = importAiLobbyPresets(event.target.result);
        setConfig(imported);
        setActiveProvider(imported.activeProvider || 'nvidia');
        setProviders(imported.providers || {});
        setTemperature(imported.temperature !== undefined ? imported.temperature : 0.2);
        setTopP(imported.topP !== undefined ? imported.topP : 0.7);
        setMaxTokens(imported.maxTokens || 1800);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      } catch (err) {
        alert(`Import Error: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  // Toggle API key visibility
  const toggleKeyVisibility = (providerId) => {
    setShowKeys(prev => ({ ...prev, [providerId]: !prev[providerId] }));
  };

  // Test provider connection
  const handleTestConnection = async (providerId) => {
    const prov = providers[providerId];
    if (!prov) return;

    setTestStatus(prev => ({
      ...prev,
      [providerId]: { testing: true, result: null, error: null }
    }));

    try {
      const res = await testAiProviderConnection(
        providerId, 
        prov.apiKey, 
        prov.selectedModel, 
        prov.baseUrl
      );
      setTestStatus(prev => ({
        ...prev,
        [providerId]: { testing: false, result: res, error: null }
      }));
    } catch (err) {
      setTestStatus(prev => ({
        ...prev,
        [providerId]: { testing: false, result: null, error: err.message }
      }));
    }
  };

  const activeProvDetails = providers[activeProvider] || providers.nvidia;

  return (
    <div className="ai-lobby-container">
      
      {/* Hidden File Input for Preset Import */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImportFile} 
        accept=".json" 
        style={{ display: 'none' }} 
      />

      {/* Header Banner */}
      <div className="ai-lobby-header">
        <div className="ai-lobby-title-group">
          <div className="ai-lobby-icon-badge">
            <Cpu style={{ width: '24px', height: '24px' }} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h1 className="ai-lobby-title">
                AI Lobby & Model Hub
              </h1>
              <span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', background: 'rgba(167, 139, 250, 0.2)', color: '#c084fc', border: '1px solid rgba(167, 139, 250, 0.3)' }}>
                Universal Hub
              </span>
            </div>
            <p className="ai-lobby-subtitle">
              Centralized API keys and AI engine configuration feeding Mental Graph, auto-titling, and companion reasoning.
            </p>
          </div>
        </div>

        {/* Action Controls & Notifications */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {savedSuccess && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.2)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#34d399', fontSize: '11px', fontWeight: '600' }}>
              <CheckCircle2 style={{ width: '14px', height: '14px' }} />
              <span>Saved!</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleExport}
            className="ai-test-btn"
            title="Export AI Lobby Presets to JSON file"
          >
            <Download style={{ width: '13px', height: '13px' }} />
            <span>Export Presets</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            className="ai-test-btn"
            title="Import AI Lobby Presets from JSON file"
          >
            <Upload style={{ width: '13px', height: '13px' }} />
            <span>Import Presets</span>
          </button>
        </div>
      </div>

      {/* Active Engine Hero Banner */}
      <div className="ai-lobby-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#34d399', boxShadow: '0 0 10px #34d399' }} />
          <div>
            <span className="ai-hero-active-title">
              Active Global AI Engine
            </span>
            <div className="ai-hero-provider-name">
              {activeProvDetails.name}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '11px' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '10px', color: '#94a3b8' }}>Selected Model</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '600', color: '#a5b4fc' }}>{activeProvDetails.selectedModel}</span>
          </div>
          <div style={{ height: '24px', width: '1px', background: 'rgba(255,255,255,0.1)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#34d399', fontWeight: '600' }}>
            <ShieldCheck style={{ width: '15px', height: '15px' }} />
            <span>Ready for AI Features</span>
          </div>
        </div>
      </div>

      {/* Global Model Parameters Tuning Section */}
      <div className="ai-provider-card" style={{ gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px' }}>
          <span style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#818cf8', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <SlidersHorizontal style={{ width: '14px', height: '14px' }} /> Global AI Model Tuning
          </span>
          <span style={{ fontSize: '11px', color: '#64748b' }}>Applies across all AI classification and inference</span>
        </div>

        <div className="ai-card-fields-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
          {/* Temperature Slider */}
          <div>
            <div className="ai-field-label">
              <span>Temperature (Creativity)</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: '#818cf8' }}>{temperature.toFixed(2)}</span>
            </div>
            <input 
              type="range" 
              min="0.0" 
              max="1.0" 
              step="0.05"
              value={temperature}
              onChange={(e) => {
                const val = Number(e.target.value);
                setTemperature(val);
                handleSaveAll({ ...config, activeProvider, providers, temperature: val, topP, maxTokens });
              }}
              style={{ width: '100%', accentColor: '#6366f1', cursor: 'pointer' }}
            />
          </div>

          {/* Top-P Slider */}
          <div>
            <div className="ai-field-label">
              <span>Top-P Sampling</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: '#818cf8' }}>{topP.toFixed(2)}</span>
            </div>
            <input 
              type="range" 
              min="0.1" 
              max="1.0" 
              step="0.05"
              value={topP}
              onChange={(e) => {
                const val = Number(e.target.value);
                setTopP(val);
                handleSaveAll({ ...config, activeProvider, providers, temperature, topP: val, maxTokens });
              }}
              style={{ width: '100%', accentColor: '#6366f1', cursor: 'pointer' }}
            />
          </div>

          {/* Max Tokens Select */}
          <div>
            <div className="ai-field-label">
              <span>Max Token Budget</span>
            </div>
            <select
              value={maxTokens}
              onChange={(e) => {
                const val = Number(e.target.value);
                setMaxTokens(val);
                handleSaveAll({ ...config, activeProvider, providers, temperature, topP, maxTokens: val });
              }}
              className="ai-select-styled"
            >
              <option value={500}>500 Tokens (Light)</option>
              <option value={1800}>1800 Tokens (Standard)</option>
              <option value={3500}>3500 Tokens (Deep)</option>
            </select>
          </div>
        </div>
      </div>

      {/* AI Providers Section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <h3 style={{ margin: 0, fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Key style={{ width: '14px', height: '14px', color: '#818cf8' }} /> AI Providers & API Keys
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {Object.entries(providers).map(([providerId, prov]) => {
            const isActive = activeProvider === providerId;
            const status = testStatus[providerId];
            const isKeyVisible = showKeys[providerId];

            return (
              <div 
                key={providerId}
                className={`ai-provider-card ${isActive ? 'active' : ''}`}
              >
                {/* Card Top Info */}
                <div className="ai-card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => handleSetActiveProvider(providerId)}
                      className={`ai-radio-btn ${isActive ? 'active' : ''}`}
                      title="Set as Active AI Provider"
                    >
                      {isActive && <Check style={{ width: '12px', height: '12px', strokeWidth: 3 }} />}
                    </button>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {prov.name}
                        {isActive && (
                          <span style={{ padding: '2px 6px', borderRadius: '4px', background: 'rgba(99, 102, 241, 0.2)', color: '#818cf8', border: '1px solid rgba(99, 102, 241, 0.4)', fontSize: '10px', fontWeight: '600' }}>
                            Active
                          </span>
                        )}
                      </h4>
                    </div>
                  </div>

                  {/* Capabilities Badges */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {prov.features && prov.features.map((feat, idx) => (
                      <span key={idx} className="ai-feature-pill">
                        {feat}
                      </span>
                    ))}
                  </div>
                </div>

                {/* API Key & Model Configuration Fields */}
                <div className="ai-card-fields-grid">
                  
                  {/* API Key Input */}
                  <div>
                    <div className="ai-field-label">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>API Key</span>
                        {prov.keyUrl && (
                          <a
                            href={prov.keyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#818cf8', fontSize: '10px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '3px', textDecoration: 'none' }}
                            title={`Get ${prov.name} API Key from official site`}
                          >
                            <span>Get Key</span>
                            <ExternalLink style={{ width: '10px', height: '10px' }} />
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleKeyVisibility(providerId)}
                        style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px' }}
                      >
                        {isKeyVisible ? <EyeOff style={{ width: '12px', height: '12px' }} /> : <Eye style={{ width: '12px', height: '12px' }} />}
                        <span>{isKeyVisible ? 'Hide' : 'Show'}</span>
                      </button>
                    </div>
                    
                    <input
                      type={isKeyVisible ? 'text' : 'password'}
                      placeholder={providerId === 'nvidia' ? 'nvapi-...' : providerId === 'openai' ? 'sk-...' : providerId === 'gemini' ? 'AIza...' : providerId === 'anthropic' ? 'sk-ant-...' : 'Enter API Key...'}
                      value={prov.apiKey || ''}
                      onChange={(e) => handleUpdateProvider(providerId, 'apiKey', e.target.value)}
                      className="ai-input-styled"
                    />

                    {prov.keyUrl && (
                      <div style={{ marginTop: '4px', fontSize: '10px', color: '#64748b' }}>
                        Create or copy your key from{' '}
                        <a 
                          href={prov.keyUrl} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          style={{ color: '#a5b4fc', textDecoration: 'underline' }}
                        >
                          {prov.keyUrl.replace('https://', '')}
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Model Selector Dropdown */}
                  <div>
                    <div className="ai-field-label">
                      <span>Selected Model</span>
                    </div>
                    <select
                      value={prov.selectedModel || ''}
                      onChange={(e) => handleUpdateProvider(providerId, 'selectedModel', e.target.value)}
                      className="ai-select-styled"
                    >
                      {prov.models && prov.models.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Custom Base URL (For Custom / Groq / Local endpoint) */}
                {providerId === 'custom' && (
                  <div>
                    <div className="ai-field-label">
                      <span>Base Endpoint URL</span>
                    </div>
                    <input
                      type="text"
                      placeholder="https://api.groq.com/openai/v1 or http://localhost:11434/v1"
                      value={prov.baseUrl || ''}
                      onChange={(e) => handleUpdateProvider(providerId, 'baseUrl', e.target.value)}
                      className="ai-input-styled"
                    />
                  </div>
                )}

                {/* Card Action Controls & Connection Status */}
                <div className="ai-action-footer">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => handleTestConnection(providerId)}
                      disabled={status && status.testing}
                      className="ai-test-btn"
                    >
                      {status && status.testing ? (
                        <>
                          <Loader2 style={{ width: '12px', height: '12px' }} className="animate-spin" />
                          <span>Testing...</span>
                        </>
                      ) : (
                        <>
                          <Zap style={{ width: '12px', height: '12px', color: '#fbbf24' }} />
                          <span>Test API Key</span>
                        </>
                      )}
                    </button>

                    {status && status.result && (
                      <span style={{ fontSize: '11px', fontWeight: '600', color: '#34d399', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 style={{ width: '14px', height: '14px' }} /> {status.result.message}
                      </span>
                    )}

                    {status && status.error && (
                      <span style={{ fontSize: '11px', fontWeight: '600', color: '#f43f5e', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <AlertCircle style={{ width: '14px', height: '14px' }} /> {status.error}
                      </span>
                    )}
                  </div>

                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => handleSetActiveProvider(providerId)}
                      style={{ background: 'none', border: 'none', color: '#818cf8', cursor: 'pointer', fontSize: '11px', fontWeight: '600', textDecoration: 'underline' }}
                    >
                      Set as Active Global Engine
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
