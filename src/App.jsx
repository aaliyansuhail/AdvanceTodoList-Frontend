import { useEffect, useMemo } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import { ThemeProvider, createTheme, CssBaseline, AppBar, Toolbar, Typography, Button, Container, Box, GlobalStyles } from '@mui/material'
import ChecklistRoundedIcon from '@mui/icons-material/ChecklistRounded'
import ToastProvider from './toast/ToastProvider'
import api from './api'
import Signup from './pages/Signup'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'

function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const showAuthedNav = location.pathname === '/dashboard' || location.pathname === '/profile'

  useEffect(() => {
    let active = true

    const maybeResume = async () => {
      try {
        const path = String(location.pathname || '')
        if (path !== '/login' && path !== '/signup' && path !== '/') return

        const token = localStorage.getItem('authToken')
        if (!token) return

        const res = await api.get('/api/users/me')
        const u = res?.data?.user
        if (u) {
          try {
            localStorage.setItem('currentUser', JSON.stringify(u))
          } catch {
          }
          if (active) navigate('/dashboard', { replace: true })
        }
      } catch {
      }
    }

    maybeResume()
    return () => {
      active = false
    }
  }, [location.pathname, navigate])

  const handleLogout = () => {
    try {
      localStorage.removeItem('authToken')
      localStorage.removeItem('currentUser')
    } catch {
    }
    navigate('/login', { replace: true })
  }

  return (
    <>
      <AppBar
        position="static"
        color="transparent"
        elevation={0}
        sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(10px)' }}
      >
        <Toolbar
          sx={{
            width: '100%',
            maxWidth: 1240,
            mx: 'auto',
            px: { xs: 2, sm: 3 },
            display: { xs: 'flex', sm: 'grid' },
            gridTemplateColumns: { sm: '1fr auto 1fr' },
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            gap: { xs: 1, sm: 2 },
            alignItems: 'center',
          }}
        >
          <Box sx={{ display: { xs: 'none', sm: 'block' } }} />

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              minWidth: 0,
              justifyContent: 'center',
              width: { xs: '100%', sm: 'auto' },
              order: { xs: 1, sm: 0 },
            }}
          >
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 2,
                display: 'grid',
                placeItems: 'center',
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                boxShadow: '0 10px 30px rgba(37, 99, 235, 0.28)',
              }}
            >
              <ChecklistRoundedIcon fontSize="small" />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: -0.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Advanced Todo
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'flex',
              justifyContent: { xs: 'center', sm: 'flex-end' },
              gap: 1,
              flexWrap: 'wrap',
              width: { xs: '100%', sm: 'auto' },
              order: { xs: 2, sm: 0 },
            }}
          >
            {showAuthedNav ? (
              <>
                <Button color="inherit" component={RouterLink} to="/profile">
                  Profile
                </Button>
                <Button variant="outlined" onClick={handleLogout}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button color="inherit" component={RouterLink} to="/signup">
                  Signup
                </Button>
                <Button variant="contained" component={RouterLink} to="/login">
                  Login
                </Button>
              </>
            )}
          </Box>
        </Toolbar>
      </AppBar>
      <Box sx={{ width: '100%', minHeight: { xs: 'calc(100vh - 56px)', sm: 'calc(100vh - 64px)' } }}>
        <Container maxWidth={false} sx={{ py: { xs: 3, sm: 4 }, px: 0 }}>
          <Box sx={{ width: '100%', maxWidth: 1240, mx: 'auto', px: { xs: 2, sm: 3 } }}>
            <Routes>
              <Route path="/" element={<Navigate to="/signup" replace />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/login" element={<Login />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="*" element={<Navigate to="/signup" replace />} />
            </Routes>
          </Box>
        </Container>
      </Box>
    </>
  )
}

function App() {
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: 'light',
          primary: { main: '#2563eb', dark: '#1d4ed8', light: '#60a5fa' },
          secondary: { main: '#7c3aed', dark: '#6d28d9', light: '#a78bfa' },
          success: { main: '#16a34a' },
          warning: { main: '#f59e0b' },
          error: { main: '#ef4444' },
          text: { primary: '#0f172a', secondary: 'rgba(15, 23, 42, 0.68)' },
          divider: 'rgba(15, 23, 42, 0.10)',
          background: { default: '#f6f7ff', paper: 'rgba(255,255,255,0.88)' },
        },
        shape: { borderRadius: 14 },
        typography: {
          fontFamily: [
            'Inter',
            'system-ui',
            '-apple-system',
            'Segoe UI',
            'Roboto',
            'Arial',
            'sans-serif',
          ].join(','),
          h4: { fontWeight: 950, letterSpacing: -1.0, fontSize: '2.25rem', lineHeight: 1.1 },
          h5: { fontWeight: 950, letterSpacing: -0.8, fontSize: '1.6rem', lineHeight: 1.15 },
          h6: { fontWeight: 900, letterSpacing: -0.5, fontSize: '1.15rem', lineHeight: 1.25 },
          subtitle1: { fontWeight: 800 },
          subtitle2: { fontWeight: 800 },
          body1: { letterSpacing: -0.1 },
          body2: { letterSpacing: -0.1 },
          button: { textTransform: 'none', fontWeight: 900, letterSpacing: -0.15 },
        },
        components: {
          MuiCssBaseline: {
            styleOverrides: {
              html: {
                WebkitFontSmoothing: 'antialiased',
                MozOsxFontSmoothing: 'grayscale',
              },
              body: {
                color: '#0f172a',
              },
              '::selection': {
                backgroundColor: 'rgba(37, 99, 235, 0.22)',
              },
              a: {
                color: 'inherit',
                textDecoration: 'none',
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                textTransform: 'none',
                fontWeight: 800,
                borderRadius: 14,
                transition: 'transform 150ms ease, box-shadow 150ms ease, background-color 150ms ease, border-color 150ms ease',
                willChange: 'transform',
                '&:active': {
                  transform: 'translateY(0px) scale(0.99)',
                },
              },
              contained: {
                boxShadow: '0 16px 40px rgba(37, 99, 235, 0.18)',
                '&:hover': {
                  boxShadow: '0 18px 55px rgba(37, 99, 235, 0.22)',
                  transform: 'translateY(-1px)',
                },
              },
              outlined: {
                borderColor: 'rgba(15, 23, 42, 0.14)',
                backgroundColor: 'rgba(255,255,255,0.40)',
                '&:hover': {
                  borderColor: 'rgba(15, 23, 42, 0.22)',
                  backgroundColor: 'rgba(255,255,255,0.55)',
                  transform: 'translateY(-1px)',
                },
              },
              text: {
                '&:hover': {
                  backgroundColor: 'rgba(15, 23, 42, 0.04)',
                },
              },
            },
          },
          MuiButtonBase: {
            styleOverrides: {
              root: {
                transition: 'transform 150ms ease, background-color 150ms ease, box-shadow 150ms ease',
              },
            },
          },
          MuiIconButton: {
            styleOverrides: {
              root: {
                borderRadius: 14,
                '&:hover': {
                  transform: 'translateY(-1px)',
                },
              },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                borderRadius: 20,
                border: '1px solid rgba(15, 23, 42, 0.10)',
                backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.92), rgba(255,255,255,0.78))',
                backdropFilter: 'blur(12px)',
                transition: 'box-shadow 180ms ease, border-color 180ms ease',
              },
              elevation0: {
                boxShadow: '0 14px 40px rgba(15, 23, 42, 0.06)',
              },
              elevation6: {
                boxShadow: '0 18px 60px rgba(15, 23, 42, 0.10)',
              },
            },
          },
          MuiCard: {
            styleOverrides: {
              root: {
                borderRadius: 20,
                border: '1px solid rgba(15, 23, 42, 0.10)',
                backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.92), rgba(255,255,255,0.78))',
                boxShadow: '0 16px 50px rgba(15, 23, 42, 0.08)',
                transition: 'transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: '0 22px 70px rgba(15, 23, 42, 0.12)',
                  borderColor: 'rgba(37, 99, 235, 0.22)',
                },
              },
            },
          },
          MuiTextField: {
            defaultProps: {
              variant: 'outlined',
              fullWidth: true,
            },
          },
          MuiFormHelperText: {
            styleOverrides: {
              root: {
                marginLeft: 6,
                marginRight: 6,
                fontWeight: 700,
              },
            },
          },
          MuiOutlinedInput: {
            styleOverrides: {
              root: {
                backgroundColor: 'rgba(255,255,255,0.70)',
                transition: 'box-shadow 150ms ease, background-color 150ms ease, border-color 150ms ease',
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'rgba(15, 23, 42, 0.22)',
                },
                '&.Mui-focused': {
                  boxShadow: '0 0 0 4px rgba(37, 99, 235, 0.14)',
                },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'rgba(37, 99, 235, 0.65)',
                },
              },
              notchedOutline: {
                borderColor: 'rgba(15, 23, 42, 0.14)',
              },
            },
          },
          MuiSelect: {
            styleOverrides: {
              select: {
                display: 'flex',
                alignItems: 'center',
              },
            },
          },
          MuiMenu: {
            styleOverrides: {
              paper: {
                borderRadius: 18,
                border: '1px solid rgba(15, 23, 42, 0.10)',
                backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.92), rgba(255,255,255,0.78))',
                backdropFilter: 'blur(12px)',
                boxShadow: '0 18px 60px rgba(15, 23, 42, 0.14)',
              },
              list: {
                padding: 8,
              },
            },
          },
          MuiMenuItem: {
            styleOverrides: {
              root: {
                borderRadius: 12,
                fontWeight: 800,
                margin: 2,
              },
            },
          },
          MuiInputLabel: {
            styleOverrides: {
              root: {
                fontWeight: 800,
              },
            },
          },
          MuiDivider: {
            styleOverrides: {
              root: {
                borderColor: 'rgba(15, 23, 42, 0.10)',
              },
            },
          },
          MuiTabs: {
            styleOverrides: {
              indicator: {
                height: 3,
                borderRadius: 999,
              },
            },
          },
          MuiTab: {
            styleOverrides: {
              root: {
                textTransform: 'none',
                fontWeight: 900,
                minHeight: 44,
              },
            },
          },
          MuiLinearProgress: {
            styleOverrides: {
              root: {
                height: 10,
                borderRadius: 999,
                backgroundColor: 'rgba(15, 23, 42, 0.08)',
              },
              bar: {
                borderRadius: 999,
              },
            },
          },
          MuiCircularProgress: {
            styleOverrides: {
              root: {
                '& .MuiCircularProgress-circle': {
                  strokeLinecap: 'round',
                },
              },
            },
          },
          MuiAvatar: {
            styleOverrides: {
              root: {
                fontWeight: 900,
                letterSpacing: -0.2,
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: {
                fontWeight: 700,
                borderRadius: 999,
                transition: 'transform 140ms ease, background-color 140ms ease, border-color 140ms ease',
                '&.MuiChip-clickable:hover': {
                  transform: 'translateY(-1px)',
                },
              },
            },
          },
          MuiDialog: {
            styleOverrides: {
              paper: {
                borderRadius: 22,
              },
            },
          },
          MuiDialogTitle: {
            styleOverrides: {
              root: {
                fontWeight: 950,
                letterSpacing: -0.5,
              },
            },
          },
          MuiDialogContent: {
            styleOverrides: {
              root: {
                paddingTop: 12,
              },
            },
          },
          MuiDialogActions: {
            styleOverrides: {
              root: {
                padding: 20,
              },
            },
          },
          MuiAppBar: {
            styleOverrides: {
              root: {
                borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
                backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.82), rgba(255,255,255,0.64))',
                backdropFilter: 'blur(14px)',
              },
            },
          },
          MuiTooltip: {
            styleOverrides: {
              tooltip: {
                borderRadius: 12,
                padding: '10px 12px',
                fontWeight: 700,
              },
            },
          },
          MuiAlert: {
            styleOverrides: {
              root: {
                borderRadius: 16,
              },
              filledSuccess: {
                boxShadow: '0 16px 40px rgba(22, 163, 74, 0.18)',
              },
              filledError: {
                boxShadow: '0 16px 40px rgba(239, 68, 68, 0.18)',
              },
              filledWarning: {
                boxShadow: '0 16px 40px rgba(245, 158, 11, 0.18)',
              },
              filledInfo: {
                boxShadow: '0 16px 40px rgba(59, 130, 246, 0.18)',
              },
            },
          },
        },
      }),
    []
  )

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyles
        styles={{
          body: {
            backgroundImage:
              'radial-gradient(1200px 700px at 15% 0%, rgba(37, 99, 235, 0.20), transparent 60%), radial-gradient(900px 600px at 95% 10%, rgba(124, 58, 237, 0.16), transparent 55%), radial-gradient(900px 700px at 30% 95%, rgba(14, 165, 233, 0.12), transparent 62%), radial-gradient(700px 500px at 70% 90%, rgba(34, 197, 94, 0.10), transparent 60%)',
            backgroundAttachment: 'fixed',
            color: '#0f172a',
          },
          '#root': {
            minHeight: '100vh',
          },
        }}
      />
      <CssBaseline />
      <ToastProvider>
        <BrowserRouter>
          <Layout />
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  )
 }

export default App
