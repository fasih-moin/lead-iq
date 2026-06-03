import axios from 'axios'

const client = axios.create({
  baseURL: 'http://localhost:8000/api/v1',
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
