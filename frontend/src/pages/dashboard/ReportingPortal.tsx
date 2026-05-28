import { useState, useEffect, useCallback } from 'react'
import LoadingSpinner from '../../components/LoadingSpinner'
import ApiError from '../../components/ApiError'
import { is403 } from '../../components/SectionLocked'
import { reportingService } from '../../api/services/reportingService'
import { useAuth } from '../../context/AuthContext'
import { KpiCreateModal, AuditPackageModal, DeleteConfirm } from './reporting/shared'
import { getErrorMessage } from '../../utils/errorMessage'
import KpiSection      from './reporting/KpiSection'
import AnalyticsSection from './reporting/AnalyticsSection'
import DriverPerfSection from './reporting/DriverPerfSection'
import ReportsSection  from './reporting/ReportsSection'
import AuditSection    from './reporting/AuditSection'

export default function ReportingPortal() {
  const { user } = useAuth()
  const role = user?.role?.toUpperCase() ?? ''
  const isAdmin        = ['ADMIN'].includes(role)
  const canCreateAudit = ['ADMIN', 'SUPER_ADMIN', 'FINANCE_OFFICER'].includes(role)
  const canCreateKpi   = ['ADMIN'].includes(role)
  const canExportPdf   = ['ADMIN', 'SUPER_ADMIN', 'LOGISTICS_MANAGER'].includes(role)

  const [kpis,          setKpis]          = useState<any[]>([])
  const [analytics,     setAnalytics]     = useState<any>(null)
  const [reports,       setReports]       = useState<any[]>([])
  const [auditPackages, setAuditPackages] = useState<any[]>([])
  const [loading,       setLoading]       = useState(true)
  const [error,         setError]         = useState<any>(null)
  const [sectErrs,      setSectErrs]      = useState<Record<string, any>>({})

  // KPI PDF
  const [downloading, setDownloading] = useState(false)
  const [dlError,     setDlError]     = useState('')

  // KPI create modal
  const [kpiCreateModal, setKpiCreateModal] = useState(false)

  // Audit package modals
  const [auditModal,   setAuditModal]   = useState<{ open: boolean; pkg: any | null }>({ open: false, pkg: null })
  const [deleteTarget, setDeleteTarget] = useState<{ id: any; label: string } | null>(null)
  const [auditError,   setAuditError]   = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError(null); setSectErrs({})
    try {
      const [k, a, r, ap] = await Promise.allSettled([
        reportingService.getAllKpis(),
        reportingService.getDynamicSummary(),
        reportingService.getAllReports(),
        reportingService.getAllAuditPackages(),
      ])
      setKpis(k.status === 'fulfilled' ? k.value.data ?? [] : [])
      setAnalytics(a.status === 'fulfilled' ? a.value.data ?? null : null)
      setReports(r.status === 'fulfilled' ? r.value.data ?? [] : [])
      setAuditPackages(ap.status === 'fulfilled' ? ap.value.data ?? [] : [])
      const errs: Record<string, any> = {}
      if (k.status  === 'rejected') errs.kpis      = (k  as any).reason
      if (a.status  === 'rejected') errs.analytics  = (a  as any).reason
      if (r.status  === 'rejected') errs.reports    = (r  as any).reason
      if (ap.status === 'rejected') errs.audit      = (ap as any).reason
      setSectErrs(errs)
      if ([k, a, r, ap].every(res => res.status === 'rejected') && !is403((k as any).reason)) {
        setError((k as any).reason)
      }
    } catch (e) {
      setError(e)
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const downloadKpiPdf = async () => {
    setDownloading(true); setDlError('')
    try {
      const res = await reportingService.exportKpiPdf()
      const byteLength = res.data?.byteLength ?? res.data?.length ?? 0
      if (byteLength < 100) {
        setDlError('Reporting service returned an empty PDF. Ensure KPI data exists.')
        return
      }
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `kpi-summary-${new Date().toISOString().slice(0, 10)}.pdf`; a.click()
      URL.revokeObjectURL(url)
    } catch (err: any) {
      const status = err.response?.status
      setDlError(status === 404
        ? 'PDF export endpoint not found (404).'
        : status ? `Gateway returned HTTP ${status}.` : 'Network error.')
    } finally { setDownloading(false) }
  }

  const handleDeleteAudit = async () => {
    if (!deleteTarget) return
    try {
      await reportingService.deleteAuditPackage(deleteTarget.id)
      load()
    } catch (e: unknown) {
      setAuditError(getErrorMessage(e))
    } finally { setDeleteTarget(null) }
  }

  if (loading) return <LoadingSpinner message="Loading KPIs and analytics…" />
  if (error)   return <ApiError message={error?.response?.data?.message || error?.message} status={error?.response?.status} onRetry={load} />

  return (
    <div className="space-y-8">
      {/* Modals */}
      {kpiCreateModal && (
        <KpiCreateModal onClose={() => setKpiCreateModal(false)} onSaved={() => { load(); setKpiCreateModal(false) }} />
      )}
      {auditModal.open && (
        <AuditPackageModal pkg={auditModal.pkg} onClose={() => setAuditModal({ open: false, pkg: null })} onSaved={load} />
      )}
      {deleteTarget && (
        <DeleteConfirm label={deleteTarget.label} onClose={() => setDeleteTarget(null)} onConfirm={handleDeleteAudit} />
      )}

      {/* ── Header + KPI PDF ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-slate-800 font-semibold text-base">Operational KPI Dashboard</h2>
          <p className="text-slate-400 text-xs mt-0.5">
            Live data from reporting-service · {kpis.length} KPIs tracked · {auditPackages.length} audit package(s)
          </p>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          {canCreateKpi && (
            <button onClick={() => setKpiCreateModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Add KPI
            </button>
          )}
          {canExportPdf && (
            <>
              <button onClick={downloadKpiPdf} disabled={downloading}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-700 hover:bg-red-600 text-white text-sm font-medium transition disabled:opacity-60">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
                {downloading ? 'Downloading…' : 'Download KPI Summary PDF'}
              </button>
              {kpis.length === 0 && !sectErrs.kpis && (
                <p className="text-amber-600 text-xs max-w-xs text-right">
                  ⚠ No KPIs tracked yet — PDF will show empty data. Use "Add KPI" to create entries first.
                </p>
              )}
              {dlError && <p className="text-red-500 text-xs max-w-xs text-right">{dlError}</p>}
            </>
          )}
        </div>
      </div>

      <KpiSection
        kpis={kpis}
        sectErrs={sectErrs}
        canCreateKpi={canCreateKpi}
        onOpenKpiModal={() => setKpiCreateModal(true)}
        analytics={analytics}
      />

      <AnalyticsSection
        analytics={analytics}
        sectErrs={sectErrs}
        canExportPdf={canExportPdf}
      />

      <DriverPerfSection />

      <ReportsSection
        reports={reports}
        sectErrs={sectErrs}
      />

      <AuditSection
        auditPackages={auditPackages}
        sectErrs={sectErrs}
        canCreateAudit={canCreateAudit}
        isAdmin={isAdmin}
        auditError={auditError}
        onOpenAuditModal={(pkg) => setAuditModal({ open: true, pkg })}
        onDeleteTarget={setDeleteTarget}
      />
    </div>
  )
}
