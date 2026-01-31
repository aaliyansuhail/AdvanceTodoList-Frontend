import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { Snackbar, Alert } from '@mui/material'

const ToastContext = createContext({ showToast: () => {} })

export function useToast() {
  return useContext(ToastContext)
}

export default function ToastProvider({ children }) {
  const queueRef = useRef([])
  const [toast, setToast] = useState({
    open: false,
    key: null,
    message: '',
    severity: 'info',
    action: null,
    autoHideDuration: 4000,
  })

  const processQueue = useCallback(() => {
    const next = queueRef.current.shift()
    if (next) {
      setToast({ ...next, open: true })
    }
  }, [])

  const showToast = useCallback(
    (message, options = {}) => {
      const next = {
        key: new Date().getTime() + Math.random(),
        message,
        severity: options.severity || 'info',
        action: options.action || null,
        autoHideDuration: options.autoHideDuration ?? 4000,
      }

      if (toast.open) {
        queueRef.current.push(next)
        setToast((prev) => ({ ...prev, open: false }))
      } else {
        setToast({ ...next, open: true })
      }
    },
    [toast.open]
  )

  const handleClose = (event, reason) => {
    if (reason === 'clickaway') return
    setToast((prev) => ({ ...prev, open: false }))
  }

  const handleExited = () => {
    processQueue()
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <Snackbar
        key={toast.key}
        open={toast.open}
        autoHideDuration={toast.autoHideDuration}
        onClose={handleClose}
        TransitionProps={{ onExited: handleExited }}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={handleClose}
          severity={toast.severity}
          variant="filled"
          action={toast.action}
          sx={(theme) => {
            const severity = String(toast.severity || 'info')
            const vivid = {
              success: {
                backgroundImage: 'linear-gradient(135deg, #16a34a 0%, #22c55e 50%, #4ade80 110%)',
              },
              error: {
                backgroundImage: 'linear-gradient(135deg, #dc2626 0%, #ef4444 55%, #fb7185 120%)',
              },
              warning: {
                backgroundImage: 'linear-gradient(135deg, #ea580c 0%, #f59e0b 55%, #fde047 130%)',
                color: theme.palette.getContrastText('#f59e0b'),
                '& .MuiAlert-icon': {
                  color: theme.palette.getContrastText('#f59e0b'),
                },
                '& .MuiIconButton-root': {
                  color: theme.palette.getContrastText('#f59e0b'),
                },
              },
              info: {
                backgroundImage: 'linear-gradient(135deg, #2563eb 0%, #0ea5e9 55%, #22c55e 140%)',
              },
            }

            return {
              width: '100%',
              maxWidth: { xs: 'calc(100vw - 24px)', sm: 420 },
              borderRadius: 3,
              fontWeight: 800,
              boxShadow: '0 18px 60px rgba(15, 23, 42, 0.22)',
              border: '1px solid rgba(255,255,255,0.22)',
              bgcolor: 'transparent',
              color: '#fff',
              ...vivid[severity],
              '& .MuiAlert-icon': {
                color: 'rgba(255,255,255,0.92)',
              },
              '& .MuiAlert-action': {
                alignItems: 'center',
              },
              '& .MuiIconButton-root': {
                color: 'rgba(255,255,255,0.92)',
              },
            }
          }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  )
}
