import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Flame, Zap, Sparkles, Mail, Phone, Check } from 'lucide-react'
import { useLead } from '../hooks/useLeads'
import { requalifyLead } from '../api/leads'
import LoadingSkeleton from '../components/LoadingSkeleton'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime, scoreColor } from '../utils/helpers'

const BREAKDOWN_LABELS = {
  company_size_score: 'Company Size',
  industry_fit_score: 'Industry Fit',
  budget_score: 'Budget',
  engagement_score: 'Engagement',
  source_quality_score: 'Lead Source',
}

export default function LeadDetail() {
  const { id } = useParams()
  const { loading, data: lead, refetch } = useLead(id)
  const [requalifying, setRequalifying] = useState(false)
  const [checkedItems, setCheckedItems] = useState({})

  const handleRequalify = async () => {
    setRequalifying(true)
    try {
      await requalifyLead(id)
      await refetch()
    } finally {
      setRequalifying(false)
    }
  }

  if (loading || !lead) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton variant="card" />
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2"><LoadingSkeleton /></div>
          <LoadingSkeleton />
        </div>
      </div>
    )
  }

  let breakdown = {}
  try {
    breakdown = lead.score_breakdown ? JSON.parse(lead.score_breakdown) : {}
  } catch {
    breakdown = {}
  }

  const status = lead.qualification_status
  const borderColor =
    status === 'hot' ? 'border-l-neon' : status === 'warm' ? 'border-l-amber' : 'border-l-steel'

  const recommendations = (lead.recommendations || '')
    .split(/\n+/)
    .filter(Boolean)
    .map((line) => line.replace(/^\d+[\).\s]+/, '').trim())

  const toggleCheck = (i) =>
    setCheckedItems((prev) => ({ ...prev, [i]: !prev[i] }))

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <Link to="/" className="hover:text-electric">Dashboard</Link>
        <span>/</span>
        <Link to="/leads" className="hover:text-electric">Leads</Link>
        <span>/</span>
        <span className="text-white">{lead.company_name}</span>
      </div>

      <Link to="/leads" className="inline-flex items-center gap-1 text-gray-400 hover:text-electric text-sm">
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>

      <div className="bg-card/80 border border-electric/15 rounded-xl p-6 flex flex-wrap justify-between gap-6 card-glow">
        <div>
          <h1 className="text-[28px] font-bold text-white">{lead.company_name}</h1>
          <p className="text-gray-400 mt-1">
            {lead.contact_name} · {lead.email}
            {lead.phone && ` · ${lead.phone}`}
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="text-xs bg-navy px-3 py-1 rounded-full border border-electric/10">{lead.industry}</span>
            <span className="text-xs bg-navy px-3 py-1 rounded-full border border-electric/10 capitalize">
              {lead.lead_source?.replace(/_/g, ' ')}
            </span>
            <span className="text-xs bg-navy px-3 py-1 rounded-full border border-electric/10">{lead.location}</span>
          </div>
        </div>
        <div className="text-center">
          <div
            className="inline-flex flex-col items-center justify-center w-28 h-28 rounded-full border-2 mb-2"
            style={{
              borderColor: scoreColor(lead.qualification_score),
              boxShadow: `0 0 24px ${scoreColor(lead.qualification_score)}40`,
            }}
          >
            <Flame className="w-6 h-6 mb-1" style={{ color: scoreColor(lead.qualification_score) }} />
            <span className="font-heading font-bold text-lg" style={{ color: scoreColor(lead.qualification_score) }}>
              {(status || 'pending').toUpperCase()}
            </span>
          </div>
          <p className="font-heading text-2xl font-bold" style={{ color: scoreColor(lead.qualification_score) }}>
            Score: {lead.qualification_score != null ? Math.round(lead.qualification_score) : '—'} / 100
          </p>
          <p className="text-gray-500 text-sm mt-1">
            Qualified {formatDateTime(lead.qualified_at)}
          </p>
          <button
            type="button"
            onClick={handleRequalify}
            disabled={requalifying}
            className="mt-3 inline-flex items-center gap-1 text-sm text-electric border border-electric/30 px-3 py-1.5 rounded-lg hover:bg-electric/10 disabled:opacity-50"
          >
            <Zap className={`w-4 h-4 ${requalifying ? 'animate-spin' : ''}`} />
            {requalifying ? 'Qualifying...' : 'Re-Qualify with AI'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className={`bg-card border border-electric/15 rounded-xl p-5 border-l-4 ${borderColor} card-glow`}>
            <h3 className="flex items-center gap-2 font-heading font-semibold text-electric mb-3">
              <Sparkles className="w-5 h-5" /> AI Qualification Analysis
            </h3>
            {status === 'pending' && lead.ai_reasoning?.includes('429') && (
              <div className="mb-3 rounded-lg border border-amber/40 bg-amber/10 px-3 py-2 text-sm text-amber">
                Gemini rate limit hit — wait 1–2 minutes, then click Re-Qualify with AI below.
              </div>
            )}
            <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">
              {lead.ai_reasoning || 'Qualification in progress…'}
            </p>
          </div>

          <div className="bg-card border border-electric/15 rounded-xl p-5 card-glow">
            <h3 className="font-heading font-semibold mb-4">AI Recommendations</h3>
            <ol className="space-y-3">
              {(recommendations.length ? recommendations : ['No recommendations yet.']).map((item, i) => (
                <li key={i} className="flex gap-3 items-start">
                  <input
                    type="checkbox"
                    checked={!!checkedItems[i]}
                    onChange={() => toggleCheck(i)}
                    className="mt-1 rounded"
                  />
                  <span className={checkedItems[i] ? 'line-through opacity-50 text-gray-400' : 'text-gray-200'}>
                    {item}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="bg-card border border-electric/15 rounded-xl p-5 card-glow">
            <h3 className="font-heading font-semibold mb-4">Score Breakdown</h3>
            <div className="space-y-4">
              {Object.entries(BREAKDOWN_LABELS).map(([key, label]) => {
                const val = breakdown[key] ?? 0
                const barColor = val > 80 ? '#00FF9C' : '#00A8FF'
                return (
                  <div key={key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-400">{label}</span>
                      <span className="font-heading font-semibold">{val}</span>
                    </div>
                    <div className="h-2 bg-navy rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${val}%`, backgroundColor: barColor }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-card border border-electric/15 rounded-xl p-5 card-glow">
            <h3 className="font-heading font-semibold mb-4">Lead Information</h3>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <InfoRow label="Company Size" value={lead.company_size} />
              <InfoRow label="Annual Revenue" value={lead.annual_revenue || '—'} />
              <InfoRow label="Budget" value={lead.budget_range || '—'} />
              <InfoRow label="Engagement" value={
                <StatusBadge status={lead.engagement_level === 'high' ? 'hot' : lead.engagement_level === 'medium' ? 'warm' : 'cold'} />
              } />
              <InfoRow label="Website" value={lead.website || '—'} />
              <InfoRow label="Notes" value={lead.additional_notes || '—'} span />
            </dl>
          </div>

          <div className="bg-card border border-electric/15 rounded-xl p-5 space-y-2 card-glow">
            <h3 className="font-heading font-semibold mb-3">Quick Actions</h3>
            <button type="button" className="w-full flex items-center justify-center gap-2 bg-electric text-navy font-semibold py-2 rounded-lg text-sm">
              <Mail className="w-4 h-4" /> Send Email
            </button>
            <button type="button" className="w-full flex items-center justify-center gap-2 border border-electric/30 py-2 rounded-lg text-sm text-gray-300 hover:text-white">
              <Phone className="w-4 h-4" /> Schedule Call
            </button>
            <button type="button" className="w-full flex items-center justify-center gap-2 border border-electric/30 py-2 rounded-lg text-sm text-gray-300 hover:text-white">
              <Check className="w-4 h-4" /> Mark as Contacted
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value, span }) {
  return (
    <>
      <dt className="text-gray-500 col-span-1">{label}</dt>
      <dd className={`text-white col-span-1 ${span ? 'col-span-2' : ''}`}>{value}</dd>
    </>
  )
}
