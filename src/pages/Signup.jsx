import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Container, Box, TextField, Typography, Button, MenuItem, FormControl, InputLabel, Select, Stack, Paper, Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress, InputAdornment, Fade } from '@mui/material'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import EmailRoundedIcon from '@mui/icons-material/EmailRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import NumbersRoundedIcon from '@mui/icons-material/NumbersRounded'
import HowToRegRoundedIcon from '@mui/icons-material/HowToRegRounded'
import api from '../api'
import { useToast } from '../toast/ToastProvider'

export default function Signup() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [form, setForm] = useState({ name: '', age: '', gender: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [verifyOpen, setVerifyOpen] = useState(false)
  const [codeSent, setCodeSent] = useState(false)
  const [code, setCode] = useState('')
  const [verifyLoading, setVerifyLoading] = useState(false)
  const [pendingPayload, setPendingPayload] = useState(null)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const closeVerifyModal = () => {
    setVerifyOpen(false)
    setCodeSent(false)
    setCode('')
    setPendingPayload(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        name: form.name.trim(),
        age: Number(form.age),
        gender: form.gender,
        email: form.email.trim(),
        password: form.password,
      }
      const required = Object.entries(payload).every(([k, v]) => v !== '' && v !== null && v !== undefined && !(k === 'age' && Number.isNaN(v)))
      if (!required) {
        showToast('All fields are required', { severity: 'error' })
        return
      }
      setPendingPayload(payload)
      setVerifyOpen(true)
    } catch (err) {
      const msg = err?.response?.data?.error || 'Registration failed'
      showToast(msg, { severity: 'error' })
    }
  }

  const handleResendCode = async () => {
    if (!pendingPayload) return
    setLoading(true)
    try {
      await api.post('/api/auth/register', pendingPayload)
      showToast('Verification code resent', { severity: 'success' })
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to resend verification code'
      showToast(msg, { severity: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async () => {
    if (!pendingPayload) return

    if (!codeSent) {
      setLoading(true)
      try {
        await api.post('/api/auth/register', pendingPayload)
        setCodeSent(true)
        showToast('Verification code sent', { severity: 'success' })
      } catch (err) {
        const msg = err?.response?.data?.error || 'Failed to send verification code'
        showToast(msg, { severity: 'error' })
      } finally {
        setLoading(false)
      }
      return
    }

    if (!code.trim()) {
      showToast('Please enter the verification code', { severity: 'warning' })
      return
    }

    setVerifyLoading(true)
    try {
      await api.post('/api/auth/register/verify', { email: pendingPayload.email, code: code.trim() })
      closeVerifyModal()
      showToast('Email verified successfully', { severity: 'success' })
      navigate('/login', { replace: true })
    } catch (err) {
      const msg = err?.response?.data?.error || 'Verification failed'
      showToast(msg, { severity: 'error' })
    } finally {
      setVerifyLoading(false)
    }
  }

  return (
    <Box
      sx={{
        minHeight: { xs: 'calc(100vh - 56px)', sm: 'calc(100vh - 64px)' },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Container maxWidth="sm" sx={{ py: { xs: 3, sm: 6 } }}>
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
                  'linear-gradient(90deg, rgba(37,99,235,0.95), rgba(124,58,237,0.95), rgba(14,165,233,0.95))',
              },
            }}
          >
            <Stack spacing={0.75} sx={{ mb: 3 }}>
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: 3,
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: 'rgba(37,99,235,0.12)',
                  color: 'primary.main',
                  boxShadow: '0 14px 40px rgba(37,99,235,0.16)',
                }}
              >
                <HowToRegRoundedIcon fontSize="small" />
              </Box>
              <Typography variant="h4" fontWeight={900} gutterBottom sx={{ letterSpacing: -0.6, mb: 0 }}>
                Sign up
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Create your account to start managing your advanced todo list.
              </Typography>
            </Stack>

            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2}>
                <TextField
                  label="Full name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  fullWidth
                  required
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
                  name="age"
                  type="number"
                  value={form.age}
                  onChange={handleChange}
                  inputProps={{ min: 1 }}
                  fullWidth
                  required
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <NumbersRoundedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
                <FormControl fullWidth required>
                  <InputLabel id="gender-label">Gender</InputLabel>
                  <Select labelId="gender-label" label="Gender" name="gender" value={form.gender} onChange={handleChange}>
                    <MenuItem value="Male">Male</MenuItem>
                    <MenuItem value="Female">Female</MenuItem>
                    <MenuItem value="Other">Other</MenuItem>
                    <MenuItem value="Prefer not to say">Prefer not to say</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="Email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  fullWidth
                  required
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <EmailRoundedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
                <TextField
                  label="Password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  fullWidth
                  required
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockRoundedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
                <Button variant="contained" size="large" type="submit" disabled={loading} startIcon={<HowToRegRoundedIcon />}>
                  {loading ? 'Registering...' : 'Register'}
                </Button>
                <Typography variant="body2" color="text.secondary">
                  Already have an account?{' '}
                  <Button component={Link} to="/login" size="small" sx={{ fontWeight: 900, px: 1 }}>
                    Login
                  </Button>
                </Typography>
              </Stack>
            </Box>

            <Dialog open={verifyOpen} onClose={closeVerifyModal} fullWidth maxWidth="xs">
              <DialogTitle sx={{ pb: 1 }}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: 3,
                      display: 'grid',
                      placeItems: 'center',
                      bgcolor: codeSent ? 'rgba(37,99,235,0.12)' : 'rgba(124,58,237,0.12)',
                      color: codeSent ? 'primary.main' : 'secondary.main',
                      boxShadow: codeSent ? '0 14px 40px rgba(37,99,235,0.14)' : '0 14px 40px rgba(124,58,237,0.14)',
                    }}
                  >
                    <NumbersRoundedIcon fontSize="small" />
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="h6" sx={{ fontWeight: 950, letterSpacing: -0.5, lineHeight: 1.1 }}>
                      {codeSent ? 'Enter verification code' : 'Verify your email'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {codeSent
                        ? 'Enter the code we sent to your email to finish signup.'
                        : 'We’ll send a one-time code to confirm your email address.'}
                    </Typography>
                  </Box>
                </Stack>
              </DialogTitle>
              <DialogContent sx={{ pt: 0.5 }}>
                <Stack spacing={1.5}>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 1.5,
                      borderRadius: 3,
                      bgcolor: 'rgba(255,255,255,0.55)',
                      borderColor: 'rgba(15, 23, 42, 0.10)',
                    }}
                  >
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <EmailRoundedIcon fontSize="small" />
                      <Typography variant="body2" sx={{ fontWeight: 900, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {String(pendingPayload?.email || form.email || 'your email').trim()}
                      </Typography>
                    </Stack>
                  </Paper>

                  {codeSent ? (
                    <>
                      <TextField
                        label="Verification code"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 6 }}
                        placeholder="••••••"
                        sx={{
                          '& input': {
                            textAlign: 'center',
                            letterSpacing: '0.5em',
                            fontWeight: 950,
                            fontSize: '1.05rem',
                          },
                        }}
                      />
                      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 0.5 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                          Didn&apos;t receive a code?
                        </Typography>
                        <Button
                          onClick={handleResendCode}
                          size="small"
                          disabled={loading || verifyLoading}
                          sx={{ fontWeight: 950, textTransform: 'none', px: 1 }}
                        >
                          Resend code
                        </Button>
                      </Stack>
                    </>
                  ) : null}
                </Stack>
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 3 }}>
                <Button
                  onClick={handleVerify}
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={loading || verifyLoading}
                >
                  {(loading || verifyLoading) ? <CircularProgress size={18} /> : (codeSent ? 'Verify code' : 'Send code')}
                </Button>
              </DialogActions>
            </Dialog>
          </Paper>
        </Fade>
      </Container>
    </Box>
  )
}
