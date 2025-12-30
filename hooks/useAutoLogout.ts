'use client'

import { useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

const INACTIVITY_TIMEOUT = 5 * 60 * 1000 // 5 minutes en millisecondes

export function useAutoLogout() {
  const router = useRouter()
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastActivityRef = useRef<number>(Date.now())

  const logout = useCallback(async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/client?reason=timeout')
  }, [router])

  const resetTimer = useCallback(() => {
    lastActivityRef.current = Date.now()
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    
    timeoutRef.current = setTimeout(() => {
      logout()
    }, INACTIVITY_TIMEOUT)
  }, [logout])

  useEffect(() => {
    // Événements qui réinitialisent le timer d'inactivité
    const events = [
      'mousedown',
      'mousemove',
      'keydown',
      'scroll',
      'touchstart',
      'click',
      'focus'
    ]

    // Initialiser le timer
    resetTimer()

    // Ajouter les listeners
    events.forEach(event => {
      document.addEventListener(event, resetTimer, { passive: true })
    })

    // Vérifier aussi quand la fenêtre redevient visible
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // Vérifier si le timeout a été dépassé pendant que l'onglet était caché
        const timeSinceLastActivity = Date.now() - lastActivityRef.current
        if (timeSinceLastActivity >= INACTIVITY_TIMEOUT) {
          logout()
        } else {
          resetTimer()
        }
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    // Cleanup
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      events.forEach(event => {
        document.removeEventListener(event, resetTimer)
      })
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [resetTimer, logout])

  return { resetTimer }
}






