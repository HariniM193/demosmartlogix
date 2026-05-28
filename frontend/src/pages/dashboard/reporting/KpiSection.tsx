import SectionLocked, { is403 } from '../../../components/SectionLocked'
import { barColor, valueColor, parseSrcKey, cleanDef, METRIC_SOURCES } from './shared'

export default function KpiSection({ kpis, sectErrs, canCreateKpi, onOpenKpiModal, analytics }: {
  kpis: any[]
  sectErrs: Record<string, any>
  canCreateKpi: boolean
  onOpenKpiModal: () => void
  analytics?: any
}) {
  if (sectErrs.kpis && is403(sectErrs.kpis)) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-slate-800 font-semibold text-sm">KPI Metrics</h3>
        </div>
        <SectionLocked label="KPI data not available for your role" />
      </div>
    )
  }

  if (kpis.length > 0) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map(k => {
          // Resolve current value — use live analytics if a metric source is encoded
          const srcKey     = parseSrcKey(k.definition)
          const srcMeta    = srcKey ? METRIC_SOURCES[srcKey] : null
          const liveValue  = srcMeta && analytics != null ? srcMeta.compute(analytics) : null
          const isLive     = liveValue !== null
          const curVal     = isLive ? liveValue : (k.currentValue ?? 0)
          const displayDef = cleanDef(k.definition)

          const pct = k.target ? Math.min((curVal / k.target) * 100, 100) : 0

          return (
            <div key={k.kpiId} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
              {/* Name row with Live badge */}
              <div className="flex items-start justify-between gap-2">
                <p className="text-slate-500 text-xs font-medium leading-snug">{k.name}</p>
                {isLive && (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 text-[10px] font-semibold shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                )}
              </div>

              {displayDef && <p className="text-slate-400 text-xs mt-0.5 leading-snug">{displayDef}</p>}
              {isLive && srcMeta && (
                <p className="text-emerald-600 text-[10px] mt-0.5">Auto-calculated: {srcMeta.label}</p>
              )}

              <p className={`text-3xl font-bold mt-2 ${valueColor(curVal, k.target)}`}>
                {curVal}{isLive && srcMeta?.unit ? <span className="text-lg font-medium">{srcMeta.unit}</span> : ''}
              </p>

              {k.target != null && (
                <>
                  <div className="mt-3 bg-slate-100 rounded-full h-1.5">
                    <div className={`h-1.5 rounded-full transition-all ${barColor(curVal, k.target)}`}
                      style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between mt-1.5">
                    <p className="text-slate-400 text-xs">Target: {k.target}</p>
                    <p className="text-slate-500 text-xs font-medium">{pct.toFixed(1)}%</p>
                  </div>
                </>
              )}
              {k.reportingPeriod && <p className="text-slate-400 text-xs mt-1">Period: {k.reportingPeriod}</p>}
            </div>
          )
        })}
      </div>
    )
  }

  if (!sectErrs.kpis) {
    return (
      <div className="bg-white rounded-xl border border-dashed border-slate-200 p-6 text-center">
        <p className="text-slate-400 text-sm">No KPIs tracked yet.</p>
        {canCreateKpi && (
          <p className="text-slate-400 text-xs mt-1">
            Click <button onClick={onOpenKpiModal} className="text-blue-600 hover:underline font-medium">+ Add KPI</button> above to create your first tracked metric.
          </p>
        )}
      </div>
    )
  }

  return null
}
