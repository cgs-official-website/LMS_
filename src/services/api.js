
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach the saved login token to API requests.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nexoraToken')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// Handle expired or invalid login sessions.
api.interceptors.response.use(
  (response) => response,

  (error) => {
    if (error.response?.status === 401) {
      const hadToken = Boolean(
        localStorage.getItem('nexoraToken')
      )

      localStorage.removeItem('nexoraToken')
      localStorage.removeItem('nexoraUser')

      if (hadToken && window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    }

    return Promise.reject(error)
  }
)

export default api
