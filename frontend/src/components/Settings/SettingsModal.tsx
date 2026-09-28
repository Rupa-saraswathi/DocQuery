import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import type { UserApiKeyConfig, ApiKeyTestResult } from '../../types';
import {
  X,
  ShieldCheck,
  Zap,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Trash2,
  Server,
  Sparkles,
  Cpu,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onKeysUpdated?: () => void;
}

type ProviderType = 'gemini' | 'grok' | 'custom';

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onKeysUpdated }) => {
  const [activeTab, setActiveTab] = useState<ProviderType>('gemini');
  const [savedKeys, setSavedKeys] = useState<UserApiKeyConfig[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showKey, setShowKey] = useState(false);

  // Form states per tab
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [modelName, setModelName] = useState('gemini-2.0-flash');

  // Test state
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ApiKeyTestResult | null>(null);

  // Action status
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadSavedKeys();
      setTestResult(null);
      setStatusMessage(null);
    }
  }, [isOpen]);

  useEffect(() => {
    // Reset form defaults when changing tab
    const existing = savedKeys.find((k) => k.provider === activeTab);
    setApiKey('');
    setShowKey(false);
    setTestResult(null);
    setStatusMessage(null);

    if (activeTab === 'gemini') {
      const savedModel = existing?.model_name;
      const validModels = [
        'gemini-3.5-flash-lite',
        'gemini-2.5-flash-lite',
        'gemini-flash-latest',
        'gemini-flash-lite-latest',
        'gemini-3-flash-preview',
      ];
      setModelName(savedModel && validModels.includes(savedModel) ? savedModel : 'gemini-3.5-flash-lite');
      setBaseUrl('');
    } else if (activeTab === 'grok') {
      setModelName(existing?.model_name || 'grok-2-latest');
      setBaseUrl(existing?.base_url || 'https://api.x.ai/v1');
    } else if (activeTab === 'custom') {
      setModelName(existing?.model_name || 'gpt-4o-mini');
      setBaseUrl(existing?.base_url || 'https://api.openai.com/v1');
    }
  }, [activeTab, savedKeys]);

  const loadSavedKeys = async () => {
    setIsLoading(true);
    try {
      const res = await apiClient.get<UserApiKeyConfig[]>('/api/settings/ai-keys');
      setSavedKeys(res.data);
    } catch (err) {
      console.error('Failed to load user API keys:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    setStatusMessage(null);

    try {
      const res = await apiClient.post<ApiKeyTestResult>('/api/settings/ai-keys/test', {
        provider: activeTab,
        api_key: apiKey.trim() || undefined,
        base_url: baseUrl.trim() || undefined,
        model_name: modelName.trim() || undefined,
      });
      setTestResult(res.data);
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.response?.data?.detail || err.message || 'Connection test failed.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveKey = async (makeActive: boolean = true) => {
    if (!apiKey.trim() && !savedKeys.find((k) => k.provider === activeTab)) {
      setStatusMessage({ type: 'error', text: 'Please enter an API key.' });
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);

    try {
      if (apiKey.trim()) {
        await apiClient.post('/api/settings/ai-keys', {
          provider: activeTab,
          api_key: apiKey.trim(),
          base_url: baseUrl.trim() || undefined,
          model_name: modelName.trim() || undefined,
          is_active: makeActive,
        });
      } else if (makeActive) {
        await apiClient.put(`/api/settings/ai-keys/${activeTab}/activate`);
      }

      await loadSavedKeys();
      setApiKey('');
      setStatusMessage({
        type: 'success',
        text: `Configuration for ${activeTab.toUpperCase()} saved${makeActive ? ' and set as active' : ''}!`,
      });
      if (onKeysUpdated) onKeysUpdated();
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to save configuration.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleActivateProvider = async (provider: ProviderType) => {
    try {
      await apiClient.put(`/api/settings/ai-keys/${provider}/activate`);
      await loadSavedKeys();
      setStatusMessage({
        type: 'success',
        text: `Switched active engine to ${provider.toUpperCase()}`,
      });
      if (onKeysUpdated) onKeysUpdated();
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to activate provider.',
      });
    }
  };

  const handleDeleteKey = async (provider: ProviderType) => {
    if (!confirm(`Are you sure you want to remove the API key for ${provider.toUpperCase()}?`)) return;

    try {
      await apiClient.delete(`/api/settings/ai-keys/${provider}`);
      await loadSavedKeys();
      setStatusMessage({
        type: 'success',
        text: `Removed key for ${provider.toUpperCase()}`,
      });
      if (onKeysUpdated) onKeysUpdated();
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to delete key.',
      });
    }
  };

  if (!isOpen) return null;

  const currentSaved = savedKeys.find((k) => k.provider === activeTab);
  const activeKeyConfig = savedKeys.find((k) => k.is_active);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '620px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: '16px',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-app)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                backgroundColor: 'var(--accent-surface)',
                color: 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Cpu size={18} />
            </div>
            <div>
              <h2 className="font-heading" style={{ fontSize: '1.15rem', color: 'var(--text-primary)', margin: 0 }}>
                AI Engine & BYOK Settings
              </h2>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                Configure and encrypt your own API keys. Encrypted at rest with AES-256.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '6px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Active Provider Indicator Bar */}
        <div
          style={{
            padding: '0.6rem 1.5rem',
            backgroundColor: 'var(--accent-surface)',
            borderBottom: '1px solid var(--accent-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.8rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--accent-primary)' }}>
            <Zap size={14} />
            <span>
              Active Engine:{' '}
              <strong>
                {activeKeyConfig ? `${activeKeyConfig.provider.toUpperCase()} (${activeKeyConfig.model_name || 'default'})` : 'System Default (.env Gemini 2.0)'}
              </strong>
            </span>
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            Zero plaintext exposure
          </span>
        </div>

        {/* Provider Tabs */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-app)',
            padding: '0 1rem',
            gap: '0.5rem',
          }}
        >
          {(
            [
              { id: 'gemini', label: 'Google Gemini', icon: Sparkles },
              { id: 'grok', label: 'xAI Grok', icon: Zap },
              { id: 'custom', label: 'Custom / OpenAI API', icon: Server },
            ] as const
          ).map((tab) => {
            const isTabActive = activeTab === tab.id;
            const hasSaved = savedKeys.some((k) => k.provider === tab.id);
            const isEngineActive = activeKeyConfig?.provider === tab.id;
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.85rem 1rem',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderBottom: `2px solid ${isTabActive ? 'var(--accent-primary)' : 'transparent'}`,
                  color: isTabActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  fontWeight: isTabActive ? 600 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
                {isEngineActive && (
                  <span
                    style={{
                      fontSize: '0.65rem',
                      padding: '1px 5px',
                      borderRadius: '4px',
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--text-inverse)',
                      fontWeight: 700,
                    }}
                  >
                    ACTIVE
                  </span>
                )}
                {hasSaved && !isEngineActive && (
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--color-success)',
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {statusMessage && (
            <div
              style={{
                padding: '0.65rem 0.9rem',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.8rem',
                backgroundColor: statusMessage.type === 'success' ? 'var(--color-success-surface)' : 'var(--color-error-surface)',
                border: `1px solid ${statusMessage.type === 'success' ? 'var(--color-success)' : 'var(--color-error)'}`,
                color: statusMessage.type === 'success' ? 'var(--color-success)' : 'var(--color-error)',
              }}
            >
              {statusMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* Model Selection */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
              Model Identifier
            </label>
            {activeTab === 'gemini' ? (
              <select
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-strong)',
                  backgroundColor: 'var(--bg-app)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                }}
              >
                <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash-Lite (Latest Generation - Ultra Fast)</option>
                <option value="gemini-2.5-flash-lite">Gemini 2.5 Flash-Lite (High Accuracy & Grounded)</option>
                <option value="gemini-flash-latest">Gemini Flash (Latest Stable Auto-Updating)</option>
                <option value="gemini-flash-lite-latest">Gemini Flash-Lite (Latest Stable)</option>
                <option value="gemini-3-flash-preview">Gemini 3 Flash Preview</option>
              </select>
            ) : activeTab === 'grok' ? (
              <select
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-strong)',
                  backgroundColor: 'var(--bg-app)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                }}
              >
                <option value="grok-2-latest">grok-2-latest (xAI Grok 2)</option>
                <option value="grok-beta">grok-beta</option>
                <option value="grok-2-vision-1212">grok-2-vision-1212</option>
              </select>
            ) : (
              <input
                type="text"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="e.g. gpt-4o-mini, gpt-4o, deepseek-chat, deepseek-reasoner, llama3.2, o3-mini"
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-strong)',
                  backgroundColor: 'var(--bg-app)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                }}
              />
            )}
          </div>

          {/* Base URL (Custom or Grok) */}
          {(activeTab === 'custom' || activeTab === 'grok') && (
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                Endpoint Base URL
              </label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder={activeTab === 'grok' ? 'https://api.x.ai/v1' : 'http://localhost:11434/v1 or https://api.openai.com/v1'}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-strong)',
                  backgroundColor: 'var(--bg-app)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  fontFamily: 'JetBrains Mono, monospace',
                  outline: 'none',
                }}
              />
            </div>
          )}

          {/* API Key Input */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                API Secret Key
              </label>
              {currentSaved && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Saved key hint: <code style={{ color: 'var(--accent-primary)' }}>{currentSaved.key_hint}</code>
                </span>
              )}
            </div>

            <div style={{ position: 'relative' }}>
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={currentSaved ? 'Leave blank to keep existing saved key...' : `Enter ${activeTab.toUpperCase()} API key...`}
                style={{
                  width: '100%',
                  padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-strong)',
                  backgroundColor: 'var(--bg-app)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  fontFamily: 'JetBrains Mono, monospace',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Test Connection Output */}
          {testResult && (
            <div
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                backgroundColor: testResult.success ? 'var(--color-success-surface)' : 'var(--color-error-surface)',
                border: `1px solid ${testResult.success ? 'var(--color-success)' : 'var(--color-error)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
                fontSize: '0.8rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 600, color: testResult.success ? 'var(--color-success)' : 'var(--color-error)' }}>
                  {testResult.success ? '✓ Connection Verified' : '✕ Connection Test Failed'}
                </span>
                {testResult.latency_ms && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Latency: {testResult.latency_ms}ms
                  </span>
                )}
              </div>
              <p style={{ margin: 0, color: 'var(--text-primary)' }}>{testResult.message}</p>
            </div>
          )}

          {/* Actions Button Row */}
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
            <button
              onClick={handleTestConnection}
              disabled={testing}
              style={{
                flex: 1,
                minWidth: '140px',
                padding: '0.65rem 1rem',
                borderRadius: '8px',
                border: '1px solid var(--border-strong)',
                backgroundColor: 'var(--bg-app)',
                color: 'var(--text-primary)',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: testing ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
              }}
            >
              <Zap size={15} style={{ color: 'var(--accent-primary)' }} />
              <span>{testing ? 'Testing...' : '⚡ Test Connection'}</span>
            </button>

            <button
              onClick={() => handleSaveKey(true)}
              disabled={isLoading}
              style={{
                flex: 1.4,
                minWidth: '160px',
                padding: '0.65rem 1rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-inverse)',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
              }}
            >
              <ShieldCheck size={16} />
              <span>Save & Set Active</span>
            </button>

            {currentSaved && !currentSaved.is_active && (
              <button
                onClick={() => handleActivateProvider(activeTab)}
                disabled={isLoading}
                title="Switch active engine to this saved provider"
                style={{
                  padding: '0.65rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid var(--accent-border)',
                  backgroundColor: 'var(--accent-surface)',
                  color: 'var(--accent-primary)',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                }}
              >
                <Zap size={14} />
                <span>Make Active</span>
              </button>
            )}

            {currentSaved && (
              <button
                onClick={() => handleDeleteKey(activeTab)}
                title="Remove saved API key"
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid var(--color-error)',
                  backgroundColor: 'var(--color-error-surface)',
                  color: 'var(--color-error)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: 'var(--bg-app)',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '0.72rem',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>🔐 AES-256 Symmetric Encryption derived from application secret</span>
          <button
            onClick={onClose}
            style={{
              padding: '0.35rem 0.8rem',
              borderRadius: '6px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              fontSize: '0.75rem',
              cursor: 'pointer',
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
