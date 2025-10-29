'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Sparkles, ExternalLink, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import mermaid from 'mermaid';

// ──────────────────────────────────────────────────────────────────────
// SafeText – renders strings, arrays, or objects without crashing
// ──────────────────────────────────────────────────────────────────────
const SafeText = ({ value }: { value: any }) => {
  if (typeof value === 'string') return <>{value}</>;
  if (Array.isArray(value)) return <>{value.join(', ')}</>;
  if (value && typeof value === 'object') {
    return (
      <pre className="text-xs whitespace-pre-wrap">
        {Object.entries(value)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('\n')}
      </pre>
    );
  }
  return <>{String(value)}</>;
};

// ──────────────────────────────────────────────────────────────────────
// Mermaid Chart Component
// ──────────────────────────────────────────────────────────────────────
type MermaidTheme = 'default' | 'base' | 'dark' | 'forest' | 'neutral';

function MermaidChart({ code, theme = 'default' }: { code: string; theme?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);

  const safeTheme: MermaidTheme =
    (['base', 'dark', 'forest', 'neutral'].includes(theme) ? theme : 'default') as MermaidTheme;

  useEffect(() => {
    if (typeof window === 'undefined' || !containerRef.current || !code) return;

    let cancelled = false;

    const render = async () => {
      try {
        mermaid.initialize({
          startOnLoad: false,
          theme: safeTheme,
          themeVariables: {
            primaryBorderColor: '#8B5CF6',
            primaryTextColor: '#1F2937',
            secondaryColor: '#10B981',
            tertiaryColor: '#EF4444',
          },
        });

        const { svg } = await mermaid.render('mermaid-svg', code);
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      } catch (e) {
        console.error('Mermaid render failed', e);
        if (!cancelled) setError(true);
      }
    };

    render();

    return () => {
      cancelled = true;
    };
  }, [code, safeTheme]);

  const fallback = `
    <div class="text-center p-4">
      <p class="text-red-600 text-sm mb-2">Fallback flow: Greet → Qualify → Upsell → Close</p>
      <svg viewBox="0 0 800 200" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto mx-auto">
        <rect x="20" y="50" width="120" height="40" rx="20" fill="#10B981" stroke="#059669" stroke-width="2"/>
        <text x="80" y="75" text-anchor="middle" fill="white" font-size="12">Greet & Qualify</text>
        <line x1="140" y1="70" x2="180" y2="70" stroke="#6B7280" stroke-width="2" marker-end="url(#arrow)"/>
        <rect x="180" y="50" width="120" height="40" rx="20" fill="#EF4444" stroke="#DC2626" stroke-width="2"/>
        <text x="240" y="75" text-anchor="middle" fill="white" font-size="12">Handle Objection</text>
        <line x1="300" y1="70" x2="340" y2="70" stroke="#6B7280" stroke-width="2" marker-end="url(#arrow)"/>
        <rect x="340" y="50" width="120" height="40" rx="20" fill="#10B981" stroke="#059669" stroke-width="2"/>
        <text x="400" y="75" text-anchor="middle" fill="white" font-size="12">Upsell Opportunity</text>
        <line x1="460" y1="70" x2="500" y2="70" stroke="#6B7280" stroke-width="2" marker-end="url(#arrow)"/>
        <circle cx="560" cy="70" r="20" fill="#8B5CF6" stroke="#7C3AED" stroke-width="2"/>
        <text x="560" y="75" text-anchor="middle" fill="white" font-size="12">Book Meeting</text>
        <defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#6B7280"/></marker></defs>
      </svg>
    </div>`;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      className="bg-white rounded-2xl p-4 shadow-md border border-indigo-100 overflow-x-auto max-h-96"
    >
      {error ? (
        <div dangerouslySetInnerHTML={{ __html: fallback }} />
      ) : (
        <div ref={containerRef} className="w-full" />
      )}
      {!error && (
        <p className="text-xs text-gray-500 mt-2 text-center">
          Interactive: Pinch-zoom on mobile, hover tooltips on desktop
        </p>
      )}
    </motion.div>
  );
}

// ──────────────────────────────────────────────────────────────────────
// Main Dashboard
// ──────────────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const [companyUrl, setCompanyUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [error, setError] = useState('');
  const [generatedPageUrl, setGeneratedPageUrl] = useState('');
  const [chartData, setChartData] = useState<{ code: string; theme: string } | null>(null);
  const [progress, setProgress] = useState({
    analyzing: false,
    chart: false,
    agent: false,
    page: false
  });

  const handleGenerate = async () => {
    if (!companyUrl) {
      setError('Enter a company or solution URL to kick things off!');
      return;
    }

    setLoading(true);
    setError('');
    setAnalysis(null);
    setGeneratedPageUrl('');
    setChartData(null);
    setProgress({ analyzing: false, chart: false, agent: false, page: false });

    try {
      // Step 1: Research
      setProgress(p => ({ ...p, analyzing: true }));
      const analysisRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: companyUrl }),
      });
      if (!analysisRes.ok) throw new Error('Research dive failed—check your OpenRouter setup');
      const analysisData = await analysisRes.json();
      setAnalysis(analysisData);
      setProgress(p => ({ ...p, analyzing: true }));

      // Step 2: Mermaid
      setProgress(p => ({ ...p, chart: true }));
      const chartRes = await fetch('/api/generate-mermaid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysis: analysisData }),
      });
      if (chartRes.ok) {
        const chartDataRes = await chartRes.json();
        setChartData(chartDataRes);
      } else {
        setChartData({
          code: `flowchart TD
            Start((Greet)) --> Qualify[Qualify Services]
            Qualify --> Objection["Handle Objection<br/>(e.g., Cost)"]
            Objection --> Response[Overcome w/ Value Prop]
            Response --> Upsell["Upsell Opportunity<br/>(e.g., Premium Tier)"]
            Upsell --> Close[Book Meeting]
            style Objection fill:#ffcccc,stroke:#f87171
            style Upsell fill:#10b981,stroke:#059669`,
          theme: 'default'
        });
      }

      // Step 3: Agent ID
      setProgress(p => ({ ...p, agent: true }));
      const slug = analysisData.companyName?.toLowerCase().replace(/\s+/g, '-') || 'demo';
      setGeneratedPageUrl(`${window.location.origin}/leads/${slug}`);

      // Step 4: Page
      setProgress(p => ({ ...p, page: true }));

    } catch (err: any) {
      setError(err.message || 'Glitch in the matrix—retry or ping me');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { key: 'analyzing', label: 'Web Research Dive', icon: Sparkles, done: progress.analyzing },
    { key: 'chart', label: 'Flow Chart Magic', icon: Loader2, done: progress.chart },
    { key: 'agent', label: 'Awakening Claudia', icon: CheckCircle2, done: progress.agent },
    { key: 'page', label: 'Landing Page Launch', icon: ExternalLink, done: progress.page }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <motion.header initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sparkles className="text-purple-500 w-10 h-10 animate-pulse" />
            <h1 className="text-4xl sm:text-5xl font-bold text-gray-900">AI Lead Gen Builder</h1>
          </div>
          <p className="text-gray-600 text-lg max-w-md mx-auto">
            Drop a URL → LLM researches deep → Instant system: charts, AI agent, and a conversion-crushing landing page.
          </p>
        </motion.header>

        {/* Input */}
        <motion.section initial={{ scale: 0.98 }} animate={{ scale: 1 }} transition={{ duration: 0.4 }} className="bg-white/90 backdrop-blur-md rounded-2xl p-6 sm:p-8 shadow-lg border border-indigo-100/50 mb-6">
          <label htmlFor="url" className="block text-gray-700 font-semibold mb-3 text-base sm:text-lg">Company or Solution URL</label>
          <input
            id="url"
            type="url"
            value={companyUrl}
            onChange={(e) => setCompanyUrl(e.target.value)}
            placeholder="https://example.com"
            className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200/60 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400/80 transition-all shadow-sm hover:shadow-md"
          />
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full mt-4 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-semibold py-3 px-6 rounded-xl hover:from-purple-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-95 sm:text-base"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin w-5 h-5" />
                Diving Deep...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Generate Lead Machine
              </>
            )}
          </button>
          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="mt-4 flex items-center gap-2 bg-red-50 border border-red-200/60 text-red-700 px-4 py-3 rounded-xl text-sm shadow-sm">
                <AlertCircle size={18} />
                {error}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* Progress */}
        <AnimatePresence>
          {loading && (
            <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }} className="bg-white/90 backdrop-blur-md rounded-2xl p-6 shadow-lg border border-indigo-100/50 mb-6 overflow-hidden">
              <h3 className="text-gray-900 font-semibold mb-4 text-lg flex items-center gap-2">
                <Loader2 className="animate-spin w-5 h-5 text-purple-500" />
                Building Your Global Lead Engine
              </h3>
              <div className="space-y-3 sm:flex sm:space-y-0 sm:space-x-4 sm:items-center sm:justify-between">
                {steps.map(({ key, label, icon: Icon, done }, idx) => (
                  <motion.div
                    key={key}
                    initial={{ x: -10, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: idx * 0.1 }}
                    className={`flex-1 flex items-center gap-3 p-3 rounded-xl border transition-all ${
                      done ? 'bg-green-50 border-green-200 text-green-700' : 'bg-indigo-50 border-purple-100 text-purple-700'
                    }`}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm font-medium truncate sm:text-base">{label}</span>
                    {done && <CheckCircle2 className="ml-auto w-5 h-5 text-green-500 flex-shrink-0" />}
                  </motion.div>
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Results */}
        <AnimatePresence>
          {analysis && !loading && (
            <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="space-y-6">
              {/* Success Banner */}
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 sm:p-8 border border-green-200/60 shadow-md">
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <CheckCircle2 className="text-green-500 w-8 h-8" />
                  Lead System Deployed!
                </h2>
                <p className="text-gray-600 mb-6 text-sm sm:text-base">Powered by live web research—ready to convert globally.</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {generatedPageUrl && (
                    <a href={generatedPageUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 bg-white text-purple-600 font-semibold px-6 py-4 rounded-xl hover:bg-gray-50 transition-all shadow hover:shadow-md active:scale-95">
                      <ExternalLink size={20} />
                      View Landing Page
                    </a>
                  )}
                  {chartData && (
                    <a href="#chart" className="flex items-center justify-center gap-2 bg-purple-500 text-white font-semibold px-6 py-4 rounded-xl hover:bg-purple-600 transition-all shadow hover:shadow-md active:scale-95">
                      <ExternalLink size={20} />
                      Explore Chart Below
                    </a>
                  )}
                  <button onClick={() => navigator.clipboard.writeText(JSON.stringify(analysis, null, 2))} className="flex items-center justify-center gap-2 bg-pink-500 text-white font-semibold px-6 py-4 rounded-xl hover:bg-pink-600 transition-all shadow hover:shadow-md active:scale-95">
                    <Download size={20} />
                    Copy Research JSON
                  </button>
                </div>
              </motion.div>

              {/* Mermaid Chart */}
              {chartData && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} id="chart">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">AI Call Flow Chart (Mermaid v11)</h3>
                  <MermaidChart code={chartData.code} theme={chartData.theme} />
                </motion.div>
              )}

              {/* Snapshot + Upsell */}
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-6 shadow-md border border-indigo-100">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Company Snapshot</h3>
                  <div className="space-y-3 text-gray-700 text-sm sm:text-base">
                    <p><strong>Name:</strong> {analysis.companyName}</p>
                    <p><strong>Industry:</strong> {analysis.industry}</p>
                    <p>
                      <strong>Main Services:</strong>{' '}
                      {analysis.mainServices?.slice(0, 3).join(', ') || 'N/A'}
                      {analysis.mainServices?.length > 3 ? ' + more' : ''}
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-md border border-indigo-100">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Upsell Power Plays</h3>
                  <ul className="space-y-2 text-sm sm:text-base">
                    {analysis.upsellOpportunities?.map((opp: any, i: number) => (
                      <li key={i} className="flex justify-between items-center text-gray-700">
                        <span className="font-medium">{opp.name}</span>
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-bold">
                          {opp.estimatedValue}
                        </span>
                      </li>
                    )) || <li className="text-gray-500 italic">Research more for gems</li>}
                  </ul>
                </div>
              </motion.div>

              {/* Stats */}
              {analysis.industryStats && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl p-6 text-center shadow-md border border-purple-100">
                    <p className="text-purple-600 text-sm font-medium mb-2">Missed Calls/Week</p>
                    <p className="text-2xl sm:text-3xl font-bold text-gray-900">{analysis.industryStats.avgMissedCallsPerWeek}</p>
                  </div>
                  <div className="bg-gradient-to-br from-pink-50 to-rose-50 rounded-2xl p-6 text-center shadow-md border border-pink-100">
                    <p className="text-pink-600 text-sm font-medium mb-2">Response Bias %</p>
                    <p className="text-2xl sm:text-3xl font-bold text-gray-900">{analysis.industryStats.firstResponseBiasPercent}%</p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 text-center shadow-md border border-green-100">
                    <p className="text-green-600 text-sm font-medium mb-2">Avg Deal Size</p>
                    <p className="text-2xl sm:text-3xl font-bold text-gray-900">${analysis.industryStats.avgDealSize?.toLocaleString() || 'N/A'}</p>
                  </div>
                </motion.div>
              )}

              {/* Objections + Booking Flow */}
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white rounded-2xl p-6 shadow-md border border-indigo-100 overflow-x-auto">
                <h3 className="text-xl font-semibold text-gray-900 mb-4">Objections & Counterstrikes</h3>
                <table className="w-full text-sm sm:text-base text-gray-700 min-w-max">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 pr-4">Common Objection</th>
                      <th className="text-left py-3">Winning Response</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(analysis.overcomingObjections || {}).map(([objection, response], idx) => (
                      <motion.tr key={objection} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: idx * 0.05 }} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="py-4 pr-4 font-medium text-red-600 max-w-xs">{objection}</td>
                        <td className="py-4 text-gray-600 max-w-md">
                          <SafeText value={response} />
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>

                {analysis.initialMeetingSetup && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ delay: 0.5 }} className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="font-semibold text-gray-900 mb-2">Next: Booking Flow</h4>
                    <div className="text-gray-600 text-sm">
                      <SafeText value={analysis.initialMeetingSetup} />
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}