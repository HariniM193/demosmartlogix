import { useState } from 'react'
import OverviewTab from './admin/OverviewTab'
import UsersRolesTab from './admin/UsersRolesTab'
import ServiceAreasTab from './admin/ServiceAreasTab'
import PricingRulesTab from './admin/PricingRulesTab'
import NotificationsTab from './admin/NotificationsTab'
import AuditLogsTab from './admin/AuditLogsTab'
type AdminTab = 'overview' | 'users' | 'zones' | 'pricing' | 'notifications' | 'auditlogs'

const tabs: { id: AdminTab; label: string; icon: string; accent: string }[] = [
  {
    id: 'overview', label: 'Overview',
    icon: 'M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25',
    accent: 'from-slate-500 to-slate-700',
  },
  {
    id: 'users', label: 'Users & Roles',
    icon: 'M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z',
    accent: 'from-indigo-500 to-indigo-700',
  },
  {
    id: 'zones', label: 'Service Areas',
    icon: 'M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z',
    accent: 'from-blue-500 to-blue-700',
  },
  {
    id: 'pricing', label: 'Pricing Rules',
    icon: 'M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z',
    accent: 'from-amber-500 to-amber-700',
  },
  {
    id: 'notifications', label: 'Notifications',
    icon: 'M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0',
    accent: 'from-violet-500 to-violet-700',
  },
  {
    id: 'auditlogs', label: 'Audit Logs',
    icon: 'M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z',
    accent: 'from-rose-600 to-rose-800',
  },
]

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-slate-800 font-bold text-lg">Administration</h1>
        <p className="text-slate-400 text-sm mt-0.5">Configure service areas, pricing rules, user roles, notifications, and audit logs.</p>
      </div>

      <div className="flex gap-1 bg-white rounded-xl p-1 border border-slate-200 shadow-sm overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition whitespace-nowrap flex-1 justify-center ${
              activeTab === tab.id
                ? `bg-gradient-to-r ${tab.accent} text-white shadow-sm`
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
            </svg>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview'      && <OverviewTab onTabChange={t => setActiveTab(t as AdminTab)} />}
      {activeTab === 'users'         && <UsersRolesTab />}
      {activeTab === 'zones'         && <ServiceAreasTab />}
      {activeTab === 'pricing'       && <PricingRulesTab />}
      {activeTab === 'notifications'  && <NotificationsTab />}
      {activeTab === 'auditlogs'      && <AuditLogsTab />}
    </div>
  )
}
