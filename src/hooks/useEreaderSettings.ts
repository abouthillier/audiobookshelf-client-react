'use client'

import { useCallback, useEffect } from 'react'
import { useEReader } from '@/contexts/EReaderContext'

export function useEreaderSettings() {
  const { ereaderSettings, updateEreaderSettings } = useEReader()

  const themeItems = {
    theme: [
      { text: 'Dark', value: 'dark' },
      { text: 'Sepia', value: 'sepia' },
      { text: 'Light', value: 'light' }
    ],
    font: [
      { text: 'Sans', value: 'sans-serif' },
      { text: 'Serif', value: 'serif' }
    ]
  }

  const spreadItems = [
    { text: 'Single Page', value: 'none' },
    { text: 'Split Page', value: 'auto' }
  ]

  const updateTheme = useCallback((theme: 'dark' | 'light' | 'sepia') => {
    updateEreaderSettings({ theme })
  }, [updateEreaderSettings])

  const updateFont = useCallback((font: 'serif' | 'sans-serif') => {
    updateEreaderSettings({ font })
  }, [updateEreaderSettings])

  const updateFontScale = useCallback((fontScale: number) => {
    updateEreaderSettings({ fontScale })
  }, [updateEreaderSettings])

  const updateLineSpacing = useCallback((lineSpacing: number) => {
    updateEreaderSettings({ lineSpacing })
  }, [updateEreaderSettings])

  const updateFontBoldness = useCallback((fontBoldness: number) => {
    updateEreaderSettings({ fontBoldness })
  }, [updateEreaderSettings])

  const updateSpread = useCallback((spread: 'none' | 'auto') => {
    updateEreaderSettings({ spread })
  }, [updateEreaderSettings])

  const updateTextStroke = useCallback((textStroke: number) => {
    updateEreaderSettings({ textStroke })
  }, [updateEreaderSettings])

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const savedSettings = localStorage.getItem('ereaderSettings')
        if (savedSettings) {
          const parsed = JSON.parse(savedSettings)
          updateEreaderSettings(parsed)
        }
      }
    } catch (error) {
      console.error('Failed to load ereader settings:', error)
    }
  }, [updateEreaderSettings])

  return {
    settings: ereaderSettings,
    themeItems,
    spreadItems,
    updateTheme,
    updateFont,
    updateFontScale,
    updateLineSpacing,
    updateFontBoldness,
    updateSpread,
    updateTextStroke
  }
}
