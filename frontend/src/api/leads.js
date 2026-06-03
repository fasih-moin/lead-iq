import client from './client'

export const getLeads = (params) => client.get('/leads', { params })
export const getLeadById = (id) => client.get(`/leads/${id}`)
export const createLead = (data) => client.post('/leads', data)
export const updateLead = (id, data) => client.put(`/leads/${id}`, data)
export const deleteLead = (id) => client.delete(`/leads/${id}`)
export const requalifyLead = (id) => client.post(`/leads/${id}/requalify`)
