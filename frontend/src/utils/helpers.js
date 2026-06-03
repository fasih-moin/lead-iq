export function statusBadgeClass(status) {
  const map = {
    hot: 'bg-neon/20 text-neon border-neon/40',
    warm: 'bg-amber/20 text-amber border-amber/40',
    cold: 'bg-steel/20 text-steel border-steel/40',
    pending: 'bg-gray-500/20 text-gray-400 border-gray-500/40 pending-pulse',
  }
  return map[status] || map.pending
}

export function scoreColor(score) {
  if (score == null) return '#6B8CAE'
  if (score >= 70) return '#00FF9C'
  if (score >= 40) return '#F59E0B'
  return '#6B8CAE'
}

export function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDateTime(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export const INDUSTRIES = [
  'SaaS',
  'FinTech',
  'Healthcare',
  'E-commerce',
  'Manufacturing',
  'Education',
  'Real Estate',
  'Retail',
  'Consulting',
  'Other',
]

export const COMPANY_SIZES = [
  '1-10',
  '11-50',
  '51-200',
  '201-500',
  '501-1000',
  '1000+',
]

export const REVENUE_OPTIONS = [
  '<$100K',
  '$100K-$500K',
  '$500K-$1M',
  '$1M-$10M',
  '$10M-$50M',
  '$50M+',
]

export const BUDGET_OPTIONS = [
  '<$5K',
  '$5K-$25K',
  '$25K-$100K',
  '$100K-$500K',
  '$500K+',
]

export const LEAD_SOURCES = [
  'referral',
  'website',
  'inbound_call',
  'cold_outreach',
  'trade_show',
  'social_media',
  'email_campaign',
  'other',
]
