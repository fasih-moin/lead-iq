import { useState, useEffect, useCallback } from 'react'
import * as leadsApi from '../api/leads'
import * as analyticsApi from '../api/analytics'

function useAsync(fetcher, deps = []) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetcher()
      setData(res.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, deps)

  useEffect(() => {
    refetch()
  }, [refetch])

  return { loading, error, data, refetch }
}

export function useLeads(params) {
  const paramsKey = JSON.stringify(params || {})
  return useAsync(() => leadsApi.getLeads(params), [paramsKey])
}

export function useLead(id) {
  return useAsync(
    () => (id ? leadsApi.getLeadById(id) : Promise.resolve({ data: null })),
    [id],
  )
}

export function useAnalyticsSummary() {
  return useAsync(() => analyticsApi.getSummary(), [])
}

export function useScoreDistribution() {
  return useAsync(() => analyticsApi.getScoreDistribution(), [])
}

export function useTimeline() {
  return useAsync(() => analyticsApi.getTimeline(), [])
}

export { leadsApi, analyticsApi }
