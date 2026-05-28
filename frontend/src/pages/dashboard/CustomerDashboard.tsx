import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { managerService } from '../../api/services/managerService'
import { pricingService } from '../../api/services/pricingService'
import { driverService }  from '../../api/services/driverService'
import { KpiCard } from './customer/shared'
import TopBar from './customer/TopBar'
import OverviewTab from './customer/OverviewTab'
import PlaceOrderTab from './customer/PlaceOrderTab'
import TrackDeliveryTab from './customer/TrackDeliveryTab'
import ReturnsTab from './customer/ReturnsTab'

type Tab = 'overview' | 'place-order' | 'track' | 'returns'

export default function CustomerDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<Tab>('overview')

  const [allOrders,       setAllOrders]       = useState<any[]>([])
  const [ordersLoading,   setOrdersLoading]   = useState(true)
  const [activeMerchants, setActiveMerchants] = useState<any[]>([])

  // Statuses where carrier state overrides the raw fulfillment DB status
  const CARRIER_OVERRIDES = new Set(['IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED'])

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true)
    try {
      const ordersRes = await managerService.getMyOrders()
      const rawOrders: any[] = ordersRes.data ?? []

      // Fetch carrier booking status + delivery event history per order in parallel.
      // This mirrors the three-step deriveStatus() used in the tracking detail view:
      //   1. carrier booking status (CARRIER_OVERRIDES)
      //   2. event history containing 'DELIVER'  ← reliable for CUSTOMER role
      const [bkgResults, evtResults] = await Promise.all([
        Promise.all(rawOrders.map(o =>
          pricingService.getBookingsByFulfillment(o.fulfillmentId)
            .catch(() => ({ data: [] }))
        )),
        Promise.all(rawOrders.map(o =>
          driverService.getEventHistory(o.fulfillmentId)
            .catch(() => ({ data: [] }))
        )),
      ])

      setAllOrders(rawOrders.map((o, i) => {
        const bkgs: any[] = Array.isArray(bkgResults[i].data) ? bkgResults[i].data : []
        const evts: any[] = Array.isArray(evtResults[i].data) ? evtResults[i].data : []

        // Step 1: carrier booking override (IN_TRANSIT, DELIVERED, COMPLETED, CANCELLED)
        const rankBkg = (s: string) =>
          s === 'COMPLETED' ? 4 : s === 'DELIVERED' ? 3 : s === 'IN_TRANSIT' ? 2 :
          CARRIER_OVERRIDES.has(s) ? 1 : 0
        const best = bkgs
          .filter(b => CARRIER_OVERRIDES.has((b.status ?? '').toUpperCase()))
          .sort((a, b) => rankBkg((b.status ?? '').toUpperCase()) - rankBkg((a.status ?? '').toUpperCase()))[0]
        if (best) return { ...o, status: (best.status ?? '').toUpperCase() }

        // Step 2: event history — only the exact DELIVERED event means driver confirmed delivery
        if (evts.some(ev => (ev.eventType ?? '').toUpperCase() === 'DELIVERED')) {
          return { ...o, status: 'DELIVERED' }
        }
        // Step 3: use the most-recent significant event so FAILED shows correctly
        // (also handles retry: OUT_FOR_DELIVERY after FAILED → IN_TRANSIT, not FAILED)
        const SIG_EVENTS = ['FAILED', 'RETURNED', 'OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED']
        const latestSig = [...evts]
          .sort((a, b) => new Date(b.timestamp ?? 0).getTime() - new Date(a.timestamp ?? 0).getTime())
          .find(ev => SIG_EVENTS.includes((ev.eventType ?? '').toUpperCase()))
        if (latestSig) {
          const et = (latestSig.eventType ?? '').toUpperCase()
          if (et === 'FAILED')                                              return { ...o, status: 'FAILED' }
          if (et === 'RETURNED')                                            return { ...o, status: 'RETURNED' }
          if (['OUT_FOR_DELIVERY', 'ACCEPTED', 'ASSIGNED'].includes(et))  return { ...o, status: 'IN_TRANSIT' }
        }

        return o
      }))
    } catch {
      setAllOrders([])
    } finally {
      setOrdersLoading(false)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadOrders()
    managerService.getActiveMerchants()
      .then(r => setActiveMerchants(r.data ?? []))
      .catch(() => setActiveMerchants([]))
  }, [loadOrders])

  const handleLogout = () => { logout(); navigate('/login', { replace: true }) }

  const total     = allOrders.length
  const inTransit = allOrders.filter(o => ['IN_TRANSIT','ENROUTE','DISPATCHED','STARTED','OPTIMIZED','MANUALLY_OPTIMIZED'].includes((o.status ?? '').toUpperCase())).length
  const delivered = allOrders.filter(o => ['DELIVERED','COMPLETED'].includes((o.status ?? '').toUpperCase())).length
  const pending   = allOrders.filter(o => ['PENDING','PENDING_REVIEW','AWAITING_MERCHANT'].includes((o.status ?? '').toUpperCase())).length

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'overview',    label: 'Overview',       icon: 'M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25' },
    { id: 'place-order', label: 'Place Order',    icon: 'M12 4.5v15m7.5-7.5h-15' },
    { id: 'track',       label: 'Track Delivery', icon: 'M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm4.5 0c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z' },
    { id: 'returns',     label: 'Returns',        icon: 'M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex flex-col">
      <TopBar user={user} onLogout={handleLogout} />

      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-5xl mx-auto w-full">
        {/* Welcome banner */}
        <div className="mb-6">
          <h1 className="text-xl font-bold text-slate-800">
            {user?.name ? `Hello, ${user.name.split(' ')[0]}!` : 'My Deliveries'}
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">Track your shipments, place new orders, and manage returns.</p>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <KpiCard label="Total Orders"  value={total}     sub="All time"        color="text-slate-900"   icon="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
          <KpiCard label="In Transit"    value={inTransit} sub="On the way"      color="text-blue-600"    icon="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
          <KpiCard label="Delivered"     value={delivered} sub="Successfully"    color="text-emerald-600" icon="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          <KpiCard label="Pending"       value={pending}   sub="Awaiting pickup" color="text-amber-600"   icon="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 bg-white rounded-xl p-1 border border-slate-200 shadow-sm mb-6 overflow-x-auto">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap flex-1 justify-center ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
              </svg>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === 'overview'    && <OverviewTab orders={allOrders} loading={ordersLoading} onTrack={() => setActiveTab('track')} />}
        {activeTab === 'place-order' && <PlaceOrderTab activeMerchants={activeMerchants} onOrderPlaced={loadOrders} />}
        {activeTab === 'track'       && <TrackDeliveryTab />}
        {activeTab === 'returns'     && <ReturnsTab orders={allOrders} />}
      </div>
    </div>
  )
}
