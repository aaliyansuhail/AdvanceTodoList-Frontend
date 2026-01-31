import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Fade,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import EmailRoundedIcon from '@mui/icons-material/EmailRounded'
import NumbersRoundedIcon from '@mui/icons-material/NumbersRounded'
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded'
import SaveRoundedIcon from '@mui/icons-material/SaveRounded'
import api from '../api'
import { useToast } from '../toast/ToastProvider'

const safeParse = (value) => {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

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

export default function Profile() {
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    name: '',
    age: '',
    gender: '',
  })

  useEffect(() => {
    try {
      const stored = localStorage.getItem('currentUser')
      if (stored) {
        const parsed = safeParse(stored)
        const userId = String(parsed?.id || parsed?._id || parsed?.userId || '').trim()
        if (!/^[a-f\d]{24}$/i.test(userId)) {
          localStorage.removeItem('currentUser')
        } else {
          setUser(parsed)
          setForm({
            name: parsed?.name || '',
            age: parsed?.age !== undefined && parsed?.age !== null ? String(parsed.age) : '',
            gender: parsed?.gender || '',
          })
          return
        }
      }

      const token = localStorage.getItem('authToken')
      if (!token || isTokenExpired(token)) {
        localStorage.removeItem('authToken')
        localStorage.removeItem('currentUser')
        navigate('/login', { replace: true })
        return
      }

      const payload = safeJwtPayload(token)
      const userId = String(payload?.sub || payload?.userId || payload?.id || '').trim()
      if (!/^[a-f\d]{24}$/i.test(userId)) {
        localStorage.removeItem('authToken')
        navigate('/login', { replace: true })
        return
      }

      setUser({ id: userId })
    } catch {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  useEffect(() => {
    const load = async () => {
      if (!user) return
      setLoading(true)
      try {
        const res = await api.get('/api/users/me')
        const u = res?.data?.user
        if (u) {
          setUser(u)
          setForm({
            name: u?.name || '',
            age: u?.age !== undefined && u?.age !== null ? String(u.age) : '',
            gender: u?.gender || '',
          })

          try {
            const existing = safeParse(localStorage.getItem('currentUser') || '') || {}
            localStorage.setItem('currentUser', JSON.stringify({ ...existing, ...u }))
          } catch {
          }
        }
      } catch (err) {
        const msg = err?.response?.data?.error || 'Failed to load profile'
        showToast(msg, { severity: 'error' })
        const lower = String(msg).toLowerCase()
        if (lower.includes('unauthorized') || lower.includes('not verified')) {
          navigate('/login', { replace: true })
        }
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [user?.id])

  const initial = useMemo(() => String(user?.name || user?.email || 'U').trim().slice(0, 1).toUpperCase(), [user])

  const onChange = (key) => (e) => {
    setForm((p) => ({ ...p, [key]: e.target.value }))
  }

  const handleSave = async () => {
    const payload = {
      name: String(form.name || '').trim(),
      age: form.age === '' ? undefined : Number(form.age),
      gender: String(form.gender || '').trim(),
    }

    if (!payload.name) {
      showToast('Name is required', { severity: 'warning' })
      return
    }

    if (payload.age !== undefined && (!Number.isFinite(payload.age) || payload.age <= 0)) {
      showToast('Please enter a valid age', { severity: 'warning' })
      return
    }

    setSaving(true)
    try {
      const res = await api.put('/api/users/me', payload)
      const updated = res?.data?.user
      if (updated) {
        setUser(updated)
        setForm({
          name: updated?.name || '',
          age: updated?.age !== undefined && updated?.age !== null ? String(updated.age) : '',
          gender: updated?.gender || '',
        })
        try {
          const existing = safeParse(localStorage.getItem('currentUser') || '') || {}
          localStorage.setItem('currentUser', JSON.stringify({ ...existing, ...updated }))
        } catch {
        }
      }
      showToast('Profile updated', { severity: 'success' })
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to update profile'
      showToast(msg, { severity: 'error' })
      const lower = String(msg).toLowerCase()
      if (lower.includes('unauthorized') || lower.includes('not verified')) {
        navigate('/login', { replace: true })
      }
    } finally {
      setSaving(false)
    }
  }

  if (!user) return null

  return (
    <Box
      sx={{
        minHeight: { xs: 'calc(100vh - 56px)', sm: 'calc(100vh - 64px)' },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Container maxWidth="md" sx={{ py: { xs: 3, sm: 6 } }}>
        <Fade in timeout={450}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, sm: 4 },
              borderRadius: 5,
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              overflow: 'hidden',
              position: 'relative',
              boxShadow: '0 26px 90px rgba(15, 23, 42, 0.14)',
              '&::after': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 3,
                background:
                  'linear-gradient(90deg, rgba(37,99,235,0.95), rgba(34,197,94,0.90), rgba(14,165,233,0.95))',
              },
            }}
          >
            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2.5 }}>
              <Avatar
                sx={{
                  bgcolor: 'primary.main',
                  width: 54,
                  height: 54,
                  fontWeight: 900,
                  boxShadow: '0 12px 30px rgba(37,99,235,0.25)',
                }}
              >
                {initial}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h5" fontWeight={900} sx={{ letterSpacing: -0.6 }}>
                  Profile
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center" sx={{ mt: 0.5 }}>
                  <Chip size="small" icon={<BadgeRoundedIcon />} label={user?.verified ? 'Verified' : 'Unverified'} color={user?.verified ? 'success' : 'warning'} variant="outlined" />
                  <Chip size="small" icon={<EmailRoundedIcon />} label={user?.email || '—'} variant="outlined" />
                </Stack>
              </Box>
            </Stack>

            <Divider sx={{ mb: 2 }} />

            <Stack spacing={2}>
              <TextField
                label="Name"
                value={form.name}
                onChange={onChange('name')}
                fullWidth
                disabled={loading || saving}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonRoundedIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                label="Age"
                type="number"
                value={form.age}
                onChange={onChange('age')}
                fullWidth
                disabled={loading || saving}
                inputProps={{ min: 1 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <NumbersRoundedIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                select
                label="Gender"
                value={form.gender}
                onChange={onChange('gender')}
                fullWidth
                disabled={loading || saving}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <BadgeRoundedIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              >
                <MenuItem value="Male">Male</MenuItem>
                <MenuItem value="Female">Female</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
                <MenuItem value="Prefer not to say">Prefer not to say</MenuItem>
              </TextField>

              <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ pt: 1 }}>
                <Button variant="contained" onClick={handleSave} disabled={loading || saving} startIcon={<SaveRoundedIcon />}>
                  {saving ? 'Saving...' : 'Save changes'}
                </Button>
              </Stack>
            </Stack>
          </Paper>
        </Fade>
      </Container>
    </Box>
  )
}
