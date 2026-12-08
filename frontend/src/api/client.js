import axios from 'axios'

// Backend origin, e.g. https://leadiq-api.vercel.app (no trailing /api/v1).
// Set VITE_API_URL in the frontend's Vercel project; Vite bakes it in at build time.
const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')

const client = axios.create({
  baseURL: `${API_ORIGIN}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
  },
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.detail ||
      (typeof error.response?.data === 'string'
        ? error.response.data
        : error.response?.data?.error) ||
      error.message ||
      'Request failed'
    return Promise.reject(new Error(message))
  },
)

export default client
