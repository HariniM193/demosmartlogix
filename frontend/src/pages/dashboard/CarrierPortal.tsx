import { useState, useEffect, useCallback } from 'react'
import LoadingSpinner from '../../components/LoadingSpinner'
import ApiError from '../../components/ApiError'
import { carrierService } from '../../api/services/carrierService'
import { manifestService } from '../../api/services/manifestService'
import { pricingService } from '../../api/services/pricingService'
import { useAuth } from '../../context/AuthContext'
import { CarrierTab } from './carrier/shared'
import OverviewTab from './carrier/OverviewTab'
import ManifestsTab from './carrier/ManifestsTab'
import DeliveryEventsTab from './carrier/DeliveryEventsTab'
import InvoicesTab from './carrier/InvoicesTab'
import CarrierAdminTab from './carrier/CarrierAdminTab'

export default function CarrierPortal() {
  const { user } = useAuth()
  const role           = user?.role?.toUpperCase() ?? ''
  const isCarrierMgr   = role === 'CARRIER_MANAGER'
  const canAdmin       = ['ADMIN', 'SUPER_ADMIN', 'LOGISTICS_MANAGER'].includes(role)

  const [activeTab,    setActiveTab]    = useState<CarrierTab>('overview')
  const [carriers,     setCarriers]     = useState<any[]>([])
  const [bookings,     setBookings]     = useState<any[]>([])
  const [manifests,    setManifests]    = useState<any[]>([])
  const [myCarrierId,  setMyCarrierId]  = useState<string>('')
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState<any>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      // Load carrier list first — always allowed for CARRIER_MANAGER
      const cRes = await carrierService.getAll()
      const allCarriers: any[] = cRes.data ?? []
      setCarriers(allCarriers)

      if (isCarrierMgr) {
        // Find this manager's own carrier by matching their userId
        const myUserId = user?.userId ?? user?.id
        const mine = allCarriers.find((c: any) => c.userId != null && c.userId === myUserId)
            ?? allCarriers[0]   // fallback: first carrier if userId not linked yet
        const cid: string = mine?.carrierId ?? ''
        setMyCarrierId(cid)

        // Only fetch scoped data — no manifest access for CARRIER_MANAGER
        if (cid) {
          const bRes = await pricingService.getCarrierBookings(cid)
          setBookings(Array.isArray(bRes.data) ? bRes.data : [])
        }
        setManifests([])
      } else {
        // Admin / Logistics roles — load everything
        const [bRes, mRes] = await Promise.allSettled([
          pricingService.getAllBookings(),
          manifestService.search(),
        ])
        setBookings(bRes.status === 'fulfilled' ? (Array.isArray(bRes.value.data) ? bRes.value.data : []) : [])
        setManifests(mRes.status === 'fulfilled' ? (Array.isArray(mRes.value.data) ? mRes.value.data : []) : [])
      }
    } catch (e) { setError(e) }
    finally { setLoading(false) }
  }, [isCarrierMgr, user?.userId, user?.id])

  useEffect(() => { load() }, [load])

  if (loading) return <LoadingSpinner message="Loading carrier portal…" />
  if (error)   return <ApiError message={error?.response?.data?.message || error?.message} status={error?.response?.status} onRetry={load} />

  const tabs: { id: CarrierTab; label: string; icon: string }[] = [
    {
      id: 'overview', label: 'Overview',
      icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    },
    ...(!isCarrierMgr ? [{
      id: 'manifests' as CarrierTab, label: 'Manifests',
      icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    }] : []),
    {
      id: 'events', label: 'Delivery Events',
      icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7',
    },
    {
      id: 'invoices', label: 'Invoices & Settlements',
      icon: 'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
    },
    ...(canAdmin ? [{
      id: 'admin' as CarrierTab, label: 'Carrier Admin',
      icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
    }] : []),
  ]

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-slate-800 font-bold text-xl">Carrier Portal</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {isCarrierMgr
            ? `${bookings.length} booking${bookings.length !== 1 ? 's' : ''} for your carrier`
            : `${carriers.length} carrier${carriers.length !== 1 ? 's' : ''} · ${bookings.length} booking${bookings.length !== 1 ? 's' : ''} · ${manifests.length} manifest${manifests.length !== 1 ? 's' : ''}`
          }
          </p>
        </div>
        <button onClick={load}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 text-xs hover:bg-slate-50 transition">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Tab navigation */}
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 flex-wrap">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition flex-1 justify-center min-w-[120px] ${
              activeTab === tab.id
                ? 'bg-white text-violet-700 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-700 hover:bg-white/60'
            }`}>
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
            </svg>
            <span className="whitespace-nowrap">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === 'overview'  && <OverviewTab bookings={bookings} manifests={manifests} onTabChange={setActiveTab} />}
        {activeTab === 'manifests' && <ManifestsTab manifests={manifests} loading={false} onRefresh={load} />}
        {activeTab === 'events'    && <DeliveryEventsTab bookings={bookings} onRefresh={load} />}
        {activeTab === 'invoices'  && <InvoicesTab bookings={bookings} carriers={carriers} myCarrierId={myCarrierId || undefined} />}
        {activeTab === 'admin'     && canAdmin && <CarrierAdminTab carriers={carriers} onRefresh={load} />}
      </div>
    </div>
  )
}
