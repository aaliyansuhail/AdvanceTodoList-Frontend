import axios from 'axios'

const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) || 'https://advance-todo-list-backend--mrsuhail76.replit.app'

const isValidObjectId = (value) => /^[a-f\d]{24}$/i.test(String(value || '').trim())

const safeJwtPayload = (token) => {
  try {
    const parts = String(token || '').split('.')
    if (parts.length !== 3) return null
    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    while (base64.length % 4) base64 += '='
    const json = atob(base64)
    return JSON.parse(json)
  } catch {
    return null
  }
}

const isTokenExpired = (token) => {
  const payload = safeJwtPayload(token)
  const exp = Number(payload?.exp || 0)
  if (!exp) return false
  return Date.now() >= exp * 1000
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('authToken')
    if (token) {
      if (isTokenExpired(token)) {
        localStorage.removeItem('authToken')
        localStorage.removeItem('currentUser')
      } else {
        config.headers = config.headers || {}
        if (typeof config.headers.set === 'function') {
          config.headers.set('authorization', `Bearer ${token}`)
        } else {
          config.headers.authorization = `Bearer ${token}`
        }
      }
    }

    const stored = localStorage.getItem('currentUser')
    if (stored) {
      const user = JSON.parse(stored)
      const userId = String(user?.id || user?._id || user?.userId || '').trim()

      if (userId && !isValidObjectId(userId)) {
        localStorage.removeItem('currentUser')
        return config
      }

      if (userId) {
        config.headers = config.headers || {}
        if (typeof config.headers.set === 'function') {
          config.headers.set('x-user-id', userId)
        } else {
          config.headers['x-user-id'] = userId
        }
      }
    }
  } catch {
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    try {
      const status = error?.response?.status
      if (status === 401) {
        localStorage.removeItem('authToken')
        localStorage.removeItem('currentUser')
      }
    } catch {
    }
    return Promise.reject(error)
  }
)

export default api
