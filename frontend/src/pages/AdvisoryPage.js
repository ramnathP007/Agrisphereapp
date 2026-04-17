import React, { useEffect, useState, useRef } from 'react';
import { Send, Bot, CloudSun, AlertTriangle, History } from 'lucide-react';
import toast from 'react-hot-toast';
import { advisoryAPI } from '../services/api';
import { useFarm } from '../context/AppContext';
import { AppLayout, LoadingSpinner } from '../components/layout/Layout';
import { format } from 'date-fns';

const WMO_CODES = {
  0:'Clear sky', 1:'Mainly clear', 2:'Partly cloudy', 3:'Overcast',
  51:'Drizzle', 61:'Slight rain', 63:'Moderate rain', 65:'Heavy rain',
  71:'Slight snow', 80:'Rain showers', 95:'Thunderstorm',
};

const weatherIcon = (code, rain) => {
  if (rain > 10) return '🌧';
  if (code >= 95) return '⛈';
  if (code >= 61) return '🌦';
  if (code >= 51) return '🌂';
  if (code === 3) return '☁️';
  if (code <= 1) return '☀️';
  return '⛅';
};

export const WeatherPage = () => {
  const { activeFarm } = useFarm();
  const [weather, setWeather] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeFarm) return;
    setLoading(true);
    Promise.all([
      advisoryAPI.getWeather(activeFarm),
      advisoryAPI.getAlerts(activeFarm),
    ]).then(([wx, al]) => {
      setWeather(wx.data);
      setAlerts(al.data.alerts || []);
    }).catch(() => toast.error('Failed to load weather'))
    .finally(() => setLoading(false));
  }, [activeFarm]);

  if (loading) return <AppLayout title="Weather"><LoadingSpinner text="Fetching weather data…" /></AppLayout>;

  const current = weather?.current;
  const daily = weather?.daily;

  return (
    <AppLayout title="Weather">
      <div className="page-header">
        <div className="page-header-left">
          <h2>Weather Forecast</h2>
          <p>7-day forecast powered by Open-Meteo</p>
        </div>
      </div>

      {alerts.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          {alerts.map((a, i) => (
            <div key={i} className={`alert alert-${a.severity === 'high' ? 'danger' : 'warning'}`}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <strong>{format(new Date(a.date), 'EEEE, dd MMM')}:</strong> {a.message}
              </div>
            </div>
          ))}
        </div>
      )}

      {!weather ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <CloudSun size={48} />
              <h3>Location not set</h3>
              <p>Add latitude and longitude to your farm in Farm Settings to see weather data.</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Current conditions */}
          {current && (
            <div className="card" style={{ marginBottom: 20 }}>
              <div className="card-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: '4rem' }}>
                    {weatherIcon(current.weather_code, current.precipitation)}
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '3rem', lineHeight: 1 }}>
                      {Math.round(current.temperature_2m)}°C
                    </div>
                    <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>
                      {WMO_CODES[current.weather_code] || 'Unknown'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 24, marginLeft: 'auto', flexWrap: 'wrap' }}>
                    {[
                      ['Humidity', `${current.relative_humidity_2m}%`],
                      ['Wind', `${Math.round(current.wind_speed_10m)} km/h`],
                      ['Precipitation', `${current.precipitation} mm`],
                    ].map(([l, v]) => (
                      <div key={l} style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{l}</div>
                        <div style={{ fontSize: '1.2rem', fontWeight: 600, marginTop: 4 }}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7-day */}
          {daily && (
            <div className="card">
              <div className="card-header"><span className="card-title">7-Day Forecast</span></div>
              <div className="card-body" style={{ paddingTop: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 10 }}>
                  {daily.time.slice(0, 7).map((day, i) => (
                    <div key={day} style={{
                      background: 'var(--surface-2)', border: '1px solid var(--border)',
                      borderRadius: 10, padding: '14px 8px', textAlign: 'center'
                    }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        {i === 0 ? 'Today' : format(new Date(day), 'EEE')}
                      </div>
                      <div style={{ fontSize: '2rem', margin: '8px 0' }}>
                        {weatherIcon(daily.weather_code[i], daily.precipitation_sum[i])}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                        {Math.round(daily.temperature_2m_max[i])}°
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {Math.round(daily.temperature_2m_min[i])}°
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--sky-500)', marginTop: 6 }}>
                        💧 {daily.precipitation_sum[i]}mm
                      </div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        💨 {Math.round(daily.wind_speed_10m_max[i])} km/h
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </AppLayout>
  );
};

const QUICK_QUESTIONS = [
  'What crops should I plant this season?',
  'How can I improve soil health?',
  'What pesticides are safe for my crops?',
  'When should I irrigate my field?',
  'How to prevent crop disease?',
  'What government schemes am I eligible for?',
];

export const AdvisoryPage = () => {
  const { activeFarm } = useFarm();
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Namaste! 🌿 I\'m your AgriAdvisor. I can help with crop planning, pest control, soil health, market timing, government schemes, and more. What\'s on your mind today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('chat');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (activeFarm && tab === 'history') {
      advisoryAPI.getHistory(activeFarm).then(r => setHistory(r.data)).catch(() => {});
    }
  }, [activeFarm, tab]);

  const sendMessage = async (text) => {
    const q = text || input.trim();
    if (!q || !activeFarm) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: q }]);
    setLoading(true);
    try {
      const res = await advisoryAPI.askAI(activeFarm, { question: q });
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.advice }]);
    } catch (err) {
      toast.error('Failed to get advice. Check your API configuration.');
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I couldn\'t process that right now. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout title="AI Advisory">
      <div className="page-header">
        <div className="page-header-left">
          <h2>AI Farm Advisor</h2>
          <p>Powered by Claude AI — ask anything about your farm</p>
        </div>
      </div>

      <div className="tabs">
        {['chat', 'history'].map(t => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t === 'chat' ? <><Bot size={14} style={{ display: 'inline', marginRight: 6 }} />Chat</> : <><History size={14} style={{ display: 'inline', marginRight: 6 }} />History</>}
          </button>
        ))}
      </div>

      {tab === 'chat' && (
        <div className="card">
          <div className="card-body">
            {/* Quick questions */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              {QUICK_QUESTIONS.map(q => (
                <button key={q} className="btn btn-secondary btn-sm" onClick={() => sendMessage(q)}
                  style={{ fontSize: '0.78rem' }}>
                  {q}
                </button>
              ))}
            </div>

            {/* Chat messages */}
            <div className="ai-messages" style={{ height: 420 }}>
              {messages.map((m, i) => (
                <div key={i} className={`ai-message ${m.role}`}>
                  {m.role === 'assistant' && (
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, marginBottom: 4, opacity: 0.7 }}>
                      🌿 AgriAdvisor
                    </div>
                  )}
                  <div style={{ whiteSpace: 'pre-wrap' }}>{m.content}</div>
                </div>
              ))}
              {loading && (
                <div className="ai-message assistant">
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green-400)', animation: 'pulse 1s infinite' }} />
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green-400)', animation: 'pulse 1s infinite 0.2s' }} />
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green-400)', animation: 'pulse 1s infinite 0.4s' }} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="ai-input-row">
              <input
                className="form-input"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                placeholder="Ask anything about farming…"
                disabled={loading}
              />
              <button className="btn btn-primary" onClick={() => sendMessage()} disabled={loading || !input.trim()}>
                <Send size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="card">
          <div className="table-wrap">
            {history.length === 0 ? (
              <div className="empty-state"><Bot size={48} /><h3>No history yet</h3><p>Start chatting to see your advisory history here.</p></div>
            ) : history.map(h => (
              <div key={h.id} style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong style={{ fontSize: '0.9rem' }}>Q: {h.query}</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {format(new Date(h.created_at), 'dd MMM yyyy HH:mm')}
                  </span>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', maxHeight: 120, overflow: 'hidden' }}>
                  {h.response}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppLayout>
  );
};
