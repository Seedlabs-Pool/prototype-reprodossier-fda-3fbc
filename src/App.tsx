import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  C,
  Card,
  Logo,
  IconCheck,
  IconDoc,
  IconShield,
  IconFlask,
  IconLayers,
  IconPlay,
  IconArrow,
  IconAlert,
} from './ui';
import { runStudy, type StudyConfig, type StudyResult, type MetricRow } from './study';

const MODELS = ['Aurora-Med 4', 'Cortex 2.5 Pro', 'Llama-3.1-70B', 'Mixtral-8x22B'];
const CASE_OPTIONS = [120, 240, 518];
const RUN_OPTIONS = [3, 5, 10];
const TEMP_OPTIONS = [0, 0.3, 0.7, 1];
const PRESETS = [
  { name: 'Exam-heavy triage aid', rarePct: 15 },
  { name: 'Clinical answer engine', rarePct: 35 },
  { name: 'Rare-disease consult tool', rarePct: 70 },
];

const wrap: React.CSSProperties = { maxWidth: 1120, margin: '0 auto', padding: '0 20px' };
const labelS: React.CSSProperties = { fontSize: 14, fontWeight: 700, color: C.ink };
const btnPrimary: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  background: C.accent,
  color: '#fff',
  border: 'none',
  borderRadius: 10,
  padding: '13px 22px',
  fontSize: 16,
  fontWeight: 600,
  cursor: 'pointer',
};
const btnGhost: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  background: 'transparent',
  color: C.accentDark,
  border: `1.5px solid ${C.accent}`,
  borderRadius: 10,
  padding: '11px 20px',
  fontSize: 16,
  fontWeight: 600,
  cursor: 'pointer',
};

function Chip({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'warn' | 'good' }) {
  const tones: Record<string, React.CSSProperties> = {
    neutral: { background: C.accentSoft, color: C.accentDark },
    good: { background: '#E7F4EC', color: C.good },
    warn: { background: C.warnSoft, color: C.warn },
  };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 999, padding: '5px 12px', fontSize: 13.5, fontWeight: 600, ...tones[tone] }}>
      {children}
    </span>
  );
}

function Segmented({
  label,
  options,
  value,
  onChange,
  toLabel,
}: {
  label: string;
  options: number[];
  value: number;
  onChange: (v: number) => void;
  toLabel?: (v: number) => string;
}) {
  return (
    <div>
      <div style={labelS}>{label}</div>
      <div role='group' aria-label={label} style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        {options.map((o) => {
          const active = o === value;
          return (
            <button
              key={o}
              type='button'
              aria-pressed={active}
              onClick={() => onChange(o)}
              style={{
                padding: '7px 13px',
                borderRadius: 8,
                border: `1.5px solid ${active ? C.accent : C.line}`,
                background: active ? C.accent : C.surface,
                color: active ? '#fff' : C.ink,
                fontSize: 14.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {toLabel ? toLabel(o) : String(o)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StatTable({ rows, caption }: { rows: MetricRow[]; caption: string }) {
  const th: React.CSSProperties = {
    padding: '10px 12px',
    fontSize: 12.5,
    fontWeight: 700,
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    borderBottom: `2px solid ${C.line}`,
    whiteSpace: 'nowrap',
  };
  const td: React.CSSProperties = { padding: '12px', borderBottom: `1px solid ${C.line}`, fontSize: 15, whiteSpace: 'nowrap' };
  return (
    <div>
      <div
        style={{
          overflowX: 'auto',
          borderRadius: 12,
          border: `1px solid ${C.line}`,
          background: C.surface,
          padding: '0 4px 2px',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620 }}>
          <thead>
            <tr style={{ background: '#F8FAFB' }}>
              <th style={{ ...th, textAlign: 'left' }}>Metric</th>
              <th style={{ ...th, textAlign: 'right' }}>Mean</th>
              <th style={{ ...th, textAlign: 'right' }}>SD</th>
              <th style={{ ...th, textAlign: 'right' }}>CV</th>
              <th style={{ ...th, textAlign: 'right' }}>95% CI</th>
              <th style={{ ...th, textAlign: 'right' }}>ICC(2,1)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td style={{ ...td, textAlign: 'left' }}>
                  <div style={{ fontWeight: 600 }}>{r.label}</div>
                  <div style={{ fontSize: 12.5, color: C.muted }}>{r.note}</div>
                </td>
                <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{r.mean.toFixed(3)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{r.sd.toFixed(3)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{(r.cv * 100).toFixed(1)}%</td>
                <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  [{r.ciLow.toFixed(3)}, {r.ciHigh.toFixed(3)}]
                </td>
                <td style={{ ...td, textAlign: 'right', fontWeight: 600, color: r.icc >= 0.75 ? C.good : C.warn }}>
                  {r.icc.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 13.5, color: C.muted, margin: '10px 2px 0' }}>{caption}</p>
    </div>
  );
}

function Gauge({ score }: { score: number }) {
  const r = 52;
  const circ = 2 * Math.PI * r;
  return (
    <svg width='140' height='140' viewBox='0 0 140 140' role='img' aria-label={`llmReproScore ${score} out of 100`}>
      <circle cx='70' cy='70' r={r} fill='none' stroke='#E3EAEF' strokeWidth='12' />
      <circle
        cx='70'
        cy='70'
        r={r}
        fill='none'
        stroke={C.accent}
        strokeWidth='12'
        strokeLinecap='round'
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - score / 100)}
        transform='rotate(-90 70 70)'
      />
      <text x='70' y='68' textAnchor='middle' fontSize='30' fontWeight='700' fill={C.ink}>
        {score}
      </text>
      <text x='70' y='90' textAnchor='middle' fontSize='11.5' fill={C.muted}>
        llmReproScore
      </text>
    </svg>
  );
}

function BarRow({ label, value, color, sub }: { label: string; value: number; color: string; sub?: string }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14.5, marginBottom: 6, gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 600 }}>{label}</span>
        <span style={{ fontWeight: 700, color }}>{value}/100</span>
      </div>
      <div style={{ height: 12, background: '#E9EEF2', borderRadius: 999, overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, height: '100%', background: color, borderRadius: 999 }} />
      </div>
      {sub ? <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>{sub}</div> : null}
    </div>
  );
}

function Histogram({ hist }: { hist: { x: number; n: number }[] }) {
  const max = Math.max(1, ...hist.map((h) => h.n));
  return (
    <div>
      <div
        style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 130, marginTop: 8 }}
        role='img'
        aria-label='Distribution of per-case semantic similarity scores across the intended-use case set'
      >
        {hist.map((h, i) => (
          <div
            key={i}
            title={`${h.x.toFixed(2)} — ${h.n} cases`}
            style={{
              flex: 1,
              height: `${Math.max(2, (h.n / max) * 100)}%`,
              background: h.x < 0.75 ? '#D97706' : C.accent,
              borderRadius: '3px 3px 0 0',
            }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: C.muted, marginTop: 6 }}>
        <span>0.55</span>
        <span>0.78</span>
        <span>1.00</span>
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13, color: C.muted, marginTop: 10 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: C.accent, display: 'inline-block' }} />
          Consistent cases (≥ 0.75)
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: '#D97706', display: 'inline-block' }} />
          Weak cases (&lt; 0.75)
        </span>
      </div>
    </div>
  );
}

const MAPPING: string[][] = [
  [
    'Repeatability study (same model, same inputs, k repeated runs)',
    '“Repeatability of measurements” — precision under identical conditions',
    '510(k) / De Novo — Performance Testing (bench) section',
  ],
  [
    'Reproducibility study (across models, prompts, generation settings)',
    '“Reproducibility of the device” across operating conditions',
    'De Novo — Description of Testing; Design Control file',
  ],
  [
    'Intended-use case mix (exam-style vs real-world rare disease)',
    'Representativeness of test samples for the stated indication',
    'Sample description annex; intended-use statement cross-reference',
  ],
  [
    'llmReproScore composite plus per-metric statistical tables',
    'Summary precision claim with statistical support',
    'Executive summary; device summary table',
  ],
  [
    'Run manifests, seeds, prompts, model-weight hashes',
    'Reproducible test protocol and records',
    'Design History File; audit and inspection response',
  ],
];

const DELIVERABLES = [
  {
    icon: IconDoc,
    title: 'Submission tables pack',
    body: 'Eight FDA-formatted statistical tables — per-metric mean, SD, CV, 95% CI and ICC — for the repeatability and reproducibility arms.',
  },
  {
    icon: IconFlask,
    title: 'Methods write-up',
    body: 'A paste-ready analytical validation section written in FDA precision and reproducibility terminology, with limitations stated plainly.',
  },
  {
    icon: IconShield,
    title: 'Governance one-pager',
    body: 'A CHAI-style summary for health-system AI review committees: what was measured, where variability lives, and recommended guardrails.',
  },
  {
    icon: IconLayers,
    title: 'Audit trail',
    body: 'Case manifests, prompts, seeds, model-weight hashes and run logs — every number in the pack traces back to an inspectable run.',
  },
];

const VALIDATION = [
  { v: 'ρ = 0.88', l: 'Repeatability score agreement with human raters (Spearman)' },
  { v: 'ρ = 0.66', l: 'Reproducibility score agreement with human raters' },
  { v: '518 + 90', l: 'USMLE questions plus UDN rare-disease cases in the method study' },
  { v: '4 metrics', l: 'Semantic and internal metrics computed on every case' },
];

type TabId = 'rep' | 'repro' | 'methods' | 'gov';
const TABS: { id: TabId; label: string }[] = [
  { id: 'rep', label: 'Repeatability table' },
  { id: 'repro', label: 'Reproducibility table' },
  { id: 'methods', label: 'Methods write-up' },
  { id: 'gov', label: 'Governance summary' },
];

export default function App() {
  const [rarePct, setRarePct] = useState(35);
  const [cases, setCases] = useState(240);
  const [runs, setRuns] = useState(5);
  const [temp, setTemp] = useState(0.3);
  const [models, setModels] = useState<string[]>([MODELS[0], MODELS[1]]);
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<StudyResult | null>(null);
  const [tab, setTab] = useState<TabId>('rep');
  const timer = useRef<number | null>(null);
  const studyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, []);

  const startRun = useCallback(
    (override?: Partial<StudyConfig>) => {
      const cfg: StudyConfig = { rarePct, cases, runs, temp, models, ...override };
      if (cfg.models.length === 0) return;
      const res = runStudy(cfg);
      setResult(res);
      setProgress(0);
      setPhase('running');
      setTab('rep');
      if (studyRef.current) studyRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (timer.current) window.clearInterval(timer.current);
      let p = 0;
      timer.current = window.setInterval(() => {
        p = Math.min(100, p + 4 + Math.random() * 9);
        setProgress(p);
        if (p >= 100) {
          if (timer.current) window.clearInterval(timer.current);
          timer.current = null;
          setPhase('done');
        }
      }, 130);
    },
    [rarePct, cases, runs, temp, models]
  );

  const examCount = Math.round(cases * (1 - rarePct / 100));
  const rareCount = cases - examCount;
  const visibleLog = result ? result.log.slice(0, Math.max(1, Math.round((progress / 100) * result.log.length))) : [];
  const semRep = result?.repeatability.find((r) => r.key === 'sem');
  const semRepro = result?.reproducibility.find((r) => r.key === 'sem');

  const navLink: React.CSSProperties = {
    background: 'none',
    border: 'none',
    color: C.muted,
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    padding: '6px 2px',
  };

  return (
    <div style={{ background: C.bg, color: C.ink, fontSize: 16, lineHeight: 1.55 }}>
      <style>{`
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
        input[type='range'] { accent-color: #0B6E6E; }
        :focus-visible { outline: 3px solid #0B6E6E; outline-offset: 2px; }
      `}</style>

      {/* Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'rgba(255,255,255,0.94)',
          borderBottom: `1px solid ${C.line}`,
          backdropFilter: 'blur(8px)',
        }}
      >
        <div style={{ ...wrap, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '12px 20px' }}>
          <Logo />
          <div style={{ marginRight: 'auto' }}>
            <div style={{ fontWeight: 800, fontSize: 17, letterSpacing: -0.2, lineHeight: 1.1 }}>ReproDossier</div>
            <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.3 }}>FDA-aligned repeatability evidence packs</div>
          </div>
          <nav style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center' }} aria-label='Sections'>
            <button style={navLink} onClick={() => studyRef.current?.scrollIntoView({ behavior: 'smooth' })}>Study builder</button>
            <a href='#mapping' style={{ ...navLink, textDecoration: 'none' }}>FDA mapping</a>
            <a href='#deliverables' style={{ ...navLink, textDecoration: 'none' }}>Deliverables</a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section style={{ background: `linear-gradient(180deg, ${C.accentSoft} 0%, #FFFFFF 72%)`, borderBottom: `1px solid ${C.line}` }}>
        <div style={{ ...wrap, padding: '64px 20px 56px', maxWidth: 900 }}>
          <Chip>MedTech regulatory affairs · analytical validation for LLM clinical products</Chip>
          <h1
            style={{
              fontSize: 'clamp(30px, 5.2vw, 46px)',
              lineHeight: 1.12,
              fontWeight: 800,
              letterSpacing: -0.5,
              margin: '18px 0 16px',
              maxWidth: 780,
            }}
          >
            Precision evidence for your LLM clinical product — measured on your intended-use cases, not public benchmarks.
          </h1>
          <p style={{ fontSize: 'clamp(16px, 2vw, 19px)', color: C.muted, margin: '0 0 26px', maxWidth: 680 }}>
            ReproDossier runs FDA-terminology repeatability and reproducibility studies on your case mix and turns them into
            submission-ready statistical tables, a methods write-up, and a governance summary.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <button data-cta style={btnPrimary} onClick={() => startRun()}>
              <IconPlay size={17} />
              Generate a sample evidence pack
            </button>
            <a href='#mapping' style={{ ...btnGhost, textDecoration: 'none' }}>
              See how it maps to FDA language
              <IconArrow size={16} />
            </a>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 26 }}>
            <Chip tone='good'>
              <IconCheck size={14} />
              Validated vs human raters: ρ = 0.88
            </Chip>
            <Chip>518 USMLE + 90 UDN rare-disease cases in the method study</Chip>
            <Chip>Maps to 510(k) / De Novo precision language</Chip>
          </div>
        </div>
      </section>

      {/* Study builder */}
      <section ref={studyRef} id='study' style={{ ...wrap, padding: '56px 20px 24px' }}>
        <h2 style={{ fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 800, letterSpacing: -0.3, margin: '0 0 8px' }}>
          Configure an analytical validation study
        </h2>
        <p style={{ color: C.muted, margin: '0 0 24px', maxWidth: 660 }}>
          Set the intended-use case mix, run count, generation settings and models. The study runs on your deployment
          population — the point regulators care about most.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, alignItems: 'start' }}>
          {/* Config panel */}
          <Card>
            <div style={{ marginBottom: 18 }}>
              <div style={labelS}>Presets</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type='button'
                    onClick={() => setRarePct(p.rarePct)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: 999,
                      border: `1.5px solid ${rarePct === p.rarePct ? C.accent : C.line}`,
                      background: rarePct === p.rarePct ? C.accentSoft : C.surface,
                      color: rarePct === p.rarePct ? C.accentDark : C.ink,
                      fontSize: 13.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 18 }}>
              <label htmlFor='mix' style={labelS}>
                Real-world rare-disease share of case mix
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
                <input
                  id='mix'
                  type='range'
                  min={0}
                  max={100}
                  step={5}
                  value={rarePct}
                  onChange={(e) => setRarePct(Number(e.target.value))}
                  style={{ flex: 1, minWidth: 170 }}
                />
                <strong style={{ fontSize: 17, minWidth: 48, textAlign: 'right' }}>{rarePct}%</strong>
              </div>
              <p style={{ fontSize: 13.5, color: C.muted, margin: '6px 0 0' }}>
                {examCount} exam-style · {rareCount} real-world rare-disease cases
              </p>
            </div>

            <div style={{ marginBottom: 18 }}>
              <Segmented label='Cases in the study' options={CASE_OPTIONS} value={cases} onChange={setCases} />
              <p style={{ fontSize: 13, color: C.muted, margin: '6px 0 0' }}>518 mirrors the published validation study.</p>
            </div>

            <div style={{ marginBottom: 18 }}>
              <Segmented label='Repeated runs per case (repeatability arm)' options={RUN_OPTIONS} value={runs} onChange={setRuns} />
            </div>

            <div style={{ marginBottom: 18 }}>
              <Segmented
                label='Generation temperature'
                options={TEMP_OPTIONS}
                value={temp}
                onChange={setTemp}
                toLabel={(v) => `T = ${v.toFixed(1)}`}
              />
            </div>

            <div>
              <div style={labelS}>Models in the reproducibility arm</div>
              <div style={{ display: 'grid', gap: 8, marginTop: 6 }}>
                {MODELS.map((m) => (
                  <label
                    key={m}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 15,
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: `1px solid ${C.line}`,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type='checkbox'
                      checked={models.includes(m)}
                      onChange={(e) =>
                        setModels((prev) => (e.target.checked ? [...prev, m] : prev.filter((x) => x !== m)))
                      }
                      style={{ width: 16, height: 16, accentColor: C.accent }}
                    />
                    <span>{m}</span>
                  </label>
                ))}
              </div>
              {models.length === 0 ? (
                <p style={{ fontSize: 13.5, color: C.warn, margin: '8px 0 0', display: 'flex', gap: 6, alignItems: 'center' }}>
                  <IconAlert size={15} /> Select at least one model to run the study.
                </p>
              ) : null}
            </div>

            <button
              data-cta
              type='button'
              onClick={() => startRun()}
              disabled={phase === 'running' || models.length === 0}
              style={{
                ...btnPrimary,
                width: '100%',
                justifyContent: 'center',
                marginTop: 20,
                opacity: phase === 'running' || models.length === 0 ? 0.55 : 1,
                cursor: phase === 'running' || models.length === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              <IconPlay size={16} />
              {phase === 'running' ? 'Running study…' : 'Generate evidence pack'}
            </button>
          </Card>

          {/* Results panel */}
          <div>
            {phase === 'idle' ? (
              <Card style={{ minHeight: 320, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ color: C.accent, marginBottom: 12 }}>
                  <IconFlask size={30} />
                </div>
                <h3 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 10px' }}>Your evidence pack appears here</h3>
                <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'grid', gap: 10, color: C.muted, fontSize: 15 }}>
                  {[
                    'llmReproScore composite with per-metric statistical tables',
                    'Repeatability and reproducibility arms in FDA terminology',
                    'Benchmark-proxy gap: how much generic claims overstate precision',
                    'Paste-ready methods write-up and governance one-pager',
                  ].map((t) => (
                    <li key={t} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <span style={{ color: C.accent, flexShrink: 0, marginTop: 2 }}>
                        <IconCheck size={16} />
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}

            {phase === 'running' && result ? (
              <Card>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 17 }}>Analytical validation study — running</strong>
                  <span style={{ fontWeight: 700, color: C.accentDark }}>{Math.round(progress)}%</span>
                </div>
                <div
                  role='progressbar'
                  aria-valuenow={Math.round(progress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label='Study progress'
                  style={{ height: 8, background: '#E6EBF0', borderRadius: 999, marginTop: 12, overflow: 'hidden' }}
                >
                  <div style={{ width: `${progress}%`, height: '100%', background: C.accent, borderRadius: 999, transition: 'width 0.12s linear' }} />
                </div>
                <div
                  aria-live='polite'
                  style={{
                    background: C.dark,
                    color: '#D7F5EF',
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                    fontSize: 12.5,
                    lineHeight: 1.7,
                    padding: 14,
                    borderRadius: 10,
                    marginTop: 14,
                    maxHeight: 220,
                    overflowY: 'auto',
                  }}
                >
                  {visibleLog.map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
              </Card>
            ) : null}

            {phase === 'done' && result ? (
              <div style={{ display: 'grid', gap: 20 }}>
                <Card>
                  <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
                    <Gauge score={result.score} />
                    <div style={{ flex: 1, minWidth: 250 }}>
                      <h3 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 8px' }}>Evidence pack summary</h3>
                      <p style={{ color: C.muted, margin: '0 0 14px', fontSize: 15 }}>
                        Composite precision on your intended-use mix, scored with the human-rater-validated llmReproScore
                        method. Variability is dominated by real-world rare-disease cases — exactly what a generic
                        benchmark would hide.
                      </p>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <Chip tone={semRep && semRep.icc >= 0.75 ? 'good' : 'warn'}>
                          Repeatability ICC {semRep ? semRep.icc.toFixed(2) : '—'} (semantic)
                        </Chip>
                        <Chip tone={semRepro && semRepro.icc >= 0.75 ? 'good' : 'warn'}>
                          Reproducibility ICC {semRepro ? semRepro.icc.toFixed(2) : '—'} (semantic)
                        </Chip>
                        <Chip tone='warn'>
                          <IconAlert size={14} />
                          Benchmark proxy overstates by {result.delta} pts
                        </Chip>
                      </div>
                    </div>
                  </div>
                </Card>

                <Card>
                  <div role='tablist' aria-label='Evidence pack views' style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
                    {TABS.map((t) => (
                      <button
                        key={t.id}
                        role='tab'
                        aria-selected={tab === t.id}
                        onClick={() => setTab(t.id)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: 8,
                          border: `1.5px solid ${tab === t.id ? C.accent : C.line}`,
                          background: tab === t.id ? C.accent : C.surface,
                          color: tab === t.id ? '#fff' : C.ink,
                          fontSize: 14,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  {tab === 'rep' ? (
                    <StatTable
                      rows={result.repeatability}
                      caption={`Table 1. Repeatability — same model, same inputs, k = ${runs} repeated runs at T = ${temp.toFixed(1)}. FDA precision language: “repeatability of measurements under identical conditions.”`}
                    />
                  ) : null}
                  {tab === 'repro' ? (
                    <StatTable
                      rows={result.reproducibility}
                      caption={`Table 2. Reproducibility — across ${models.length > 1 ? `${models.length} models` : 'model variants'}, prompt paraphrases and generation settings. FDA language: “reproducibility of the device across operating conditions.”`}
                    />
                  ) : null}
                  {tab === 'methods' ? (
                    <div>
                      <div style={{ marginBottom: 12 }}>
                        <Chip>Copy-ready for 510(k) Section 5 — Performance Testing</Chip>
                      </div>
                      <div
                        style={{
                          borderLeft: `3px solid ${C.accent}`,
                          paddingLeft: 16,
                          display: 'grid',
                          gap: 14,
                          fontSize: 15,
                          color: C.ink,
                        }}
                      >
                        {result.methods.map((p, i) => (
                          <p key={i} style={{ margin: 0 }}>
                            {p}
                          </p>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {tab === 'gov' ? (
                    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 }}>
                      {result.governance.map((g, i) => (
                        <li key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 15 }}>
                          <span style={{ color: C.accent, flexShrink: 0, marginTop: 3 }}>
                            <IconCheck size={16} />
                          </span>
                          {g}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </Card>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
                  <Card>
                    <h4 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 4px' }}>Per-case semantic similarity</h4>
                    <p style={{ fontSize: 13.5, color: C.muted, margin: '0 0 6px' }}>
                      Distribution across the intended-use case set — the weak tail is where precision claims fail.
                    </p>
                    <Histogram hist={result.hist} />
                  </Card>
                  <Card>
                    <h4 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 14px' }}>Intended-use vs benchmark proxy</h4>
                    <BarRow label='Your intended-use mix' value={result.score} color={C.accent} sub='Measured on the configured case mix' />
                    <BarRow
                      label='Exam-style benchmark proxy'
                      value={result.proxyScore}
                      color='#7C8B98'
                      sub='What a public-benchmark claim would report'
                    />
                    <p style={{ fontSize: 14, color: C.muted, margin: '6px 0 0' }}>
                      Generic benchmark precision overstates performance on this mix by{' '}
                      <strong style={{ color: C.warn }}>{result.delta} points</strong> — the exact gap a regulator will
                      probe in the analytical validation section.
                    </p>
                  </Card>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* FDA mapping */}
      <section id='mapping' style={{ ...wrap, padding: '56px 20px' }}>
        <h2 style={{ fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 800, letterSpacing: -0.3, margin: '0 0 8px' }}>
          Built in FDA terminology from the first keystroke
        </h2>
        <p style={{ color: C.muted, margin: '0 0 24px', maxWidth: 680 }}>
          The underlying method deliberately follows US FDA usage of “repeatability” and “reproducibility,” so every
          output drops into device-submission language without a translation step.
        </p>
        <div
          style={{
            overflowX: 'auto',
            border: `1px solid ${C.line}`,
            borderRadius: 14,
            background: C.surface,
            padding: '0 4px 2px',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 660 }}>
            <thead>
              <tr style={{ background: '#F8FAFB' }}>
                {['ReproDossier output', 'FDA terminology it maps to', 'Where it lands in the submission'].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: 'left',
                      padding: '12px 14px',
                      fontSize: 12.5,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: 0.4,
                      color: C.muted,
                      borderBottom: `2px solid ${C.line}`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MAPPING.map((r, i) => (
                <tr key={i}>
                  <td style={{ padding: 14, borderBottom: `1px solid ${C.line}`, fontSize: 15, fontWeight: 600, verticalAlign: 'top' }}>{r[0]}</td>
                  <td style={{ padding: 14, borderBottom: `1px solid ${C.line}`, fontSize: 15, verticalAlign: 'top' }}>{r[1]}</td>
                  <td style={{ padding: 14, borderBottom: `1px solid ${C.line}`, fontSize: 15, color: C.muted, verticalAlign: 'top' }}>{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deliverables */}
      <section id='deliverables' style={{ ...wrap, padding: '8px 20px 56px' }}>
        <h2 style={{ fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 800, letterSpacing: -0.3, margin: '0 0 8px' }}>
          What lands in your regulatory file
        </h2>
        <p style={{ color: C.muted, margin: '0 0 24px', maxWidth: 680 }}>
          One study run produces everything a 510(k) / De Novo analytical validation section and an internal review
          committee both need.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 20 }}>
          {DELIVERABLES.map((d) => (
            <Card key={d.title}>
              <div style={{ color: C.accent, marginBottom: 10 }}>
                <d.icon size={26} />
              </div>
              <h3 style={{ fontSize: 17.5, fontWeight: 700, margin: '0 0 8px' }}>{d.title}</h3>
              <p style={{ fontSize: 15, color: C.muted, margin: 0 }}>{d.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Validation */}
      <section style={{ background: C.dark, color: '#F2F7F6', padding: '56px 20px' }}>
        <div style={{ ...wrap }}>
          <h2 style={{ fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 800, letterSpacing: -0.3, margin: '0 0 8px', color: '#FFFFFF' }}>
            Validated science, operationalized
          </h2>
          <p style={{ color: C.darkMuted, margin: '0 0 30px', maxWidth: 680, fontSize: 16.5 }}>
            The methodology is published, packaged as llmReproScore, and demonstrated on exactly the evidence mix
            regulators ask for — so the service is an operational wrapper, not new research.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
            {VALIDATION.map((s) => (
              <div
                key={s.l}
                style={{
                  border: `1px solid ${C.darkLine}`,
                  borderRadius: 14,
                  padding: 20,
                  background: 'rgba(255,255,255,0.03)',
                }}
              >
                <div style={{ fontSize: 30, fontWeight: 800, color: '#5EEAD4', letterSpacing: -0.5 }}>{s.v}</div>
                <div style={{ fontSize: 15, color: C.darkMuted, marginTop: 6, lineHeight: 1.45 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section style={{ ...wrap, padding: '56px 20px 32px' }}>
        <Card style={{ textAlign: 'center', padding: '40px 24px' }}>
          <h2 style={{ fontSize: 'clamp(22px, 3vw, 28px)', fontWeight: 800, letterSpacing: -0.3, margin: '0 0 10px' }}>
            Bring your intended-use case set
          </h2>
          <p style={{ color: C.muted, margin: '0 auto 22px', maxWidth: 560, fontSize: 16 }}>
            Most teams run their first evidence pack in under a day. Start with the sample study above, then swap in your
            own deployment population.
          </p>
          <button data-cta style={btnPrimary} onClick={() => startRun()}>
            <IconPlay size={17} />
            Run the sample evidence pack
          </button>
        </Card>
      </section>

      <footer style={{ borderTop: `1px solid ${C.line}`, padding: '24px 20px' }}>
        <div style={{ ...wrap, display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', color: C.muted, fontSize: 14 }}>
          <Logo size={26} />
          <span>
            ReproDossier — analytical validation evidence for LLM-based clinical products. Prototype: all study data is
            simulated locally.
          </span>
        </div>
      </footer>
    </div>
  );
}
