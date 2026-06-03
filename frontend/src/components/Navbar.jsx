import { NavLink } from 'react-router-dom'
import { Zap } from 'lucide-react'

export default function Navbar({ onAddLead }) {
  const linkClass = ({ isActive }) =>
    `px-4 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'text-electric border-b-2 border-electric'
        : 'text-gray-400 hover:text-white'
    }`

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-navy border-b border-electric/20">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <NavLink to="/" className="flex items-center gap-2">
          <Zap className="w-6 h-6 text-electric" />
          <span className="font-heading font-bold text-xl text-white">LeadIQ</span>
        </NavLink>

        <div className="flex items-center gap-1">
          <NavLink to="/" end className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/leads" className={linkClass}>
            Leads
          </NavLink>
          <NavLink to="/analytics" className={linkClass}>
            Analytics
          </NavLink>
        </div>

        <button
          type="button"
          onClick={onAddLead}
          className="bg-electric hover:bg-electric/90 text-navy font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
        >
          Add Lead
        </button>
      </div>
    </nav>
  )
}
