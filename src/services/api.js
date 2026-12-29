
import axios from 'axios'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

function getSavedToken() {
  return (
    localStorage.getItem('nexoraToken') ||
    localStorage.getItem('nexora_token')
  )
}

function authenticatedHeaders(headers = {}) {
  const token = getSavedToken()

  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  }
}

// Axios API instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach saved token to Axios requests
api.interceptors.request.use((config) => {
  const token = getSavedToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// Handle expired or invalid sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadToken = Boolean(getSavedToken())

      localStorage.removeItem('nexoraToken')
      localStorage.removeItem('nexora_token')
      localStorage.removeItem('nexoraUser')

      if (hadToken && window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    }

    return Promise.reject(error)
  }
)

// Fetch-based API request
export async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authenticatedHeaders(options.headers),
    },
  })

  const data = await response.json()

  if (!response.ok) {
    if (response.status === 401) {
      const hadToken = Boolean(getSavedToken())

      localStorage.removeItem('nexoraToken')
      localStorage.removeItem('nexora_token')
      localStorage.removeItem('nexoraUser')

      if (hadToken && window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    }

    throw new Error(data.message || 'Something went wrong')
  }

  return data
}

// Fetch-based file download
export async function apiDownload(endpoint, fallbackFileName) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: authenticatedHeaders(),
  })

  if (!response.ok) {
    let message = 'Unable to download report'

    try {
      const data = await response.json()
      message = data.message || message
    } catch (error) {
      console.error(
        'Report download returned a non-JSON error',
        error
      )
    }

    throw new Error(message)
  }

  const contentDisposition =
    response.headers.get('Content-Disposition') || ''

  const fileName =
    contentDisposition.match(/filename="([^"]+)"/i)?.[1] ||
    fallbackFileName

  return {
    blob: await response.blob(),
    fileName,
  }
}

export default api
