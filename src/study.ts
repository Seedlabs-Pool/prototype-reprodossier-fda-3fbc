export interface StudyConfig {
  rarePct: number;
  cases: number;
  runs: number;
  temp: number;
  models: string[];
}

export interface MetricRow {
  key: string;
  label: string;
  note: string;
  mean: number;
  sd: number;
  cv: number;
  ciLow: number;
  ciHigh: number;
  icc: number;
}

export interface StudyResult {
  repeatability: MetricRow[];
  reproducibility: MetricRow[];
  score: number;
  proxyScore: number;
  delta: number;
  hist: { x: number; n: number }[];
  log: string[];
  methods: string[];
  governance: string[];
}

interface MetricMeta {
  key: string;
  label: string;
  note: string;
  examMean: number;
  rareMean: number;
  examSd: number;
  rareSd: number;
  iccBase: number;
}

export const METRICS: MetricMeta[] = [
  { key: 'sem', label: 'Semantic similarity (cosine)', note: 'higher is better', examMean: 0.941, rareMean: 0.852, examSd: 0.041, rareSd: 0.088, iccBase: 0.92 },
  { key: 'rouge', label: 'ROUGE-L (F1)', note: 'higher is better', examMean: 0.712, rareMean: 0.574, examSd: 0.083, rareSd: 0.121, iccBase: 0.88 },
  { key: 'bleu', label: 'BLEU-4', note: 'higher is better', examMean: 0.418, rareMean: 0.297, examSd: 0.072, rareSd: 0.104, iccBase: 0.85 },
  { key: 'lev', label: 'Normalized Levenshtein distance', note: 'lower is better', examMean: 0.118, rareMean: 0.216, examSd: 0.036, rareSd: 0.079, iccBase: 0.9 },
];

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function rowsFor(cfg: StudyConfig, rnd: () => number, repro: boolean): MetricRow[] {
  const rare = cfg.rarePct / 100;
  const tempF = 1 + cfg.temp * (repro ? 1.15 : 0.85);
  const modelF = repro ? 1 + 0.22 * Math.max(0, cfg.models.length - 1) : 1;
  const n = repro ? cfg.cases * Math.max(1, cfg.models.length) : cfg.cases * cfg.runs;
  return METRICS.map((m) => {
    const mean = m.examMean * (1 - rare) + m.rareMean * rare;
    const sd0 = Math.sqrt(
      m.examSd * m.examSd * (1 - rare) +
        m.rareSd * m.rareSd * rare +
        rare * (1 - rare) * (m.examMean - m.rareMean) ** 2
    );
    const jitter = 0.94 + rnd() * 0.12;
    const sd = sd0 * tempF * modelF * jitter;
    const cv = sd / Math.abs(mean);
    const ci = (1.96 * sd) / Math.sqrt(n);
    const icc = clamp(
      m.iccBase - 0.35 * (tempF - 1) - (repro ? 0.08 : 0) - 0.1 * (modelF - 1) + (rnd() - 0.5) * 0.02,
      0.05,
      0.99
    );
    return { key: m.key, label: m.label, note: m.note, mean, sd, cv, ciLow: mean - ci, ciHigh: mean + ci, icc };
  });
}

function composite(rows: MetricRow[]): number {
  const sem = rows.find((r) => r.key === 'sem') as MetricRow;
  const lev = rows.find((r) => r.key === 'lev') as MetricRow;
  const rg = rows.find((r) => r.key === 'rouge') as MetricRow;
  const avgCv = rows.reduce((s, r) => s + r.cv, 0) / rows.length;
  return Math.round(
    100 * (0.5 * sem.mean + 0.18 * (1 - lev.mean) + 0.14 * rg.mean + 0.18 * Math.max(0, 1 - 1.8 * avgCv))
  );
}

function histogram(rnd: () => number, mean: number, sd: number, cases: number): { x: number; n: number }[] {
  const bins = 18;
  const lo = 0.55;
  const hi = 1.0;
  const w = (hi - lo) / bins;
  const counts = new Array(bins).fill(0);
  for (let i = 0; i < cases; i++) {
    const u1 = Math.max(1e-9, rnd());
    const u2 = rnd();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const v = clamp(mean + z * sd, lo, hi - 1e-6);
    counts[Math.floor((v - lo) / w)] += 1;
  }
  return counts.map((n, i) => ({ x: lo + (i + 0.5) * w, n }));
}

export function runStudy(cfg: StudyConfig): StudyResult {
  const seed = hashStr(
    [cfg.rarePct, cfg.cases, cfg.runs, cfg.temp, cfg.models.length, cfg.models.slice().sort().join(',')].join('|')
  );
  const rnd = mulberry32(seed);
  const repeatability = rowsFor(cfg, rnd, false);
  const reproducibility = rowsFor(cfg, rnd, true);
  const score = composite(repeatability);

  const proxyCfg: StudyConfig = { ...cfg, rarePct: 6, temp: 0, models: [cfg.models[0] || 'Aurora-Med 4'] };
  const proxyScore = composite(rowsFor(proxyCfg, mulberry32(seed + 7), false));

  const sem = repeatability.find((r) => r.key === 'sem') as MetricRow;
  const semRepro = reproducibility.find((r) => r.key === 'sem') as MetricRow;
  const hist = histogram(mulberry32(seed + 11), sem.mean, sem.sd, Math.min(cfg.cases, 600));

  const exam = Math.round(cfg.cases * (1 - cfg.rarePct / 100));
  const rareC = cfg.cases - exam;
  const delta = proxyScore - score;

  const log = [
    `00:00.3  Case set loaded — ${cfg.cases} intended-use cases (${exam} exam-style, ${rareC} real-world rare-disease)`,
    `00:01.1  Model manifest pinned: ${cfg.models.join(', ')} — weight hashes logged to audit trail`,
    `00:02.6  Repeatability arm: ${cfg.runs} repeated runs per case at T = ${cfg.temp.toFixed(1)}`,
    `00:09.8  Reproducibility arm: cross-model + prompt-paraphrase sweep (${cfg.models.length} model${cfg.models.length > 1 ? 's' : ''})`,
    '00:23.4  Scoring 4 metrics per run: semantic similarity, ROUGE-L, BLEU-4, normalized Levenshtein',
    '00:51.2  Per-case variance components estimated; ICC(2,1) computed per metric',
    '01:12.7  llmReproScore composite applied (human-rater validated: ρ = 0.88 repeatability, 0.66 reproducibility)',
    '01:24.9  Benchmark-proxy comparison scored on exam-style mix only',
    '01:33.0  Rendering submission tables, methods write-up, governance summary',
    '01:36.8  Evidence pack ready — 8 statistical tables, 1 methods section, 1 governance one-pager',
  ];

  const methods = [
    `Analytical repeatability and reproducibility were assessed on the product's intended-use population of ${cfg.cases} cases (${exam} standardized exam-style items and ${rareC} real-world rare-disease presentations), rather than on public benchmark proxies. Repeatability was operationalized, per FDA usage, as agreement between repeated runs of the same model on the same inputs (${cfg.runs} runs per case, generation temperature ${cfg.temp.toFixed(1)}). Reproducibility was assessed as agreement across ${cfg.models.length > 1 ? `${cfg.models.length} models` : 'model variants'}, prompt paraphrases, and generation settings.`,
    `Four metrics were computed per case and aggregated: semantic similarity (sentence-embedding cosine), ROUGE-L, BLEU-4, and normalized Levenshtein distance. Per-metric means, standard deviations, coefficients of variation, 95% confidence intervals, and ICC(2,1) are reported in Tables 1 and 2. The composite llmReproScore summarizes precision on a 0–100 scale and has been validated against human raters (Spearman ρ = 0.88 for repeatability, 0.66 for reproducibility).`,
    `Because measured variability differs significantly between exam-style and real-world rare-disease cases, precision claims are reported for the intended-use mix as configured here and stratified by case type. A comparison against an exam-style benchmark proxy is included to quantify the overstatement that would result from defending claims on generic benchmark data (${delta} points on this mix).`,
  ];

  const governance = [
    `Precision on the intended-use mix: llmReproScore ${score}/100; semantic-similarity ICC ${sem.icc.toFixed(2)} (repeatability) and ${semRepro.icc.toFixed(2)} (reproducibility).`,
    `Variability is concentrated in real-world rare-disease cases (${rareC} of ${cfg.cases} cases); exam-style precision should not be extrapolated to deployment.`,
    `Benchmark-proxy overstatement of ${delta} points — generic benchmark claims are not defensible for this intended use.`,
    `Recommended guardrail: lock generation settings (T = ${cfg.temp.toFixed(1)}) and re-run the evidence pack on every model-weight update before release.`,
  ];

  return { repeatability, reproducibility, score, proxyScore, delta, hist, log, methods, governance };
}
