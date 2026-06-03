import { useState } from 'react'
import { X, Zap } from 'lucide-react'
import { createLead } from '../api/leads'
import {
  INDUSTRIES,
  COMPANY_SIZES,
  REVENUE_OPTIONS,
  BUDGET_OPTIONS,
  LEAD_SOURCES,
} from '../utils/helpers'

const inputClass =
  'w-full bg-card border border-electric/15 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-electric/50'

const labelClass = 'block text-xs font-medium text-gray-400 mb-1'

const sectionClass = 'text-electric text-xs font-semibold uppercase tracking-wider mb-3'

export default function AddLeadModal({ open, onClose, onSuccess }) {
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    company_name: '',
    contact_name: '',
    email: '',
    phone: '',
    website: '',
    company_size: '51-200',
    industry: 'SaaS',
    location: '',
    annual_revenue: '',
    budget_range: '',
    engagement_level: 'medium',
    lead_source: 'website',
    additional_notes: '',
  })

  if (!open) return null

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }))

  const validate = () => {
    const e = {}
    if (!form.company_name.trim()) e.company_name = 'Required'
    if (!form.contact_name.trim()) e.contact_name = 'Required'
    if (!form.email.trim()) e.email = 'Required'
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = 'Invalid email'
    if (!form.location.trim()) e.location = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        phone: form.phone || undefined,
        website: form.website || undefined,
        annual_revenue: form.annual_revenue || undefined,
        budget_range: form.budget_range || undefined,
        additional_notes: form.additional_notes || undefined,
      }
      await createLead(payload)
      onSuccess?.()
      onClose()
    } catch (err) {
      setErrors({ submit: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden />
      <div className="relative ml-auto w-full max-w-[40%] min-w-[360px] h-full bg-navy border-l border-electric/20 flex flex-col shadow-2xl">
        <div className="p-6 border-b border-electric/10 flex justify-between items-start">
          <div>
            <h2 className="text-xl font-bold text-white">Add New Lead</h2>
            <p className="text-sm text-gray-400 mt-1">
              AI will qualify this lead automatically
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-8">
          <section>
            <p className={sectionClass}>Contact Information</p>
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Company Name *</label>
                <input className={inputClass} value={form.company_name} onChange={(e) => set('company_name', e.target.value)} />
                {errors.company_name && <p className="text-red-400 text-xs mt-1">{errors.company_name}</p>}
              </div>
              <div>
                <label className={labelClass}>Contact Name *</label>
                <input className={inputClass} value={form.contact_name} onChange={(e) => set('contact_name', e.target.value)} />
                {errors.contact_name && <p className="text-red-400 text-xs mt-1">{errors.contact_name}</p>}
              </div>
              <div>
                <label className={labelClass}>Email *</label>
                <input type="email" className={inputClass} value={form.email} onChange={(e) => set('email', e.target.value)} />
                {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
              </div>
              <div>
                <label className={labelClass}>Phone</label>
                <input className={inputClass} value={form.phone} onChange={(e) => set('phone', e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Website</label>
                <input className={inputClass} value={form.website} onChange={(e) => set('website', e.target.value)} />
              </div>
            </div>
          </section>

          <section>
            <p className={sectionClass}>Company Profile</p>
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Company Size</label>
                <select className={inputClass} value={form.company_size} onChange={(e) => set('company_size', e.target.value)}>
                  {COMPANY_SIZES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Industry</label>
                <select className={inputClass} value={form.industry} onChange={(e) => set('industry', e.target.value)}>
                  {INDUSTRIES.map((i) => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Location *</label>
                <input className={inputClass} value={form.location} onChange={(e) => set('location', e.target.value)} />
                {errors.location && <p className="text-red-400 text-xs mt-1">{errors.location}</p>}
              </div>
              <div>
                <label className={labelClass}>Annual Revenue</label>
                <select className={inputClass} value={form.annual_revenue} onChange={(e) => set('annual_revenue', e.target.value)}>
                  <option value="">Select...</option>
                  {REVENUE_OPTIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section>
            <p className={sectionClass}>Deal Details</p>
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Budget Range</label>
                <select className={inputClass} value={form.budget_range} onChange={(e) => set('budget_range', e.target.value)}>
                  <option value="">Select...</option>
                  {BUDGET_OPTIONS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Engagement Level</label>
                <div className="flex gap-2">
                  {['low', 'medium', 'high'].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => set('engagement_level', level)}
                      className={`flex-1 py-2 rounded-full text-sm capitalize ${
                        form.engagement_level === level
                          ? 'bg-electric text-navy font-semibold'
                          : 'bg-card border border-electric/15 text-gray-400'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelClass}>Lead Source</label>
                <select className={inputClass} value={form.lead_source} onChange={(e) => set('lead_source', e.target.value)}>
                  {LEAD_SOURCES.map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Additional Notes</label>
                <textarea
                  rows={4}
                  className={inputClass}
                  placeholder="Context that helps AI qualify this lead..."
                  value={form.additional_notes}
                  onChange={(e) => set('additional_notes', e.target.value)}
                />
              </div>
            </div>
          </section>

          {errors.submit && <p className="text-red-400 text-sm">{errors.submit}</p>}
        </form>

        <div className="p-6 border-t border-electric/10 space-y-4">
          <div className="flex items-start gap-2 text-sm text-gray-400 bg-card/50 rounded-lg p-3">
            <Zap className="w-4 h-4 text-electric shrink-0 mt-0.5" />
            <span>AI will score this lead across 5 criteria in seconds.</span>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 py-2 text-gray-400 hover:text-white text-sm">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              onClick={handleSubmit}
              className="flex-[2] bg-electric text-navy font-semibold py-2 rounded-lg text-sm disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit & Qualify'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
