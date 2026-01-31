import api from '../api'

export async function listTodos(params = {}) {
  const res = await api.get('/api/todos', { params })
  return res?.data?.todos || []
}

export async function createTodo(payload) {
  const res = await api.post('/api/todos', payload)
  return res?.data?.todo
}

export async function updateTodo(id, payload) {
  const res = await api.put(`/api/todos/${id}`, payload)
  return res?.data?.todo
}

export async function deleteTodo(id) {
  const res = await api.delete(`/api/todos/${id}`)
  return res?.data
}

export async function completeTodo(id) {
  const res = await api.post(`/api/todos/${id}/complete`)
  return res?.data
}

export async function getTodoStats() {
  const res = await api.get('/api/todos/stats')
  return res?.data
}

export async function listCategories() {
  const res = await api.get('/api/todos/categories')
  return res?.data?.categories || []
}
