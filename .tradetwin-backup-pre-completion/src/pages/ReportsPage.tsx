import { Download, FileJson, FileSpreadsheet, FileText } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionNotice } from '../components/ui/SectionNotice';
import {
  LEARNING_MODULES,
  SAMPLE_REPORTS,
  TRUST_SAMPLE_CASES,
  TWIN_PROFILES,
} from '../data/simulatedData';
import type { ReportCategory, SampleReport } from '../types';
import { downloadTextFile } from '../utils/format';
import { runDeterministicRiskSimulation } from '../utils/simulation';

const CATEGORIES: ('All' | ReportCategory)[] = ['All', 'Simulation', 'Trust', 'Risk', 'Learning'];

function buildSimulatedExport(report: SampleReport): { filename: string; content: string; mime: string } {
  if (report.id === 'rep-01') {
    const balanced = TWIN_PROFILES.find((p) => p.id === 'balanced') ?? TWIN_PROFILES[1];
    const header = 'period,baseline_simulated,twin_simulated,drawdown_pct_simulated,note';
    const rows = balanced.series.map(
      (r) => `${r.period},${r.baseline},${r.twin},${r.drawdown},"SIMULATED_DEMO_DATA"`,
    );
    return {
      filename: 'tradetwin-balanced-twin-simulated.csv',
      content: [header, ...rows].join('\n'),
      mime: 'text/csv;charset=utf-8',
    };
  }

  if (report.id === 'rep-02') {
    return {
      filename: 'tradetwin-trust-fixtures-simulated.json',
      content: JSON.stringify(
        {
          disclaimer: 'SIMULATED STATIC FIXTURES ONLY. NOT LIVE VERIFICATION.',
          exportedAt: new Date().toISOString(),
          cases: TRUST_SAMPLE_CASES,
        },
        null,
        2,
      ),
      mime: 'application/json;charset=utf-8',
    };
  }

  if (report.id === 'rep-03') {
    const output = runDeterministicRiskSimulation({
      initialCapital: 100000,
      exposurePct: 60,
      leverage: 1.25,
      volatilityShockPct: 18,
      trustThreshold: 70,
      stopLossPct: 8,
    });
    const header = 'scenario,projected_pnl_simulated,benchmark_pnl_simulated,note';
    const rows = output.scenarioBars.map(
      (b) => `"${b.scenario}",${b.projectedPnl},${b.benchmarkPnl},"DETERMINISTIC_FORMULA_SIMULATION"`,
    );
    return {
      filename: 'tradetwin-risk-stress-template.csv',
      content: [header, ...rows].join('\n'),
      mime: 'text/csv;charset=utf-8',
    };
  }

  return {
    filename: 'tradetwin-learning-modules-template.json',
    content: JSON.stringify(
      {
        disclaimer: 'STATIC CURRICULUM TEMPLATE ONLY.',
        exportedAt: new Date().toISOString(),
        modules: LEARNING_MODULES,
      },
      null,
      2,
    ),
    mime: 'application/json;charset=utf-8',
  };
}

export function ReportsPage() {
  const [category, setCategory] = useState<'All' | ReportCategory>('All');
  const [lastDownloaded, setLastDownloaded] = useState<string | null>(null);

  const visibleReports =
    category === 'All'
      ? SAMPLE_REPORTS
      : SAMPLE_REPORTS.filter((r) => r.category === category);

  const handleDownload = (report: SampleReport) => {
    const payload = buildSimulatedExport(report);
    downloadTextFile(payload.filename, payload.content, payload.mime);
    setLastDownloaded(payload.filename);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Browse and export clearly watermarked CSV/JSON snapshots of the frontend simulated datasets and report templates."
        badgeText="Simulated Snapshots"
      />

      <SectionNotice title="Client-Side Export Only" tone="info">
        Downloads are generated directly in your browser from static demo fixtures and deterministic
        formula outputs. Every file includes a disclaimer noting that the data is simulated.
      </SectionNotice>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-teal-500/45 bg-teal-500/15 text-teal-300'
                    : 'border-navy-700 bg-navy-850 text-ink-secondary hover:border-navy-600 hover:text-ink-primary'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
        {lastDownloaded && (
          <Badge tone="emerald">
            Exported: <span className="font-mono">{lastDownloaded}</span>
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleReports.map((report) => {
          const FormatIcon = report.format === 'CSV' ? FileSpreadsheet : FileJson;
          return (
            <Card key={report.id} className="flex flex-col justify-between">
              <CardHeader
                title={report.title}
                subtitle={`${report.category} · ${report.generatedLabel}`}
                action={
                  <Badge tone={report.status === 'Simulated Snapshot' ? 'teal' : 'slate'}>
                    {report.status}
                  </Badge>
                }
              />
              <CardBody className="flex flex-1 flex-col justify-between gap-4">
                <p className="text-xs leading-relaxed text-ink-secondary">{report.summary}</p>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy-700/60 pt-4">
                  <div className="flex items-center gap-2 text-[11px] text-ink-muted">
                    <FormatIcon className="h-4 w-4 text-teal-300" aria-hidden="true" />
                    <span>{report.format}</span>
                    <span>·</span>
                    <span>{report.records} rows</span>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => handleDownload(report)}>
                    <Download className="h-3.5 w-3.5" />
                    Download {report.format}
                  </Button>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-navy-600/80 bg-navy-900 text-ink-muted">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink-primary">
                PDF Audit Report Builder (Planned)
              </p>
              <p className="text-xs text-ink-muted">
                Scheduled for a later backend phase once persistent simulations and Gemini summaries
                are connected.
              </p>
            </div>
          </div>
          <Badge tone="slate">Not Yet Connected</Badge>
        </CardBody>
      </Card>
    </div>
  );
}
