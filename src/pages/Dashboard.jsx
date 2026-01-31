import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Stack,
  Paper,
  Divider,
  Avatar,
  Box,
  Button,
  Tabs,
  Tab,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  LinearProgress,
  Typography,
  TextField,
  InputAdornment,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  FormControlLabel,
  Switch,
  Fade,
  Grow,
  Tooltip,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked'
import AutorenewIcon from '@mui/icons-material/Autorenew'
import TodayRoundedIcon from '@mui/icons-material/TodayRounded'
import DateRangeRoundedIcon from '@mui/icons-material/DateRangeRounded'
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import { io } from 'socket.io-client'
import { useToast } from '../toast/ToastProvider'
import { listTodos, createTodo, updateTodo, deleteTodo, completeTodo, getTodoStats, listCategories } from '../todos/todoService'
import api from '../api'

const SOCKET_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) || 'https://advance-todo-list-backend--mrsuhail76.replit.app'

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

const formatDateLabel = (value) => {
  if (!value) return 'No due date'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return 'No due date'
  return d.toLocaleDateString()
}

const toDateInputValue = (value) => {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const yyyy = String(d.getFullYear())
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

const toDateTimeLocalValue = (value) => {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const yyyy = String(d.getFullYear())
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`
}

const priorityColor = (priority) => {
  if (priority === 'high') return 'error'
  if (priority === 'low') return 'success'
  return 'warning'
}

const completionPercent = (completed, total) => {
  if (!total) return 0
  return Math.round((Number(completed || 0) / Number(total)) * 100)
}

const StatCard = ({ title, icon, stats, percent, loading, accent = 'primary.main' }) => {
  const total = Number(stats?.total || 0)
  const completed = Number(stats?.completed || 0)
  const pending = Number(stats?.pending || 0)
  const overdue = Number(stats?.overdue || 0)

  const resolveAccent = (theme) => {
    if (typeof accent !== 'string') return theme.palette.primary.main
    if (accent.startsWith('#') || accent.startsWith('rgb') || accent.startsWith('hsl')) return accent
    const parts = accent.split('.')
    if (parts.length === 2) {
      const [p, k] = parts
      return theme.palette?.[p]?.[k] || theme.palette.primary.main
    }
    return accent
  }

  return (
    <Card
      elevation={0}
      sx={(theme) => {
        const a = resolveAccent(theme)
        return {
          borderRadius: 4,
          border: '1px solid',
          borderColor: 'rgba(15,23,42,0.10)',
          bgcolor: 'transparent',
          backdropFilter: 'blur(12px)',
          backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0.70) 0%, rgba(255,255,255,0.52) 55%, rgba(255,255,255,0.62) 100%), radial-gradient(700px 240px at 10% 0%, ${a}26, transparent 60%), radial-gradient(700px 260px at 90% 10%, rgba(14,165,233,0.16), transparent 62%)`,
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 20px 80px rgba(15, 23, 42, 0.12)',
          transform: 'translateZ(0)',
          transition: 'transform 200ms ease, box-shadow 200ms ease',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0 28px 110px rgba(15, 23, 42, 0.16)',
          },
          '@keyframes statCardGlow': {
            '0%': { transform: 'translate3d(-2%, -2%, 0) scale(1)', opacity: 0.5 },
            '50%': { transform: 'translate3d(2%, 2%, 0) scale(1.02)', opacity: 0.75 },
            '100%': { transform: 'translate3d(-2%, -2%, 0) scale(1)', opacity: 0.5 },
          },
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: -2,
            pointerEvents: 'none',
            background: `radial-gradient(520px 180px at 15% 0%, ${a}38, transparent 62%), radial-gradient(520px 200px at 85% 5%, rgba(14,165,233,0.26), transparent 64%)`,
            filter: 'blur(18px)',
            opacity: 0.6,
            animation: 'statCardGlow 12s ease-in-out infinite',
          },
        }
      }}
    >
      <CardContent sx={{ position: 'relative', zIndex: 1 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
          <Box
            sx={(theme) => {
              const a = resolveAccent(theme)
              return {
                width: 40,
                height: 40,
                borderRadius: 3,
                display: 'grid',
                placeItems: 'center',
                color: a,
                bgcolor: 'rgba(255,255,255,0.55)',
                border: '1px solid rgba(15,23,42,0.10)',
                backgroundImage: `linear-gradient(135deg, ${a}22 0%, rgba(255,255,255,0.75) 55%, rgba(255,255,255,0.35) 100%)`,
                boxShadow: `0 16px 40px ${a}20`,
                transform: 'translateZ(0)',
              }
            }}
          >
            {icon}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle2" color="text.secondary" sx={{ lineHeight: 1.1 }}>
              {title}
            </Typography>
            <Typography variant="h6" fontWeight={900} sx={{ letterSpacing: -0.3 }}>
              {percent}%
            </Typography>
          </Box>
          <Box sx={{ flexGrow: 1 }} />
          <Box sx={{ position: 'relative', display: 'inline-flex' }}>
            <CircularProgress
              variant="determinate"
              value={loading ? 0 : percent}
              size={54}
              thickness={4}
              sx={{ color: accent }}
            />
            <Box
              sx={{
                top: 0,
                left: 0,
                bottom: 0,
                right: 0,
                position: 'absolute',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Typography variant="caption" fontWeight={900} color="text.secondary">
                {loading ? '...' : total}
              </Typography>
            </Box>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip
            size="small"
            label={`Completed: ${loading ? '...' : completed}`}
            color="success"
            variant="outlined"
            sx={{
              borderRadius: 999,
              fontWeight: 900,
              bgcolor: 'rgba(255,255,255,0.55)',
              borderColor: 'rgba(15,23,42,0.10)',
              backdropFilter: 'blur(10px)',
              transition: 'transform 160ms ease, box-shadow 160ms ease',
              '&:hover': {
                transform: 'translateY(-1px)',
                boxShadow: '0 14px 40px rgba(15,23,42,0.12)',
              },
            }}
          />
          <Chip
            size="small"
            label={`Pending: ${loading ? '...' : pending}`}
            color="warning"
            variant="outlined"
            sx={{
              borderRadius: 999,
              fontWeight: 900,
              bgcolor: 'rgba(255,255,255,0.55)',
              borderColor: 'rgba(15,23,42,0.10)',
              backdropFilter: 'blur(10px)',
              transition: 'transform 160ms ease, box-shadow 160ms ease',
              '&:hover': {
                transform: 'translateY(-1px)',
                boxShadow: '0 14px 40px rgba(15,23,42,0.12)',
              },
            }}
          />
          <Chip
            size="small"
            label={`Overdue: ${loading ? '...' : overdue}`}
            color="error"
            variant="outlined"
            sx={{
              borderRadius: 999,
              fontWeight: 900,
              bgcolor: 'rgba(255,255,255,0.55)',
              borderColor: 'rgba(15,23,42,0.10)',
              backdropFilter: 'blur(10px)',
              transition: 'transform 160ms ease, box-shadow 160ms ease',
              '&:hover': {
                transform: 'translateY(-1px)',
                boxShadow: '0 14px 40px rgba(15,23,42,0.12)',
              },
            }}
          />
        </Stack>
      </CardContent>
    </Card>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [user, setUser] = useState(null)
  const [realtimeTick, setRealtimeTick] = useState(0)
  const reminderTimeoutsRef = useRef({})
  const firedReminderKeysRef = useRef(new Set())
  const audioCtxRef = useRef(null)

  const [tab, setTab] = useState(0)
  const [view, setView] = useState('today')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [categories, setCategories] = useState([])
  const [todos, setTodos] = useState([])
  const [todosLoading, setTodosLoading] = useState(false)
  const [stats, setStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(false)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    title: '',
    category: '',
    description: '',
    scope: 'daily',
    priority: 'medium',
    dueDate: '',
    reminderAt: '',
    tags: '',
    recurringEnabled: false,
    recurringFrequency: 'monthly',
    recurringInterval: 1,
  })

  const initial = String(user?.name || user?.email || 'U')
    .trim()
    .slice(0, 1)
    .toUpperCase() || 'U'

  const closeDialog = () => {
    setDialogOpen(false)
    setEditing(null)
    setForm({
      title: '',
      category: '',
      description: '',
      scope: 'daily',
      priority: 'medium',
      dueDate: '',
      reminderAt: '',
      tags: '',
      recurringEnabled: false,
      recurringFrequency: 'monthly',
      recurringInterval: 1,
    })
  }

  const openCreate = () => {
    setEditing(null)
    setForm({
      title: '',
      category: '',
      description: '',
      scope: 'daily',
      priority: 'medium',
      dueDate: '',
      reminderAt: '',
      tags: '',
      recurringEnabled: false,
      recurringFrequency: 'monthly',
      recurringInterval: 1,
    })
    setDialogOpen(true)
  }

  const openEdit = (todo) => {
    setEditing(todo)
    setForm({
      title: String(todo?.title || ''),
      category: String(todo?.category || ''),
      description: String(todo?.description || ''),
      scope: String(todo?.scope || 'daily'),
      priority: String(todo?.priority || 'medium'),
      dueDate: toDateInputValue(todo?.dueDate),
      reminderAt: toDateTimeLocalValue(todo?.reminderAt),
      tags: Array.isArray(todo?.tags) ? todo.tags.join(', ') : String(todo?.tags || ''),
      recurringEnabled: Boolean(todo?.recurring?.enabled),
      recurringFrequency: String(todo?.recurring?.frequency || 'monthly'),
      recurringInterval: Number(todo?.recurring?.interval) || 1,
    })
    setDialogOpen(true)
  }

  const fetchTodos = async () => {
    setTodosLoading(true)
    try {
      const params = {}
      if (tab === 0) params.scope = 'daily'
      if (tab === 1) params.scope = 'weekly'
      if (tab === 2) params.scope = 'monthly'
      if (tab === 3) params.recurring = true

      const viewValue = String(view || '').trim().toLowerCase()
      if (viewValue && viewValue !== 'all') params.view = viewValue

      const q = String(search || '').trim()
      if (q) params.q = q

      const cat = String(category || '').trim()
      if (cat && cat !== 'all') params.category = cat

      const list = await listTodos(params)
      setTodos(Array.isArray(list) ? list : [])
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to fetch todos'
      showToast(msg, { severity: 'error' })
      const lower = String(msg).toLowerCase()
      if (lower.includes('unauthorized') || lower.includes('not verified')) {
        navigate('/login', { replace: true })
      }
    } finally {
      setTodosLoading(false)
    }
  }

  const fetchStats = async () => {
    setStatsLoading(true)
    try {
      const data = await getTodoStats()
      setStats(data || null)
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to fetch stats'
      showToast(msg, { severity: 'error' })
      const lower = String(msg).toLowerCase()
      if (lower.includes('unauthorized') || lower.includes('not verified')) {
        navigate('/login', { replace: true })
      }
    } finally {
      setStatsLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const list = await listCategories()
      setCategories(Array.isArray(list) ? list : [])
    } catch {
    }
  }

  useEffect(() => {
    let active = true

    const initUser = async () => {
      try {
        const stored = localStorage.getItem('currentUser')
        if (stored) {
          const u = JSON.parse(stored)
          const userId = String(u?.id || u?._id || u?.userId || '').trim()
          if (userId) {
            if (active) setUser(u)
            return
          }
        }
      } catch {
      }

      const token = localStorage.getItem('authToken')
      if (!token || isTokenExpired(token)) {
        try {
          localStorage.removeItem('authToken')
          localStorage.removeItem('currentUser')
        } catch {
        }
        if (active) navigate('/login', { replace: true })
        return
      }

      try {
        const res = await api.get('/api/users/me')
        const u = res?.data?.user
        if (u) {
          try {
            localStorage.setItem('currentUser', JSON.stringify(u))
          } catch {
          }
          if (active) setUser(u)
          return
        }
      } catch {
      }

      if (active) navigate('/login', { replace: true })
    }

    initUser()
    return () => {
      active = false
    }
  }, [navigate])

  const playAlarmSound = async () => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AC()
      }
      const ctx = audioCtxRef.current
      if (ctx?.state === 'suspended') {
        try {
          await ctx.resume()
        } catch {
        }
      }
      if (!ctx || ctx.state !== 'running') return

      const beep = (startTime, frequency) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(frequency, startTime)
        gain.gain.setValueAtTime(0.0001, startTime)
        gain.gain.exponentialRampToValueAtTime(0.18, startTime + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.22)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(startTime)
        osc.stop(startTime + 0.23)
      }

      const base = ctx.currentTime
      beep(base, 880)
      beep(base + 0.28, 988)
    } catch {
    }
  }

  const triggerReminder = (todo) => {
    const todoId = String(todo?._id || todo?.id || '')
    const at = String(todo?.reminderAt)
    const key = `${todoId}|${at}`
    if (firedReminderKeysRef.current.has(key)) return
    firedReminderKeysRef.current.add(key)
    showToast(`Reminder: ${String(todo?.title || 'Todo')}`, { severity: 'info' })
    playAlarmSound()
  }

  useEffect(() => {
    const timeouts = reminderTimeoutsRef.current || {}
    Object.values(timeouts).forEach((t) => {
      try {
        clearTimeout(t)
      } catch {
      }
    })
    reminderTimeoutsRef.current = {}

    const now = Date.now()
    for (const t of Array.isArray(todos) ? todos : []) {
      if (!t?.reminderAt) continue
      if (String(t?.status || '').toLowerCase() === 'completed') continue
      const ms = new Date(t.reminderAt).getTime()
      if (Number.isNaN(ms)) continue

      const todoId = String(t?._id || t?.id || '')
      const at = String(t.reminderAt)
      const key = `${todoId}|${at}`

      const delay = ms - now
      if (delay <= 0) {
        if (delay >= -60000) {
          triggerReminder(t)
        }
        continue
      }

      if (delay > 2147483647) continue
      const timeoutId = setTimeout(() => triggerReminder(t), delay)
      reminderTimeoutsRef.current[key] = timeoutId
    }

    const intervalId = setInterval(() => {
      try {
        const current = Date.now()
        for (const t of Array.isArray(todos) ? todos : []) {
          if (!t?.reminderAt) continue
          if (String(t?.status || '').toLowerCase() === 'completed') continue
          const ms = new Date(t.reminderAt).getTime()
          if (Number.isNaN(ms)) continue
          const delay = ms - current
          if (delay <= 0 && delay >= -60000) {
            triggerReminder(t)
          }
        }
      } catch {
      }
    }, 15000)

    return () => {
      try {
        clearInterval(intervalId)
      } catch {
      }
      const map = reminderTimeoutsRef.current || {}
      Object.values(map).forEach((t) => {
        try {
          clearTimeout(t)
        } catch {
        }
      })
      reminderTimeoutsRef.current = {}
    }
  }, [todos, showToast])

  useEffect(() => {
    if (!user) return
    fetchStats()
    fetchCategories()
  }, [user, realtimeTick])

  useEffect(() => {
    if (!user) return
    if (tab === 3) {
      setView('all')
    }
    fetchTodos()
  }, [tab, view, category, user, realtimeTick])

  useEffect(() => {
    if (!user) return
    const token = localStorage.getItem('authToken')
    const userId = String(user?.id || user?._id || user?.userId || '').trim()
    if (!token && !userId) return

    let socket
    try {
      socket = io(SOCKET_BASE_URL, {
        auth: {
          token: token || '',
          userId,
        },
        transports: ['websocket', 'polling'],
      })
    } catch {
      return
    }

    const onChanged = () => {
      setRealtimeTick((t) => t + 1)
    }

    socket.on('todos:changed', onChanged)
    return () => {
      try {
        socket.off('todos:changed', onChanged)
        socket.disconnect()
      } catch {
      }
    }
  }, [user])

  useEffect(() => {
    const handler = async () => {
      try {
        const AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AC()
        }
        const ctx = audioCtxRef.current
        if (ctx?.state === 'suspended') {
          try {
            await ctx.resume()
          } catch {
          }
        }
      } catch {
      }
    }

    try {
      window.addEventListener('pointerdown', handler, { once: true })
    } catch {
    }

    return () => {
      try {
        window.removeEventListener('pointerdown', handler)
      } catch {
      }
    }
  }, [])

  if (!user) return null

  const submitTodo = async () => {
    if (!form.title.trim()) {
      showToast('Title is required', { severity: 'warning' })
      return
    }

    const payload = {
      title: form.title.trim(),
      category: form.category.trim(),
      description: form.description,
      scope: form.scope,
      priority: form.priority,
      dueDate: form.dueDate ? new Date(`${form.dueDate}T00:00:00`).toISOString() : null,
      reminderAt: form.reminderAt ? new Date(form.reminderAt).toISOString() : null,
      tags: form.tags,
      recurring: {
        enabled: Boolean(form.recurringEnabled),
        frequency: form.recurringFrequency,
        interval: Number(form.recurringInterval) || 1,
      },
    }

    setSaving(true)
    try {
      if (editing?._id) {
        await updateTodo(editing._id, payload)
        showToast('Todo updated', { severity: 'success' })
      } else {
        await createTodo(payload)
        showToast('Todo created', { severity: 'success' })
      }
      closeDialog()
      await Promise.all([fetchTodos(), fetchStats(), fetchCategories()])
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to save todo'
      showToast(msg, { severity: 'error' })
      const lower = String(msg).toLowerCase()
      if (lower.includes('unauthorized') || lower.includes('not verified')) {
        navigate('/login', { replace: true })
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (todo) => {
    try {
      await deleteTodo(todo._id)
      showToast('Todo deleted', { severity: 'success' })
      await Promise.all([fetchTodos(), fetchStats(), fetchCategories()])
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to delete todo'
      showToast(msg, { severity: 'error' })
      const lower = String(msg).toLowerCase()
      if (lower.includes('unauthorized') || lower.includes('not verified')) {
        navigate('/login', { replace: true })
      }
    }
  }

  const handleComplete = async (todo) => {
    try {
      const res = await completeTodo(todo._id)
      showToast(res?.regeneratedTodo ? 'Completed (recurring regenerated)' : 'Todo completed', { severity: 'success' })
      await Promise.all([fetchTodos(), fetchStats(), fetchCategories()])
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to complete todo'
      showToast(msg, { severity: 'error' })
      const lower = String(msg).toLowerCase()
      if (lower.includes('unauthorized') || lower.includes('not verified')) {
        navigate('/login', { replace: true })
      }
    }
  }

  const todayPercent = completionPercent(stats?.today?.completed, stats?.today?.total)
  const weekPercent = completionPercent(stats?.week?.completed, stats?.week?.total)
  const monthPercent = completionPercent(stats?.month?.completed, stats?.month?.total)

  return (
    <Fade in timeout={450}>
      <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 3 },
            borderRadius: 5,
            overflow: 'hidden',
            mb: 3,
            bgcolor: 'transparent',
            border: '1px solid',
            borderColor: 'rgba(15,23,42,0.10)',
            width: '100%',
            maxWidth: 1100,
            position: 'relative',
            backdropFilter: 'blur(14px)',
            backgroundImage:
              'linear-gradient(180deg, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.55) 55%, rgba(255,255,255,0.66) 100%), radial-gradient(900px 320px at 10% 0%, rgba(37,99,235,0.24), transparent 60%), radial-gradient(900px 320px at 90% 10%, rgba(124,58,237,0.18), transparent 62%), radial-gradient(900px 380px at 60% 120%, rgba(14,165,233,0.14), transparent 60%)',
            boxShadow: '0 30px 120px rgba(15, 23, 42, 0.16)',
            transform: 'translateZ(0)',
            transition: 'transform 220ms ease, box-shadow 220ms ease',
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: '0 38px 150px rgba(15, 23, 42, 0.20)',
            },
            '@keyframes dashHeaderGlow': {
              '0%': { transform: 'translate3d(-2%, -2%, 0) scale(1)', opacity: 0.5 },
              '50%': { transform: 'translate3d(2%, 2%, 0) scale(1.03)', opacity: 0.78 },
              '100%': { transform: 'translate3d(-2%, -2%, 0) scale(1)', opacity: 0.5 },
            },
            '&::before': {
              content: '""',
              position: 'absolute',
              inset: -2,
              pointerEvents: 'none',
              zIndex: 0,
              background:
                'radial-gradient(700px 240px at 15% 0%, rgba(37,99,235,0.34), transparent 62%), radial-gradient(700px 260px at 85% 8%, rgba(124,58,237,0.24), transparent 64%), radial-gradient(700px 260px at 55% 110%, rgba(14,165,233,0.20), transparent 64%)',
              filter: 'blur(18px)',
              opacity: 0.6,
              animation: 'dashHeaderGlow 12s ease-in-out infinite',
            },
            '&::after': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              zIndex: 2,
              background:
                'linear-gradient(90deg, rgba(37,99,235,0.95), rgba(124,58,237,0.95), rgba(14,165,233,0.95))',
            },
            '& > *': {
              position: 'relative',
              zIndex: 1,
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar
                sx={{
                  bgcolor: 'transparent',
                  backgroundImage:
                    'linear-gradient(135deg, rgba(37,99,235,0.95) 0%, rgba(124,58,237,0.92) 45%, rgba(14,165,233,0.88) 100%)',
                  width: 52,
                  height: 52,
                  fontWeight: 900,
                  border: '1px solid rgba(255,255,255,0.55)',
                  boxShadow: '0 18px 60px rgba(37,99,235,0.26)',
                }}
              >
                {initial}
              </Avatar>
              <Box>
                <Typography
                  variant="h5"
                  fontWeight={900}
                  sx={{
                    letterSpacing: -0.8,
                    backgroundImage:
                      'linear-gradient(135deg, rgba(15,23,42,0.98) 0%, rgba(37,99,235,0.92) 55%, rgba(124,58,237,0.88) 120%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Dashboard
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Welcome, {user.name}
                </Typography>
              </Box>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
              <Button variant="outlined" onClick={fetchTodos} disabled={todosLoading} sx={{ width: { xs: '100%', sm: 'auto' } }}>
                Refresh
              </Button>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={openCreate}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                New Todo
              </Button>
            </Stack>
          </Box>
        </Paper>

        <Grow in timeout={500}>
          <Grid container spacing={2} sx={{ mb: 3, width: '100%', maxWidth: 1100, mx: 'auto' }}>
            <Grid item xs={12} md={4}>
              <StatCard
                title="Today"
                icon={<TodayRoundedIcon fontSize="small" />}
                stats={stats?.today}
                percent={todayPercent}
                loading={statsLoading}
                accent="#2563eb"
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <StatCard
                title="This week"
                icon={<DateRangeRoundedIcon fontSize="small" />}
                stats={stats?.week}
                percent={weekPercent}
                loading={statsLoading}
                accent="#7c3aed"
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <StatCard
                title="This month"
                icon={<CalendarMonthRoundedIcon fontSize="small" />}
                stats={stats?.month}
                percent={monthPercent}
                loading={statsLoading}
                accent="#0ea5e9"
              />
            </Grid>
          </Grid>
        </Grow>

        <Paper
          elevation={0}
          sx={{
            borderRadius: 1,
            overflow: 'hidden',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'transparent',
            backdropFilter: 'blur(14px)',
            backgroundImage:
              'linear-gradient(180deg, rgba(255,255,255,0.70) 0%, rgba(255,255,255,0.52) 45%, rgba(255,255,255,0.62) 100%), radial-gradient(1200px 500px at 10% 0%, rgba(37,99,235,0.20), transparent 60%), radial-gradient(900px 420px at 90% 10%, rgba(14,165,233,0.18), transparent 55%), radial-gradient(900px 500px at 50% 120%, rgba(34,197,94,0.10), transparent 55%)',
            width: '100%',
            maxWidth: 1100,
            position: 'relative',
            boxShadow: '0 28px 110px rgba(15, 23, 42, 0.14)',
            transform: 'translateZ(0)',
            transition: 'transform 220ms ease, box-shadow 220ms ease, background-color 220ms ease',
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: '0 34px 140px rgba(15, 23, 42, 0.18)',
            },
            '@keyframes dashPanelGlow': {
              '0%': { transform: 'translate3d(-2%, -2%, 0) scale(1)', opacity: 0.55 },
              '50%': { transform: 'translate3d(2%, 2%, 0) scale(1.03)', opacity: 0.78 },
              '100%': { transform: 'translate3d(-2%, -2%, 0) scale(1)', opacity: 0.55 },
            },
            '&::before': {
              content: '""',
              position: 'absolute',
              inset: -2,
              background:
                'radial-gradient(700px 220px at 15% 0%, rgba(59,130,246,0.30), transparent 60%), radial-gradient(600px 240px at 85% 5%, rgba(14,165,233,0.28), transparent 62%), radial-gradient(700px 260px at 50% 110%, rgba(34,197,94,0.18), transparent 62%)',
              filter: 'blur(18px)',
              opacity: 0.65,
              pointerEvents: 'none',
              animation: 'dashPanelGlow 10s ease-in-out infinite',
            },
            '&::after': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              background:
                'linear-gradient(90deg, rgba(14,165,233,0.95), rgba(37,99,235,0.95), rgba(34,197,94,0.90))',
            },
          }}
        >
          <Tabs
            value={tab}
            onChange={(e, next) => setTab(next)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              px: { xs: 1, sm: 1.5 },
              py: 1,
              minHeight: 0,
              position: 'relative',
              zIndex: 1,
              '& .MuiTabs-indicator': {
                display: 'none',
              },
              '& .MuiTabs-flexContainer': {
                gap: 0.75,
              },
              '& .MuiTab-root': {
                minHeight: 0,
                py: 0.9,
                px: 2,
                borderRadius:0.7,
                textTransform: 'none',
                fontWeight: 900,
                letterSpacing: -0.2,
                color: 'text.secondary',
                position: 'relative',
                overflow: 'hidden',
                transform: 'translateZ(0)',
                transition: 'transform 180ms ease, background-color 180ms ease, color 180ms ease, box-shadow 180ms ease',
                '&:hover': {
                  transform: 'translateY(-1px)',
                  bgcolor: 'rgba(255,255,255,0.55)',
                  boxShadow: '0 12px 30px rgba(15,23,42,0.10)',
                },
                '&.Mui-selected': {
                  color: '#0b1220',
                  backgroundImage:
                    'linear-gradient(135deg, rgba(37,99,235,0.26) 0%, rgba(14,165,233,0.18) 35%, rgba(255,255,255,0.55) 100%)',
                  boxShadow: 'inset 0 0 0 1px rgba(37,99,235,0.18), 0 14px 40px rgba(15,23,42,0.12)',
                },
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  inset: 0,
                  background:
                    'radial-gradient(420px 120px at 10% 10%, rgba(255,255,255,0.55), transparent 55%), radial-gradient(420px 140px at 90% 20%, rgba(255,255,255,0.35), transparent 58%)',
                  opacity: 0,
                  transition: 'opacity 180ms ease',
                  pointerEvents: 'none',
                },
                '&.Mui-selected::before': {
                  opacity: 1,
                },
              },
            }}
          >
            <Tab label="Daily" />
            <Tab label="Weekly" />
            <Tab label="Monthly" />
            <Tab icon={<AutorenewIcon />} iconPosition="start" label="Recurring" />
          </Tabs>

          <Divider sx={{ opacity: 0.6 }} />

          <Box sx={{ p: { xs: 2, sm: 3 } }}>
            <Grid container spacing={2} alignItems="center" sx={{ mb: 2 }}>
              <Grid item xs={12} md={6}>
                <TextField
                  size="small"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, description, tags"
                  fullWidth
                  sx={{
                    position: 'relative',
                    zIndex: 1,
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'rgba(255,255,255,0.55)',
                      borderRadius: 3.25,
                      backdropFilter: 'blur(10px)',
                      backgroundImage:
                        'linear-gradient(180deg, rgba(255,255,255,0.70) 0%, rgba(255,255,255,0.45) 100%)',
                      boxShadow: '0 18px 60px rgba(15,23,42,0.08)',
                      transform: 'translateZ(0)',
                      transition: 'transform 180ms ease, box-shadow 180ms ease, background-color 180ms ease',
                      '& fieldset': {
                        borderColor: 'rgba(15,23,42,0.10)',
                      },
                      '&:hover': {
                        transform: 'translateY(-1px)',
                        bgcolor: 'rgba(255,255,255,0.70)',
                        boxShadow: '0 22px 80px rgba(15,23,42,0.10)',
                        '& fieldset': {
                          borderColor: 'rgba(37,99,235,0.20)',
                        },
                      },
                      '&.Mui-focused': {
                        transform: 'translateY(-1px)',
                        boxShadow: '0 26px 90px rgba(37,99,235,0.16)',
                        '& fieldset': {
                          borderColor: 'rgba(37,99,235,0.45)',
                        },
                      },
                    },
                    '& .MuiInputAdornment-root': {
                      color: 'rgba(15,23,42,0.55)',
                    },
                  }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      fetchTodos()
                    }
                  }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Stack direction="row" spacing={1} flexWrap="wrap" justifyContent={{ xs: 'flex-start', md: 'flex-end' }}>
                  <Chip
                    label="All"
                    clickable
                    variant={view === 'all' ? 'filled' : 'outlined'}
                    color={view === 'all' ? 'primary' : 'default'}
                    onClick={() => setView('all')}
                    sx={{
                      fontWeight: 900,
                      borderRadius: 999,
                      height: 32,
                      px: 1,
                      transition: 'transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease',
                      boxShadow: view === 'all' ? '0 14px 44px rgba(37,99,235,0.16)' : 'none',
                      '&:hover': {
                        transform: 'translateY(-1px)',
                        boxShadow: '0 16px 48px rgba(15,23,42,0.14)',
                      },
                      '&.MuiChip-filled': {
                        backgroundImage:
                          'linear-gradient(135deg, rgba(37,99,235,0.95) 0%, rgba(14,165,233,0.90) 55%, rgba(34,197,94,0.70) 120%)',
                        color: '#fff',
                      },
                    }}
                  />
                  <Chip
                    label="Today"
                    clickable
                    variant={view === 'today' ? 'filled' : 'outlined'}
                    color={view === 'today' ? 'primary' : 'default'}
                    onClick={() => setView('today')}
                    sx={{
                      fontWeight: 900,
                      borderRadius: 999,
                      height: 32,
                      px: 1,
                      transition: 'transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease',
                      boxShadow: view === 'today' ? '0 14px 44px rgba(37,99,235,0.16)' : 'none',
                      '&:hover': {
                        transform: 'translateY(-1px)',
                        boxShadow: '0 16px 48px rgba(15,23,42,0.14)',
                      },
                      '&.MuiChip-filled': {
                        backgroundImage:
                          'linear-gradient(135deg, rgba(37,99,235,0.95) 0%, rgba(14,165,233,0.90) 55%, rgba(34,197,94,0.70) 120%)',
                        color: '#fff',
                      },
                    }}
                  />
                  <Chip
                    label="This Week"
                    clickable
                    variant={view === 'thisweek' ? 'filled' : 'outlined'}
                    color={view === 'thisweek' ? 'primary' : 'default'}
                    onClick={() => setView('thisweek')}
                    sx={{
                      fontWeight: 900,
                      borderRadius: 999,
                      height: 32,
                      px: 1,
                      transition: 'transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease',
                      boxShadow: view === 'thisweek' ? '0 14px 44px rgba(37,99,235,0.16)' : 'none',
                      '&:hover': {
                        transform: 'translateY(-1px)',
                        boxShadow: '0 16px 48px rgba(15,23,42,0.14)',
                      },
                      '&.MuiChip-filled': {
                        backgroundImage:
                          'linear-gradient(135deg, rgba(37,99,235,0.95) 0%, rgba(14,165,233,0.90) 55%, rgba(34,197,94,0.70) 120%)',
                        color: '#fff',
                      },
                    }}
                  />
                  <Chip
                    label="Upcoming"
                    clickable
                    variant={view === 'upcoming' ? 'filled' : 'outlined'}
                    color={view === 'upcoming' ? 'primary' : 'default'}
                    onClick={() => setView('upcoming')}
                    sx={{
                      fontWeight: 900,
                      borderRadius: 999,
                      height: 32,
                      px: 1,
                      transition: 'transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease',
                      boxShadow: view === 'upcoming' ? '0 14px 44px rgba(37,99,235,0.16)' : 'none',
                      '&:hover': {
                        transform: 'translateY(-1px)',
                        boxShadow: '0 16px 48px rgba(15,23,42,0.14)',
                      },
                      '&.MuiChip-filled': {
                        backgroundImage:
                          'linear-gradient(135deg, rgba(37,99,235,0.95) 0%, rgba(14,165,233,0.90) 55%, rgba(34,197,94,0.70) 120%)',
                        color: '#fff',
                      },
                    }}
                  />
                  <Chip
                    label="Overdue"
                    clickable
                    variant={view === 'overdue' ? 'filled' : 'outlined'}
                    color={view === 'overdue' ? 'primary' : 'default'}
                    onClick={() => setView('overdue')}
                    sx={{
                      fontWeight: 900,
                      borderRadius: 999,
                      height: 32,
                      px: 1,
                      transition: 'transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease',
                      boxShadow: view === 'overdue' ? '0 14px 44px rgba(37,99,235,0.16)' : 'none',
                      '&:hover': {
                        transform: 'translateY(-1px)',
                        boxShadow: '0 16px 48px rgba(15,23,42,0.14)',
                      },
                      '&.MuiChip-filled': {
                        backgroundImage:
                          'linear-gradient(135deg, rgba(37,99,235,0.95) 0%, rgba(14,165,233,0.90) 55%, rgba(34,197,94,0.70) 120%)',
                        color: '#fff',
                      },
                    }}
                  />
                  <Chip
                    label="Completed"
                    clickable
                    variant={view === 'completed' ? 'filled' : 'outlined'}
                    color={view === 'completed' ? 'primary' : 'default'}
                    onClick={() => setView('completed')}
                    sx={{
                      fontWeight: 900,
                      borderRadius: 999,
                      height: 32,
                      px: 1,
                      transition: 'transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease',
                      boxShadow: view === 'completed' ? '0 14px 44px rgba(37,99,235,0.16)' : 'none',
                      '&:hover': {
                        transform: 'translateY(-1px)',
                        boxShadow: '0 16px 48px rgba(15,23,42,0.14)',
                      },
                      '&.MuiChip-filled': {
                        backgroundImage:
                          'linear-gradient(135deg, rgba(37,99,235,0.95) 0%, rgba(14,165,233,0.90) 55%, rgba(34,197,94,0.70) 120%)',
                        color: '#fff',
                      },
                    }}
                  />
                </Stack>
              </Grid>
            </Grid>

            <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
              <Chip
                label="All categories"
                clickable
                variant={category === 'all' ? 'filled' : 'outlined'}
                color={category === 'all' ? 'primary' : 'default'}
                onClick={() => setCategory('all')}
                sx={{
                  fontWeight: 900,
                  borderRadius: 999,
                  height: 32,
                  px: 1,
                  transition: 'transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease',
                  boxShadow: category === 'all' ? '0 14px 44px rgba(37,99,235,0.14)' : 'none',
                  '&:hover': {
                    transform: 'translateY(-1px)',
                    boxShadow: '0 16px 48px rgba(15,23,42,0.14)',
                  },
                  '&.MuiChip-filled': {
                    backgroundImage:
                      'linear-gradient(135deg, rgba(37,99,235,0.92) 0%, rgba(14,165,233,0.86) 55%, rgba(255,255,255,0.10) 120%)',
                    color: '#fff',
                  },
                }}
              />
              {categories.map((c) => (
                <Chip
                  key={c}
                  label={c}
                  clickable
                  variant={category === c ? 'filled' : 'outlined'}
                  color={category === c ? 'primary' : 'default'}
                  onClick={() => setCategory(c)}
                  sx={{
                    fontWeight: 900,
                    borderRadius: 999,
                    height: 32,
                    px: 1,
                    transition: 'transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease',
                    boxShadow: category === c ? '0 14px 44px rgba(37,99,235,0.14)' : 'none',
                    '&:hover': {
                      transform: 'translateY(-1px)',
                      boxShadow: '0 16px 48px rgba(15,23,42,0.14)',
                    },
                    '&.MuiChip-filled': {
                      backgroundImage:
                        'linear-gradient(135deg, rgba(37,99,235,0.92) 0%, rgba(14,165,233,0.86) 55%, rgba(255,255,255,0.10) 120%)',
                      color: '#fff',
                    },
                  }}
                />
              ))}
            </Stack>

            <Divider sx={{ mb: 2 }} />

            {todosLoading || statsLoading ? (
              <LinearProgress />
            ) : null}

            <Stack spacing={1.5} sx={{ mt: 2 }} alignItems="center">
              {todos.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No todos found. Create your first one.
                </Typography>
              ) : (
                todos.map((t) => {
                  const isCompleted = t.status === 'completed'
                  return (
                    <Paper
                      key={t._id}
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 4.5,
                        width: '100%',
                        maxWidth: 900,
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        gap: 1.5,
                        alignItems: { xs: 'stretch', sm: 'flex-start' },
                        justifyContent: 'space-between',
                        opacity: isCompleted ? 0.75 : 1,
                        position: 'relative',
                        overflow: 'hidden',
                        borderColor: 'rgba(15,23,42,0.10)',
                        bgcolor: 'transparent',
                        backdropFilter: 'blur(12px)',
                        backgroundImage: isCompleted
                          ? 'linear-gradient(180deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.44) 100%)'
                          : 'linear-gradient(180deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.50) 100%)',
                        boxShadow: isCompleted ? '0 16px 60px rgba(15,23,42,0.08)' : '0 18px 74px rgba(15,23,42,0.10)',
                        transform: 'translateZ(0)',
                        transition: 'transform 180ms ease, box-shadow 180ms ease, background-color 180ms ease',
                        '@keyframes todoCardGlow': {
                          '0%': { transform: 'translate3d(-2%, -2%, 0) scale(1)', opacity: 0.32 },
                          '50%': { transform: 'translate3d(2%, 2%, 0) scale(1.02)', opacity: 0.52 },
                          '100%': { transform: 'translate3d(-2%, -2%, 0) scale(1)', opacity: 0.32 },
                        },
                        '&::before': {
                          content: '""',
                          position: 'absolute',
                          inset: -2,
                          pointerEvents: 'none',
                          background:
                            'radial-gradient(600px 220px at 10% 0%, rgba(37,99,235,0.22), transparent 62%), radial-gradient(600px 240px at 90% 10%, rgba(14,165,233,0.18), transparent 64%), radial-gradient(600px 260px at 50% 120%, rgba(34,197,94,0.10), transparent 66%)',
                          filter: 'blur(18px)',
                          opacity: isCompleted ? 0.18 : 0.32,
                          animation: 'todoCardGlow 10s ease-in-out infinite',
                        },
                        '& > *': {
                          position: 'relative',
                          zIndex: 1,
                        },
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: '0 26px 100px rgba(15,23,42,0.14)',
                        },
                        '&:active': {
                          transform: 'translateY(-1px) scale(0.995)',
                        },
                      }}
                    >
                      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', flexGrow: 1, minWidth: 0 }}>
                        <Tooltip title={isCompleted ? 'Completed' : 'Mark complete'}>
                          <span>
                            <IconButton
                              onClick={() => (isCompleted ? null : handleComplete(t))}
                              disabled={isCompleted}
                              sx={{ mt: 0.25 }}
                            >
                              {isCompleted ? <CheckCircleIcon color="success" /> : <RadioButtonUncheckedIcon />}
                            </IconButton>
                          </span>
                        </Tooltip>

                        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                            <Typography
                              variant="subtitle1"
                              fontWeight={800}
                              sx={{ textDecoration: isCompleted ? 'line-through' : 'none' }}
                            >
                              {t.title}
                            </Typography>
                            <Chip size="small" label={t.priority} color={priorityColor(t.priority)} />
                            {t.category ? <Chip size="small" label={t.category} variant="outlined" /> : null}
                            <Chip size="small" label={formatDateLabel(t.dueDate)} variant="outlined" />
                            <Chip size="small" label={t.scope} variant="outlined" />
                            {t.recurring?.enabled ? (
                              <Chip size="small" icon={<AutorenewIcon />} label={`Recurring (${t.recurring.frequency})`} variant="outlined" />
                            ) : null}
                          </Stack>

                          {t.description ? (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                              {t.description}
                            </Typography>
                          ) : null}

                          {Array.isArray(t.tags) && t.tags.length ? (
                            <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap">
                              {t.tags.slice(0, 6).map((tag) => (
                                <Chip key={tag} size="small" label={tag} />
                              ))}
                            </Stack>
                          ) : null}
                        </Box>
                      </Box>

                    <Stack direction="row" spacing={0.5} sx={{ alignSelf: { xs: 'flex-end', sm: 'auto' } }}>
                      <Tooltip title="Edit">
                        <IconButton onClick={() => openEdit(t)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton onClick={() => handleDelete(t)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Paper>
                )
              })
            )}
            </Stack>
          </Box>
        </Paper>

      <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="sm">
        <DialogTitle>{editing ? 'Edit todo' : 'Create todo'}</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Title"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              fullWidth
              required
            />
            <TextField
              label="Category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              fullWidth
            />
            {categories.length ? (
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {categories.slice(0, 12).map((c) => (
                  <Chip
                    key={c}
                    size="small"
                    label={c}
                    variant={form.category === c ? 'filled' : 'outlined'}
                    color={form.category === c ? 'primary' : 'default'}
                    clickable
                    onClick={() => setForm((p) => ({ ...p, category: c }))}
                  />
                ))}
              </Stack>
            ) : null}
            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              fullWidth
              multiline
              minRows={3}
            />
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  label="Scope"
                  value={form.scope}
                  onChange={(e) => setForm((p) => ({ ...p, scope: e.target.value }))}
                  fullWidth
                >
                  <MenuItem value="daily">Daily</MenuItem>
                  <MenuItem value="weekly">Weekly</MenuItem>
                  <MenuItem value="monthly">Monthly</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  label="Priority"
                  value={form.priority}
                  onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                  fullWidth
                >
                  <MenuItem value="low">Low</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="high">High</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Due date"
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Reminder"
                  type="datetime-local"
                  value={form.reminderAt}
                  onChange={(e) => setForm((p) => ({ ...p, reminderAt: e.target.value }))}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>
            <TextField
              label="Tags (comma separated)"
              value={form.tags}
              onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
              fullWidth
            />
            <FormControlLabel
              control={
                <Switch
                  checked={form.recurringEnabled}
                  onChange={(e) => setForm((p) => ({ ...p, recurringEnabled: e.target.checked }))}
                />
              }
              label="Recurring"
            />
            {form.recurringEnabled ? (
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Frequency"
                    value={form.recurringFrequency}
                    onChange={(e) => setForm((p) => ({ ...p, recurringFrequency: e.target.value }))}
                    fullWidth
                  >
                    <MenuItem value="daily">Daily</MenuItem>
                    <MenuItem value="weekly">Weekly</MenuItem>
                    <MenuItem value="monthly">Monthly</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Interval"
                    type="number"
                    value={form.recurringInterval}
                    onChange={(e) => setForm((p) => ({ ...p, recurringInterval: e.target.value }))}
                    fullWidth
                    inputProps={{ min: 1 }}
                  />
                </Grid>
              </Grid>
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog} disabled={saving}>Cancel</Button>
          <Button onClick={submitTodo} variant="contained" disabled={saving}>
            {editing ? 'Save' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
      </Box>
    </Fade>
  )
}
