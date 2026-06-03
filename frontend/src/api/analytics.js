import client from './client'

export const getSummary = () => client.get('/analytics/summary')
export const getScoreDistribution = () => client.get('/analytics/score-distribution')
export const getTimeline = () => client.get('/analytics/timeline')
