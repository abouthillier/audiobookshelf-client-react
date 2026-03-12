'use client'

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import type { EReaderContextValue, EReaderSettings, Chapter } from '@/types/ereader'

const defaultSettings: EReaderSettings = {
  theme: 'dark',
  font: 'serif',
  fontScale: 100,
  lineSpacing: 115,
  fontBoldness: 100,
  spread: 'auto',
  textStroke: 0
}

const EReaderContext = createContext<EReaderContextValue | undefined>(undefined)

export function useEReader() {
  const context = useContext(EReaderContext)
  if (!context) {
    throw new Error('useEReader must be used within an EReaderProvider')
  }
  return context
}

interface EReaderProviderProps {
  children: ReactNode
}

export function EReaderProvider({ children }: EReaderProviderProps) {
  const [show, setShow] = useState(false)
  const [selectedLibraryItem, setSelectedLibraryItem] = useState<any>(null)
  const [ebookFileId, setEbookFileId] = useState<string | null>(null)
  const [keepProgress, setKeepProgress] = useState(true)
  const [tocOpen, setTocOpen] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Chapter[]>([])
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [ereaderSettings, setEreaderSettingsState] = useState<EReaderSettings>(defaultSettings)

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const savedSettings = localStorage.getItem('ereaderSettings')
        if (savedSettings) {
          const parsed = JSON.parse(savedSettings)
          setEreaderSettingsState(prev => ({ ...prev, ...parsed }))
        }
      }
    } catch (error) {
      console.error('Failed to load ereader settings:', error)
    }
  }, [])

  const updateEreaderSettings = useCallback((updates: Partial<EReaderSettings>) => {
    setEreaderSettingsState(prev => {
      const newSettings = { ...prev, ...updates }
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('ereaderSettings', JSON.stringify(newSettings))
      }
      return newSettings
    })
  }, [])

  const resetSearch = useCallback(() => {
    setIsSearching(false)
    setSearchQuery('')
    setSearchResults([])
  }, [])

  const setEreaderSettings = useCallback((settings: EReaderSettings) => {
    setEreaderSettingsState(settings)
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('ereaderSettings', JSON.stringify(settings))
    }
  }, [])

  const value: EReaderContextValue = {
    // State
    show,
    selectedLibraryItem,
    ebookFileId,
    keepProgress,
    tocOpen,
    showSettings,
    isSearching,
    searchQuery,
    searchResults,
    chapters,
    ereaderSettings,

    // Actions
    setShow,
    setSelectedLibraryItem,
    setEbookFileId,
    setKeepProgress,
    setTocOpen,
    setShowSettings,
    setIsSearching,
    setSearchQuery,
    setSearchResults,
    setChapters,
    setEreaderSettings,
    updateEreaderSettings,
    resetSearch
  }

  return (
    <EReaderContext.Provider value={value}>
      {children}
    </EReaderContext.Provider>
  )
}
