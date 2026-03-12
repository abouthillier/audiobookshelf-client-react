'use client'

import { useCallback, useRef, useEffect } from 'react'
import type { TouchGestureState } from '@/types/ereader'

interface UseReaderGesturesProps {
  onNext?: () => void
  onPrev?: () => void
}

export function useReaderGestures({ onNext, onPrev }: UseReaderGesturesProps) {
  const gestureState = useRef<TouchGestureState>({
    touchstartX: 0,
    touchstartY: 0,
    touchendX: 0,
    touchendY: 0,
    touchstartTime: 0,
    touchIdentifier: null
  })

  const handleGesture = useCallback(() => {
    const state = gestureState.current
    const touchTimeMs = Date.now() - state.touchstartTime
    
    // Touch must be less than 1s. Must be > 60px drag and X distance > Y distance
    if (touchTimeMs >= 1000) {
      console.log('Touch too long', touchTimeMs)
      return
    }

    const touchDistanceX = Math.abs(state.touchendX - state.touchstartX)
    const touchDistanceY = Math.abs(state.touchendY - state.touchstartY)
    const touchDistance = Math.sqrt(
      Math.pow(state.touchstartX - state.touchendX, 2) + 
      Math.pow(state.touchstartY - state.touchendY, 2)
    )
    
    if (touchDistance < 60) {
      return
    }

    if (touchDistanceX < 60 || touchDistanceY > touchDistanceX) {
      return
    }

    if (state.touchendX < state.touchstartX) {
      onNext?.()
    }
    if (state.touchendX > state.touchstartX) {
      onPrev?.()
    }
  }, [onNext, onPrev])

  const handleTouchStart = useCallback((e: TouchEvent) => {
    const state = gestureState.current
    
    // Ignore rapid touch
    if (state.touchstartTime && Date.now() - state.touchstartTime < 250) {
      return
    }

    state.touchstartX = e.touches[0].screenX
    state.touchstartY = e.touches[0].screenY
    state.touchstartTime = Date.now()
    state.touchIdentifier = e.touches[0].identifier
  }, [])

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    const state = gestureState.current
    
    if (state.touchIdentifier !== e.changedTouches[0].identifier) {
      return
    }

    state.touchendX = e.changedTouches[0].screenX
    state.touchendY = e.changedTouches[0].screenY
    handleGesture()
  }, [handleGesture])

  useEffect(() => {
    document.body.addEventListener('touchstart', handleTouchStart)
    document.body.addEventListener('touchend', handleTouchEnd)

    return () => {
      document.body.removeEventListener('touchstart', handleTouchStart)
      document.body.removeEventListener('touchend', handleTouchEnd)
    }
  }, [handleTouchStart, handleTouchEnd])

  return {
    handleTouchStart,
    handleTouchEnd
  }
}
