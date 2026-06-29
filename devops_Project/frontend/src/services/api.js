import axios from 'axios'

export const api = axios.create({
  baseURL: '',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    const isLoginCall = err.config?.url?.includes('/auth/login')
    if (err.response?.status === 401 && !isLoginCall) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const ticketService = {
  create:       (data)            => api.post('/tickets', data),
  getAll:       ()                => api.get('/tickets'),
  getById:      (id)              => api.get(`/tickets/${id}`),
  update:       (id, data)        => api.put(`/tickets/${id}`, data),
  approve:      (id)              => api.post(`/tickets/${id}/approve`),
  reject:       (id)              => api.post(`/tickets/${id}/reject`),
  assign:       (id, engineerId)  => api.post(`/tickets/${id}/assign`, { engineer_id: engineerId }),
  getEngineers: ()                => api.get('/tickets/engineers'),
  delete:       (id)              => api.delete(`/tickets/${id}`),
}

export const dashboardService = {
  get: () => api.get('/dashboard'),
}
