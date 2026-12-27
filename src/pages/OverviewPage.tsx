import { ArrowRight, BarChart3, BookOpen, FileText, ShieldCheck, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { MetricCard } from '../components/ui/MetricCard';
import { Badge } from '../components/ui/Badge';
import { useWorkspace } from '../context/WorkspaceContext';
import { LEARNING_MODULES } from '../data/simulatedData';
import { entrySummary, kindLabel, money } from '../utils/history';
const steps=[
 {to:'/trust-analyzer',title:'Check digital trust',desc:'Review a suspicious message for warning signs and verification steps.',icon:ShieldCheck},
 {to:'/risk-simulator',title:'Compare risks',desc:'See how market losses differ from fake-platform losses.',icon:BarChart3},
 {to:'/trading-twin',title:'Test two decisions',desc:'Replay one price path with two quantities and compare costs.',icon:TrendingUp},
 {to:'/learning-coach',title:'Learn from results',desc:'Practice decision-making with the curriculum or optional Gemini coach.',icon:BookOpen},
 {to:'/reports',title:'Export your work',desc:'Download a report based on your saved simulations.',icon:FileText},
];
export function OverviewPage(){
 const {user,snapshot,storage}=useWorkspace();
 const trust=snapshot.entries.filter(e=>e.kind==='trust');
 const twins=snapshot.entries.filter(e=>e.kind==='twin');
 const risks=snapshot.entries.filter(e=>e.kind==='risk');
 const flagged=trust.reduce((n,e)=>n+e.count,0);
 const recentRisk=risks[0];
 return <div className="space-y-6">
  <div className="dashboard-hero rounded-2xl p-6 sm:p-9 lg:p-10">
   <p className="text-xs font-semibold uppercase tracking-[.18em] opacity-80">Market literacy • Digital trust</p>
   <div className="mt-5 grid gap-6 lg:grid-cols-[1.3fr_.7fr]">
    <div><h1 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{user?'Welcome back, '+user.name.split(' ')[0]+'.':'Make smarter trading decisions.'}</h1>
    <p className="mt-4 max-w-lg text-sm leading-6 opacity-90">A practical learning space to recognise online trading warning signs, compare possible outcomes, and practise with virtual capital.</p>
    <Link to="/trust-analyzer" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-emerald-900">Start a trust check <ArrowRight className="h-4 w-4"/></Link></div>
    <div className="self-center rounded-xl border border-white/25 bg-white/10 p-5">
     <p className="text-xs uppercase tracking-wide opacity-85">One important distinction</p>
     <div className="mt-4 grid grid-cols-2 gap-4">
      <div><p className="text-xs opacity-85">Market risk</p><p className="mt-2 text-xl font-semibold">Price moves</p></div>
      <div className="border-l border-white/25 pl-4"><p className="text-xs opacity-85">Digital trust</p><p className="mt-2 text-xl font-semibold">Funds access</p></div>
     </div><p className="mt-4 text-xs leading-5 opacity-85">A balance shown on a screen is not proof of profit or withdrawable funds.</p>
    </div>
   </div>
  </div>
  <div className="flex flex-wrap items-end justify-between gap-2">
   <div><h2 className="text-xl font-semibold">Your practice dashboard</h2><p className="mt-1 text-xs text-ink-muted">Based on actual runs saved in your workspace, not sample metrics.</p></div>
   <Badge tone={storage==='database'?'emerald':'slate'} dot>{storage==='database'?'SQLite connected':storage==='offline'?'Offline fallback':storage==='saving'?'Saving':'Connecting'}</Badge>
  </div>
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <MetricCard label="Trust checks" value={String(trust.length)} helper={flagged+' total warning indicators'} icon={ShieldCheck}/>
    <MetricCard label="Trading scenarios" value={String(twins.length)} helper="Explicitly run comparisons" icon={TrendingUp}/>
    <MetricCard label="Risk experiments" value={String(risks.length)} helper="Independent market/fraud comparisons" icon={BarChart3}/>
    <MetricCard label="Learning progress" value={Math.round(snapshot.completedIds.length/LEARNING_MODULES.length*100)+'%'} helper={snapshot.completedIds.length+' of '+LEARNING_MODULES.length+' modules complete'} icon={BookOpen}/>
  </div>
  <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
   <Card><CardHeader title="Latest risk comparison" subtitle="See how hypothetical loss mechanisms differ"/><CardBody>
    {recentRisk?<><div className="grid grid-cols-2 gap-4">
      <div className="rounded-xl border border-navy-700 p-4"><p className="text-xs text-ink-muted">Market loss</p><p className="mt-2 text-xl font-semibold text-rose-300">{money(recentRisk.marketLoss)}</p></div>
      <div className="rounded-xl border border-navy-700 p-4"><p className="text-xs text-ink-muted">Hypothetical fraud loss</p><p className="mt-2 text-xl font-semibold text-amber-300">{money(recentRisk.fraudLoss)}</p></div>
     </div><p className="mt-4 text-xs text-ink-muted">Simulated estimates only. The loss figures are separate scenarios.</p></>:<div className="rounded-lg border border-dashed border-navy-600 p-5"><p className="font-medium">No saved comparison yet</p><p className="mt-2 text-sm text-ink-secondary">Run a market and fraud scenario to see your own results here.</p></div>}
    <Link to="/risk-simulator" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-teal-300">Open risk simulator <ArrowRight className="h-4 w-4"/></Link>
   </CardBody></Card>
   <Card><CardHeader title="Recent activity" subtitle="Last 5 saved practice runs"/><CardBody className="space-y-3">
    {!snapshot.entries.length?<p className="text-sm text-ink-muted">Your history is empty. Complete a trust check or simulation to begin.</p>:snapshot.entries.slice(0,5).map(e=><div key={e.id} className="border-b border-navy-700 pb-3 last:border-0"><div className="flex justify-between gap-2"><span className="text-xs font-semibold">{kindLabel(e)}</span><span className="text-[11px] text-ink-muted">{new Date(e.at).toLocaleDateString('en-IN')}</span></div><p className="mt-1 text-xs text-ink-secondary">{entrySummary(e)}</p></div>)}
    <Link to="/reports" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-300">View reports <ArrowRight className="h-4 w-4"/></Link>
   </CardBody></Card>
  </div>
  <div><h2 className="mb-3 text-xl font-semibold">Explore the workflow</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">{steps.map((step,i)=><Link to={step.to} key={step.to} className="group rounded-xl border border-navy-700 bg-navy-850 p-4 transition-colors hover:border-teal-500 hover:bg-navy-900"><div className="flex items-center justify-between"><step.icon className="h-5 w-5 text-teal-300"/><span className="text-xs text-ink-muted">0{i+1}</span></div><h3 className="mt-4 text-sm font-semibold">{step.title}</h3><p className="mt-2 text-xs leading-relaxed text-ink-secondary">{step.desc}</p></Link>)}</div></div>
 </div>;
}
