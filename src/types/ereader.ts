export interface EReaderSettings {
  theme: 'black' | 'dark' | 'light' | 'sepia'
  font: 'serif' | 'sans-serif'
  fontScale: number
  lineSpacing: number
  fontBoldness: number
  spread: 'none' | 'auto'
  textStroke: number
}

export interface Chapter {
  id: number | null
  title: string
  href: string
  cfi: string
  start: number
  end: number | null
  subitems: Chapter[]
  searchResults: SearchResult[]
}

export interface SearchResult {
  cfi: string
  excerpt: string
}

export interface EReaderState {
  show: boolean
  selectedLibraryItem: any
  ebookFileId: string | null
  keepProgress: boolean
  tocOpen: boolean
  showSettings: boolean
  isSearching: boolean
  searchQuery: string
  searchResults: Chapter[]
  chapters: Chapter[]
  ereaderSettings: EReaderSettings
}

export interface EReaderContextValue extends EReaderState {
  setShow: (show: boolean) => void
  setSelectedLibraryItem: (item: any) => void
  setEbookFileId: (fileId: string | null) => void
  setKeepProgress: (keep: boolean) => void
  setTocOpen: (open: boolean) => void
  setShowSettings: (show: boolean) => void
  setIsSearching: (searching: boolean) => void
  setSearchQuery: (query: string) => void
  setSearchResults: (results: Chapter[]) => void
  setChapters: (chapters: Chapter[]) => void
  setEreaderSettings: (settings: EReaderSettings) => void
  updateEreaderSettings: (updates: Partial<EReaderSettings>) => void
  resetSearch: () => void
}

export interface TouchGestureState {
  touchstartX: number
  touchstartY: number
  touchendX: number
  touchendY: number
  touchstartTime: number
  touchIdentifier: number | null
}

export interface EpubReaderProps {
  libraryItem: any
  playerOpen: boolean
  keepProgress: boolean
  fileId?: string
}

export interface ReaderProps {
  libraryItem?: any
  playerOpen?: boolean
  keepProgress?: boolean
  fileId?: string
}
