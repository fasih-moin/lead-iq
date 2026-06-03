import { Link } from 'react-router-dom'
import {
  Flame,
  Thermometer,
  Snowflake,
  Users,
} from 'lucide-react'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts'
import { useAnalyticsSummary, useTimeline } from '../hooks/useLeads'
import LoadingSkeleton from '../components/LoadingSkeleton'
import StatusBadge from '../components/StatusBadge'
import ScoreCircle from '../components/ScoreCircle'
import { formatDate } from '../utils/helpers'
import { getLeads } from '../api/leads'
import { useEffect, useState } from 'react'

const PIE_COLORS = ['#00FF9C', '#F59E0B', '#6B8CAE']

export default function Dashboard() {
  const { loading: sumLoading, data: summary } = useAnalyticsSummary()
  const { loading: tlLoading, data: timeline } = useTimeline()
  const [recentLeads, setRecentLeads] = useState([])

  useEffect(() => {
    getLeads({ per_page: 5, page: 1 }).then((res) => setRecentLeads(res.data.leads))
  }, [])

  const loading = sumLoading || tlLoading

  const pieData = summary
    ? [
        { name: 'Hot', value: summary.hot_count },
        { name: 'Warm', value: summary.warm_count },
        { name: 'Cold', value: summary.cold_count },
      ].filter((d) => d.value > 0)
    : []

  const timeline14 = (timeline || []).slice(-14).map((d) => ({
    date: d.date.slice(5),
    total: d.total,
    hot: d.hot,
  }))

  const industryData = (summary?.top_industries || []).slice(0, 5)

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <LoadingSkeleton key={i} variant="stat" />
          ))}
        </div>
        <div className="grid grid-cols-5 gap-6">
          <div className="col-span-3"><LoadingSkeleton /></div>
          <div className="col-span-2"><LoadingSkeleton /></div>
        </div>
        <LoadingSkeleton />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Leads" value={summary?.total_leads ?? 0} color="white" />
        <StatCard
          icon={Flame}
          label="Hot Leads"
          value={summary?.hot_count ?? 0}
          color="#00FF9C"
          subtitle="Immediate action required"
        />
        <StatCard icon={Thermometer} label="Warm Leads" value={summary?.warm_count ?? 0} color="#F59E0B" />
        <StatCard icon={Snowflake} label="Cold Leads" value={summary?.cold_count ?? 0} color="#6B8CAE" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-card border border-electric/15 rounded-xl p-5 card-glow">
          <h3 className="font-heading font-semibold text-lg mb-4">Recent Leads</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 text-left border-b border-electric/10">
                  <th className="pb-2">Company</th>
                  <th className="pb-2">Contact</th>
                  <th className="pb-2">Score</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2">Date</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {recentLeads.map((lead) => (
                  <tr key={lead.id} className="border-b border-electric/5 hover:bg-white/5">
                    <td className="py-3 font-medium">{lead.company_name}</td>
                    <td className="py-3 text-gray-400">{lead.contact_name}</td>
                    <td className="py-3"><ScoreCircle score={lead.qualification_score} /></td>
                    <td className="py-3"><StatusBadge status={lead.qualification_status} /></td>
                    <td className="py-3 text-gray-400">{formatDate(lead.created_at)}</td>
                    <td className="py-3">
                      <Link to={`/leads/${lead.id}`} className="text-electric text-xs hover:underline">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link to="/leads" className="inline-block mt-4 text-electric text-sm hover:underline">
            View All Leads →
          </Link>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card border border-electric/15 rounded-xl p-5 card-glow">
            <h3 className="font-heading font-semibold mb-4">Lead Distribution</h3>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={pieData} dataKey="value" innerRadius={50} outerRadius={70} paddingAngle={2}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#1A2B3C', border: '1px solid rgba(0,168,255,0.2)' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 text-xs mt-2">
              {pieData.map((d, i) => (
                <span key={d.name} style={{ color: PIE_COLORS[i] }}>
                  {d.name}: {d.value}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-card border border-electric/15 rounded-xl p-5 card-glow">
            <h3 className="font-heading font-semibold mb-4">Top Industries</h3>
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={industryData} layout="vertical" margin={{ left: 80 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="industry" tick={{ fill: '#9ca3af', fontSize: 11 }} width={75} />
                <Bar dataKey="count" fill="#00A8FF" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-card border border-electric/15 rounded-xl p-5 card-glow">
        <h3 className="font-heading font-semibold mb-4">Qualification Activity</h3>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={timeline14}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#1A2B3C', border: '1px solid rgba(0,168,255,0.2)' }} />
            <Area type="monotone" dataKey="total" stroke="#00A8FF" fill="rgba(0,168,255,0.2)" name="Submitted" />
            <Area type="monotone" dataKey="hot" stroke="#00FF9C" fill="rgba(0,255,156,0.1)" name="Hot Qualified" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color, subtitle }) {
  return (
    <div className="bg-card border border-electric/15 rounded-xl p-5 card-glow">
      <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
        <Icon className="w-4 h-4" style={{ color }} />
        {label}
      </div>
      <p className="font-heading text-3xl font-bold" style={{ color }}>
        {value}
      </p>
      {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
    </div>
  )
}
