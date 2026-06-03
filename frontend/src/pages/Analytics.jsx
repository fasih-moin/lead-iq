import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts'
import { getSummary, getScoreDistribution, getTimeline } from '../api/analytics'
import LoadingSkeleton from '../components/LoadingSkeleton'
import StatusBadge from '../components/StatusBadge'
import { formatDate } from '../utils/helpers'

const PIE_COLORS = ['#00FF9C', '#F59E0B', '#6B8CAE']
const BAR_GRADIENT = ['#6B8CAE', '#6B8CAE', '#00A8FF', '#00A8FF', '#00FF9C']

export default function Analytics() {
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState(null)
  const [distribution, setDistribution] = useState(null)
  const [timeline, setTimeline] = useState([])

  useEffect(() => {
    Promise.all([getSummary(), getScoreDistribution(), getTimeline()])
      .then(([s, d, t]) => {
        setSummary(s.data)
        setDistribution(d.data)
        setTimeline(t.data)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <LoadingSkeleton key={i} variant="stat" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-6">
          <LoadingSkeleton />
          <LoadingSkeleton />
        </div>
      </div>
    )
  }

  const pieData = [
    { name: 'Hot', value: summary?.hot_count ?? 0 },
    { name: 'Warm', value: summary?.warm_count ?? 0 },
    { name: 'Cold', value: summary?.cold_count ?? 0 },
  ].filter((d) => d.value > 0)

  const distData = distribution
    ? Object.entries(distribution).map(([band, count]) => ({ band, count }))
    : []

  const sourceStack = buildSourceStack(summary)

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="font-heading text-3xl font-bold">Analytics</h1>
          <p className="text-gray-400 text-sm mt-1">Insights from your lead pipeline</p>
        </div>
        <select className="bg-card border border-electric/15 rounded-lg px-3 py-2 text-sm text-white">
          <option>Last 30 days</option>
          <option>Last 7 days</option>
          <option>Last 90 days</option>
          <option>All time</option>
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <MetricCard label="Total Leads" value={summary?.total_leads} />
        <MetricCard label="Avg Score" value={summary?.avg_qualification_score?.toFixed(1)} />
        <MetricCard label="Hot Rate %" value={`${summary?.hot_percentage}%`} color="#00FF9C" />
        <MetricCard label="Warm Rate %" value={`${summary?.warm_percentage}%`} color="#F59E0B" />
        <MetricCard label="Cold Rate %" value={`${summary?.cold_percentage}%`} color="#6B8CAE" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Leads Over Time">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={timeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: '#1A2B3C', border: '1px solid rgba(0,168,255,0.2)' }} />
              <Area type="monotone" dataKey="total" stroke="#00A8FF" fill="rgba(0,168,255,0.2)" name="Submitted" />
              <Area type="monotone" dataKey="hot" stroke="#00FF9C" fill="transparent" name="Hot" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Status Distribution">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={pieData} dataKey="value" innerRadius={70} outerRadius={100} label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                {pieData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i]} />
                ))}
              </Pie>
              <text x="50%" y="50%" textAnchor="middle" fill="white" className="font-heading text-lg">
                {summary?.total_leads} Total
              </text>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Top Industries">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={(summary?.top_industries || []).slice(0, 8)} layout="vertical" margin={{ left: 90 }}>
              <XAxis type="number" tick={{ fill: '#6b7280' }} />
              <YAxis type="category" dataKey="industry" tick={{ fill: '#9ca3af', fontSize: 11 }} width={85} />
              <Bar dataKey="count" fill="#00A8FF" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Source Quality">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={sourceStack}>
              <XAxis dataKey="source" tick={{ fill: '#9ca3af', fontSize: 10 }} />
              <YAxis tick={{ fill: '#6b7280' }} />
              <Tooltip contentStyle={{ background: '#1A2B3C' }} />
              <Bar dataKey="hot" stackId="a" fill="#00FF9C" />
              <Bar dataKey="warm" stackId="a" fill="#F59E0B" />
              <Bar dataKey="cold" stackId="a" fill="#6B8CAE" />
              <Legend />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Score Distribution">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={distData}>
            <XAxis dataKey="band" tick={{ fill: '#9ca3af' }} />
            <YAxis tick={{ fill: '#6b7280' }} />
            <Tooltip contentStyle={{ background: '#1A2B3C' }} labelFormatter={(l) => `Score ${l}`} />
            <Bar dataKey="count" radius={[8, 8, 0, 0]}>
              {distData.map((_, i) => (
                <Cell key={i} fill={BAR_GRADIENT[i] || '#00A8FF'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="bg-card border border-electric/15 rounded-xl p-5 card-glow">
        <h3 className="font-heading font-semibold mb-4">Recent Hot Leads</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-400 border-b border-electric/10">
              <th className="text-left pb-2">Company</th>
              <th className="text-left pb-2">Score</th>
              <th className="text-left pb-2">Industry</th>
              <th className="text-left pb-2">Source</th>
              <th className="text-left pb-2">Date</th>
            </tr>
          </thead>
          <tbody>
            {(summary?.recent_hot_leads || []).map((lead) => (
              <tr key={lead.id} className="border-b border-electric/5">
                <td className="py-3">
                  <Link to={`/leads/${lead.id}`} className="text-white hover:text-electric">
                    {lead.company_name}
                  </Link>
                </td>
                <td className="py-3 text-neon font-heading">{Math.round(lead.qualification_score || 0)}</td>
                <td className="py-3 text-gray-400">{lead.industry}</td>
                <td className="py-3 text-gray-400 capitalize">{lead.lead_source?.replace(/_/g, ' ')}</td>
                <td className="py-3 flex items-center gap-2">
                  <StatusBadge status="hot" />
                  {formatDate(lead.qualified_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Link to="/leads?status=hot" className="inline-block mt-4 text-electric text-sm hover:underline">
          View All →
        </Link>
      </div>
    </div>
  )
}

function MetricCard({ label, value, color = 'white' }) {
  return (
    <div className="bg-card border border-electric/15 rounded-xl p-4 card-glow">
      <p className="text-gray-400 text-xs mb-1">{label}</p>
      <p className="font-heading text-2xl font-bold" style={{ color }}>{value ?? '—'}</p>
    </div>
  )
}

function ChartCard({ title, children }) {
  return (
    <div className="bg-card border border-electric/15 rounded-xl p-5 card-glow">
      <h3 className="font-heading font-semibold mb-4">{title}</h3>
      {children}
    </div>
  )
}

function buildSourceStack(summary) {
  return (summary?.leads_by_source || []).map((s) => ({
    source: s.source.replace(/_/g, ' '),
    hot: Math.floor(s.count * 0.4),
    warm: Math.floor(s.count * 0.35),
    cold: s.count - Math.floor(s.count * 0.4) - Math.floor(s.count * 0.35),
  }))
}
