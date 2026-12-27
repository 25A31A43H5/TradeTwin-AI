import type { TrustAnalysisResult, TradingTwinResult, IntegratedRiskComparison, IndicatorCategory, TrustBandLabel, MarketScenarioId, MarketRiskScenarioId, FraudScenarioId } from '../types';
type Common = { id: string; at: string };
export type HistoryEntry =
 | (Common & {kind:'trust'; score:number; band:TrustBandLabel; count:number; categories:IndicatorCategory[]})
 | (Common & {kind:'twin'; scenario:MarketScenarioId; capital:number; originalQty:number; twinQty:number; originalPnl:number; twinPnl:number; originalDrawdown:number; twinDrawdown:number; originalCharges:number; twinCharges:number})
 | (Common & {kind:'risk'; market:MarketRiskScenarioId; fraud:FraudScenarioId; capital:number; marketLoss:number; marketValue:number; deposit:number; extraFee:number; displayed:number; accessible:number; fraudLoss:number});
export type WorkspaceSnapshot = {entries: HistoryEntry[]; completedIds:string[]};
export const emptyWorkspace = (): WorkspaceSnapshot => ({entries:[], completedIds:[]});
const common=()=>({id:crypto.randomUUID(),at:new Date().toISOString()});
export const trustEntry=(r:TrustAnalysisResult):HistoryEntry=>({...common(),kind:'trust',score:r.indicatorScore,band:r.band,count:r.indicators.length,categories:[...new Set(r.indicators.map(x=>x.category))]});
export const twinEntry=(r:TradingTwinResult):HistoryEntry=>({...common(),kind:'twin',scenario:r.scenario,capital:r.startingCapital,originalQty:r.original.quantity,twinQty:r.twin.quantity,originalPnl:r.original.netPnl,twinPnl:r.twin.netPnl,originalDrawdown:r.original.maxDrawdownPct,twinDrawdown:r.twin.maxDrawdownPct,originalCharges:r.original.totalCharges,twinCharges:r.twin.totalCharges});
export const riskEntry=(r:IntegratedRiskComparison):HistoryEntry=>({...common(),kind:'risk',market:r.market.scenario,fraud:r.fraud.scenario,capital:r.market.startingCapital,marketLoss:r.market.estimatedLoss,marketValue:r.market.finalPortfolioValue,deposit:r.fraud.originalDeposit,extraFee:r.fraud.additionalFeePaid,displayed:r.fraud.displayedBalance,accessible:r.fraud.accessibleFunds,fraudLoss:r.fraud.hypotheticalLoss});
export const money=(n:number)=>'INR '+n.toLocaleString('en-IN',{maximumFractionDigits:2});
export const label=(s:string)=>s.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
export const kindLabel=(e:HistoryEntry)=>e.kind==='trust'?'Trust check':e.kind==='twin'?'Trading twin':'Risk comparison';
export function entrySummary(e:HistoryEntry):string {
 if(e.kind==='trust')return e.band+' - score '+e.score+'/100, '+e.count+' pattern indicators';
 if(e.kind==='twin')return label(e.scenario)+' - P&L '+money(e.originalPnl)+' / '+money(e.twinPnl);
 return label(e.market)+' vs '+label(e.fraud)+' - losses '+money(e.marketLoss)+' / '+money(e.fraudLoss);
}
export function entryLines(e:HistoryEntry):string[]{
 const intro=[new Date(e.at).toLocaleString('en-IN'),kindLabel(e)+': '+entrySummary(e)];
 if(e.kind==='trust') return [...intro,'Indicator categories: '+(e.categories.map(label).join(', ')||'None'), 'Pattern score is not a probability of fraud. No broker, link or identity has been verified.'];
 if(e.kind==='twin')return [...intro,'Starting capital: '+money(e.capital),'Original / twin shares: '+e.originalQty+' / '+e.twinQty,'Net P&L: '+money(e.originalPnl)+' / '+money(e.twinPnl),'Charges: '+money(e.originalCharges)+' / '+money(e.twinCharges),'Max drawdown: '+e.originalDrawdown.toFixed(2)+'% / '+e.twinDrawdown.toFixed(2)+'%','Hypothetical prices. Neither quantity is guaranteed to produce a better outcome.'];
 return [...intro,'Market starting capital: '+money(e.capital)+'; remaining: '+money(e.marketValue),'Fake platform deposit: '+money(e.deposit)+'; extra fees: '+money(e.extraFee),'Shown balance: '+money(e.displayed)+'; accessible funds: '+money(e.accessible),'Market loss and fictional fraud loss are independent; no recovery is assumed.'];
}
