import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Search, Eye, Pencil, Zap, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLeads } from '../hooks/useLeads'
import { requalifyLead } from '../api/leads'
import LoadingSkeleton from '../components/LoadingSkeleton'
import StatusBadge from '../components/StatusBadge'
import ScoreCircle from '../components/ScoreCircle'
import { formatDate, INDUSTRIES, LEAD_SOURCES } from '../utils/helpers'

export default function LeadsList() {
  const [filters, setFilters] = useState({
    status: '',
    industry: '',
    source: '',
    search: '',
    page: 1,
    per_page: 20,
  })

  const params = {
    page: filters.page,
    per_page: filters.per_page,
    ...(filters.status && { status: filters.status }),
    ...(filters.industry && { industry: filters.industry }),
    ...(filters.source && { source: filters.source }),
    ...(filters.search && { search: filters.search }),
  }

  const { loading, data, refetch } = useLeads(params)

  const pollPending = useCallback(() => {
    const leads = data?.leads || []
    const hasPending = leads.some((l) => l.qualification_status === 'pending')
    if (hasPending) refetch()
  }, [data, refetch])

  useEffect(() => {
    const leads = data?.leads || []
    if (!leads.some((l) => l.qualification_status === 'pending')) return undefined
    const id = setInterval(pollPending, 5000)
    return () => clearInterval(id)
  }, [data, pollPending])

  const handleRequalify = async (id) => {
    await requalifyLead(id)
    refetch()
  }

  const clearFilters = () =>
    setFilters({ status: '', industry: '', source: '', search: '', page: 1, per_page: 20 })

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton variant="card" />
        <LoadingSkeleton variant="row" count={8} />
      </div>
    )
  }

  const { leads = [], total = 0, page = 1, per_page = 20, total_pages = 1 } = data || {}

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="font-heading text-3xl font-bold text-white">All Leads</h1>
          <p className="text-gray-400 text-sm mt-1">
            {total} leads · Updated just now
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="px-4 py-2 text-sm text-gray-400 border border-electric/20 rounded-lg hover:text-white">
            Export CSV
          </button>
        </div>
      </div>

      <div className="bg-card border border-electric/15 rounded-xl p-4 flex flex-wrap gap-3 items-center card-glow">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            className="w-full bg-navy border border-electric/15 rounded-lg pl-10 pr-3 py-2 text-sm text-white focus:ring-2 focus:ring-electric/50 outline-none"
            placeholder="Search by company, contact or email..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
          />
        </div>
        <select
          className="bg-navy border border-electric/15 rounded-lg px-3 py-2 text-sm text-white"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
        >
          <option value="">All Status</option>
          <option value="hot">Hot</option>
          <option value="warm">Warm</option>
          <option value="cold">Cold</option>
          <option value="pending">Pending</option>
        </select>
        <select
          className="bg-navy border border-electric/15 rounded-lg px-3 py-2 text-sm text-white"
          value={filters.industry}
          onChange={(e) => setFilters((f) => ({ ...f, industry: e.target.value, page: 1 }))}
        >
          <option value="">All Industries</option>
          {INDUSTRIES.map((i) => (
            <option key={i} value={i}>{i}</option>
          ))}
        </select>
        <select
          className="bg-navy border border-electric/15 rounded-lg px-3 py-2 text-sm text-white"
          value={filters.source}
          onChange={(e) => setFilters((f) => ({ ...f, source: e.target.value, page: 1 }))}
        >
          <option value="">All Sources</option>
          {LEAD_SOURCES.map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
          ))}
        </select>
        <button type="button" onClick={clearFilters} className="text-electric text-sm hover:underline ml-auto">
          Clear Filters
        </button>
      </div>

      <div className="bg-card border border-electric/15 rounded-xl overflow-hidden card-glow">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-400 text-left border-b border-electric/10 bg-navy/50">
              <th className="p-4 w-8" />
              <th className="p-4">Company</th>
              <th className="p-4">Contact</th>
              <th className="p-4">Industry</th>
              <th className="p-4">Score</th>
              <th className="p-4">Status</th>
              <th className="p-4">Source</th>
              <th className="p-4">Date</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr
                key={lead.id}
                className="border-b border-electric/5 hover:bg-electric/5 hover:border-l-2 hover:border-l-electric transition-colors"
              >
                <td className="p-4"><input type="checkbox" className="rounded" /></td>
                <td className="p-4 font-semibold">{lead.company_name}</td>
                <td className="p-4">
                  <div>{lead.contact_name}</div>
                  <div className="text-gray-500 text-xs">{lead.email}</div>
                </td>
                <td className="p-4">
                  <span className="text-xs bg-navy px-2 py-1 rounded-full border border-electric/10">
                    {lead.industry}
                  </span>
                </td>
                <td className="p-4"><ScoreCircle score={lead.qualification_score} size={32} /></td>
                <td className="p-4"><StatusBadge status={lead.qualification_status} /></td>
                <td className="p-4 text-gray-400 capitalize">{lead.lead_source?.replace(/_/g, ' ')}</td>
                <td className="p-4 text-gray-400">{formatDate(lead.created_at)}</td>
                <td className="p-4">
                  <div className="flex gap-2">
                    <Link to={`/leads/${lead.id}`} className="text-gray-400 hover:text-electric">
                      <Eye className="w-4 h-4" />
                    </Link>
                    <button type="button" className="text-gray-400 hover:text-electric">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequalify(lead.id)}
                      className="text-gray-400 hover:text-electric"
                      title="Re-qualify"
                    >
                      <Zap className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-400">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
          className="p-2 rounded border border-electric/20 disabled:opacity-30 hover:text-white"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span>Page {page} of {total_pages}</span>
        <button
          type="button"
          disabled={page >= total_pages}
          onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
          className="p-2 rounded border border-electric/20 disabled:opacity-30 hover:text-white"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <select
          className="bg-card border border-electric/15 rounded px-2 py-1 text-sm"
          value={filters.per_page}
          onChange={(e) => setFilters((f) => ({ ...f, per_page: Number(e.target.value), page: 1 }))}
        >
          <option value={20}>20 per page</option>
          <option value={50}>50 per page</option>
        </select>
      </div>
    </div>
  )
}
