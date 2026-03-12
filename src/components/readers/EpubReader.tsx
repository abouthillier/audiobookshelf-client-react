'use client'

import { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react'
import { useEReader } from '@/contexts/EReaderContext'
import type { EpubReaderProps, Chapter, SearchResult } from '@/types/ereader'

export interface EpubReaderRef {
    next: () => void
    prev: () => void
    goToChapter: (href: string) => void
    searchBook: (query: string) => Promise<Chapter[]>
    chapters: Chapter[]
    updateSettings: (settings: any) => void
}

const EpubReader = forwardRef<EpubReaderRef, EpubReaderProps>(
    ({ libraryItem, playerOpen, keepProgress, fileId }, ref) => {
        const { ereaderSettings } = useEReader()
        const viewerRef = useRef<HTMLDivElement>(null)
        const bookRef = useRef<any>(null)
        const renditionRef = useRef<any>(null)
        const [windowWidth, setWindowWidth] = useState(0)
        const [windowHeight, setWindowHeight] = useState(0)
        const [currentLocation, setCurrentLocation] = useState<string | null>(null)
        const [chaptersState, setChaptersState] = useState<Chapter[]>([])
        const [isLoaded, setIsLoaded] = useState(false)
        const [error, setError] = useState<string | null>(null)
        const [hasPrev, setHasPrev] = useState(false)
        const [hasNext, setHasNext] = useState(false)
        const [searchResults, setSearchResults] = useState<Chapter[]>([])

        // Callback ref to set viewer element
        const setViewerRef = useCallback((node: HTMLDivElement | null) => {
            viewerRef.current = node
        }, [])

        const libraryItemId = libraryItem?.id

        // Find ebook file
        const ebookFile = fileId ? libraryItem?.libraryFiles?.find((lf: any) => lf.ino === fileId) :
            libraryItem?.media?.ebookFile || libraryItem?.libraryFiles?.find((lf: any) => lf.fileType === 'ebook')

        // Debug logging
        console.log('EpubReader Debug:', {
            libraryItemId,
            fileId,
            ebookFile,
            libraryFiles: libraryItem?.libraryFiles,
            media: libraryItem?.media
        })

        // Log ebookFile structure if it exists
        if (ebookFile) {
            console.log('EpubReader ebookFile structure:', {
                ino: ebookFile.ino,
                id: ebookFile.id,
                metadata: ebookFile.metadata,
                fileType: ebookFile.fileType,
                ebookFormat: ebookFile.ebookFormat
            })
        }

        const ebookUrl = ebookFile ? (fileId ? `/api/items/${libraryItemId}/ebook/${fileId}` : `/api/items/${libraryItemId}/ebook`) : null

        console.log('EpubReader ebookUrl:', ebookUrl)

        const readerWidth = windowWidth < 640 ? windowWidth : windowWidth - 200
        const readerHeight = (windowHeight < 400 || !playerOpen)
            ? windowHeight
            : windowHeight - 164

        // Navigation functions
        const next = useCallback(async () => {
            console.log('EpubReader next() called', {
                hasRendition: !!renditionRef.current,
                hasManager: !!renditionRef.current?.manager,
                currentLocation: currentLocation,
                location: renditionRef.current?.location ? {
                    atStart: renditionRef.current.location.atStart,
                    atEnd: renditionRef.current.location.atEnd,
                    cfi: renditionRef.current.location.cfi,
                    displayed: renditionRef.current.location.displayed
                } : null,
                renditionMethods: renditionRef.current ? Object.keys(renditionRef.current) : null
            })
            if (!renditionRef.current?.manager) {
                console.log('EpubReader next() failed - no manager')
                return
            }
            try {
                // Try different navigation methods
                console.log('EpubReader trying next() method')
                const result1 = await renditionRef.current?.next()
                console.log('EpubReader next() result:', result1)

                if (result1 === undefined) {
                    // Fallback to display with next cfi
                    console.log('EpubReader trying display() with next location')
                    if (currentLocation && renditionRef.current?.locations) {
                        try {
                            const nextCfi = await renditionRef.current?.locations.next(currentLocation)
                            console.log('EpubReader next cfi:', nextCfi)
                            if (nextCfi) {
                                console.log('EpubReader displaying next CFI')
                                await renditionRef.current?.display(nextCfi)
                                console.log('EpubReader next CFI displayed successfully')
                            } else {
                                console.log('EpubReader no next CFI found')
                            }
                        } catch (cfiError) {
                            console.error('EpubReader CFI navigation error:', cfiError)
                        }
                    } else {
                        console.log('EpubReader no current CFI or locations available')
                    }
                }
            } catch (error) {
                console.error('EpubReader next() error:', error)
            }
        }, [currentLocation])

        const prev = useCallback(async () => {
            console.log('EpubReader prev() called', {
                hasRendition: !!renditionRef.current,
                hasManager: !!renditionRef.current?.manager,
                currentLocation: currentLocation,
                location: renditionRef.current?.location ? {
                    atStart: renditionRef.current.location.atStart,
                    atEnd: renditionRef.current.location.atEnd,
                    cfi: renditionRef.current.location.cfi,
                    displayed: renditionRef.current.location.displayed
                } : null,
                renditionMethods: renditionRef.current ? Object.keys(renditionRef.current) : null
            })
            if (!renditionRef.current?.manager) {
                console.log('EpubReader prev() failed - no manager')
                return
            }
            try {
                // Try different navigation methods
                console.log('EpubReader trying prev() method')
                const result1 = await renditionRef.current?.prev()
                console.log('EpubReader prev() result:', result1)

                if (result1 === undefined) {
                    // Fallback to display with prev cfi
                    console.log('EpubReader trying display() with prev location')
                    if (currentLocation && renditionRef.current?.locations) {
                        try {
                            const prevCfi = await renditionRef.current?.locations.prev(currentLocation)
                            console.log('EpubReader prev cfi:', prevCfi)
                            if (prevCfi) {
                                console.log('EpubReader displaying prev CFI')
                                await renditionRef.current?.display(prevCfi)
                                console.log('EpubReader prev CFI displayed successfully')
                            } else {
                                console.log('EpubReader no prev CFI found')
                            }
                        } catch (cfiError) {
                            console.error('EpubReader CFI navigation error:', cfiError)
                        }
                    } else {
                        console.log('EpubReader no current CFI or locations available')
                    }
                }
            } catch (error) {
                console.error('EpubReader prev() error:', error)
            }
        }, [currentLocation])

        const goToChapter = useCallback((href: string) => {
            renditionRef.current?.display(href)
        }, [])

        const searchBook = useCallback(async (query: string): Promise<Chapter[]> => {
            if (!bookRef.current || !renditionRef.current) return []

            const results = await renditionRef.current.search(query)
            return results.map((result: any) => ({
                id: null,
                title: result.excerpt,
                href: result.cfi,
                cfi: result.cfi,
                start: 0,
                end: null,
                subitems: [],
                searchResults: []
            }))
        }, [])

        const updateSettings = useCallback((settings: any) => {
            if (renditionRef.current) {
                renditionRef.current.themes.fontSize(`${settings.fontScale || 100}%`)
                renditionRef.current.themes.font(settings.font || 'serif')
                renditionRef.current.themes.spread(settings.spread || 'auto')
            }
        }, [])

        // Expose functions via ref
        useImperativeHandle(ref, () => ({
            next,
            prev,
            goToChapter,
            searchBook,
            chapters,
            updateSettings
        }), [next, prev, goToChapter, searchBook, chapters, updateSettings])

        // Initialize window dimensions
        useEffect(() => {
            setWindowWidth(window.innerWidth)
            setWindowHeight(window.innerHeight)

            const handleResize = () => {
                setWindowWidth(window.innerWidth)
                setWindowHeight(window.innerHeight)
                if (renditionRef.current) {
                    renditionRef.current.resize(readerWidth, readerHeight)
                }
            }
            window.addEventListener('resize', handleResize)
            return () => window.removeEventListener('resize', handleResize)
        }, [])

        // Debug viewer ref mounting
        useEffect(() => {
            console.log('EpubReader viewer ref changed', {
                hasViewer: !!viewerRef.current,
                element: viewerRef.current?.tagName,
                id: viewerRef.current?.id
            })
        }, [viewerRef.current])

        // Load EPUB book - split into two effects to handle timing
        useEffect(() => {
            console.log('EpubReader viewer check effect', { ebookUrl, hasViewer: !!viewerRef.current })

            // Only proceed if we have both ebookUrl and viewer element
            if (!ebookUrl || !viewerRef.current) {
                return
            }

            const loadBook = async () => {
                console.log('EpubReader loadBook started')
                try {
                    setError(null)
                    setIsLoaded(false)

                    console.log('EpubReader importing epubjs')
                    // Dynamically import epubjs to avoid SSR issues
                    const ePub = (await import('epubjs')).default

                    console.log('EpubReader testing endpoints')
                    // Try different endpoint patterns to find working one
                    const possibleUrls = [
                        // Use internal API proxy routes (correct way)
                        `/internal-api/items/${libraryItemId}/file/${fileId || ebookFile.ino}`,
                        `/internal-api/items/${libraryItemId}/file/${fileId || ebookFile.ino}/download`,
                        // Fallback to direct API calls (for testing)
                        `/api/items/${libraryItemId}/ebook/${fileId || ebookFile.ino}`,
                        `/api/items/${libraryItemId}/ebook`,
                        `/api/items/${libraryItemId}/file/${fileId || ebookFile.ino}`,
                        `/api/items/${libraryItemId}/download/${fileId || ebookFile.ino}`,
                        `/api/items/${libraryItemId}/content/${fileId || ebookFile.ino}`,
                        // Try different base patterns
                        `/api/library/${libraryItemId}/ebook/${fileId || ebookFile.ino}`,
                        `/api/library/${libraryItemId}/ebook`,
                        `/api/libraries/${libraryItemId}/ebook/${fileId || ebookFile.ino}`,
                        `/api/libraries/${libraryItemId}/ebook`,
                        // Try without /api prefix
                        `/items/${libraryItemId}/ebook/${fileId || ebookFile.ino}`,
                        `/items/${libraryItemId}/ebook`,
                        // Try with different file identifier
                        `/api/items/${libraryItemId}/ebook/${ebookFile.metadata.filename}`,
                        `/api/items/${libraryItemId}/download/${ebookFile.metadata.filename}`
                    ]

                    let workingUrl = null
                    for (const testUrl of possibleUrls) {
                        console.log(`Trying endpoint: ${testUrl}`)
                        try {
                            let response
                            // Try using axios if available (like Vue app)
                            if ((window as any).$axios) {
                                console.log('Using axios from window')
                                response = await (window as any).$axios.$get(testUrl)
                            } else {
                                console.log('Using fetch')
                                response = await fetch(testUrl, {
                                    headers: {
                                        'Accept': 'application/octet-stream,*/*',
                                        'Authorization': `Bearer ${localStorage.getItem('access_token') || ''}`,
                                        'Cookie': document.cookie
                                    }
                                })
                            }

                            if (response && (response.ok || (response.data && !response.error))) {
                                console.log(`✅ Success with endpoint: ${testUrl}`)
                                workingUrl = testUrl
                                break
                            } else {
                                console.log(`❌ Failed with endpoint: ${testUrl} - ${response?.status || response?.error || 'Unknown'}`)
                            }
                        } catch (error) {
                            console.log(`❌ Error with endpoint: ${testUrl} - ${error}`)
                        }
                    }

                    if (!workingUrl) {
                        throw new Error('No working endpoint found')
                    }

                    console.log('EpubReader creating book instance')
                    // Create book instance with working URL
                    const book = ePub(workingUrl, {
                        openAs: 'epub'
                    })

                    bookRef.current = book

                    console.log('EpubReader setting up rendition')
                    // Setup rendition like Vue version
                    if (!viewerRef.current) {
                        throw new Error('Viewer element not found')
                    }

                    // Small delay to ensure DOM is ready
                    await new Promise(resolve => setTimeout(resolve, 100))

                    console.log('EpubReader rendering to viewer')
                    const rendition = book.renderTo(viewerRef.current, {
                        width: readerWidth,
                        height: readerHeight * 0.8,
                        allowScriptedContent: true, // TODO: Get from settings
                        spread: 'auto',
                        snap: true,
                        flow: 'paginated'
                    })

                    if (!rendition) {
                        throw new Error('Failed to create EPUB rendition')
                    }

                    console.log('EpubReader rendition created successfully')
                    renditionRef.current = rendition

                    // Apply theme
                    rendition.on('rendered', () => {
                        console.log('EpubReader rendition rendered')
                        applyTheme()
                    })

                    console.log('EpubReader displaying book')
                    // Display book immediately to initialize location tracking
                    await rendition.display().then(() => {
                        console.log('EpubReader book displayed successfully')
                        console.log('EpubReader location after display:', rendition.location?.start?.cfi)

                        // Setup event listeners
                        rendition.on('relocated', (location: any) => {
                            console.log('EpubReader relocated:', location)
                            setCurrentLocation(location.start?.cfi || null)
                            setHasPrev(!location.atStart)
                            setHasNext(!location.atEnd)
                        })

                        // Extract chapters
                        book.loaded.navigation.then((nav: any) => {
                            console.log('EpubReader extracting chapters')
                            const extractedChapters: Chapter[] = nav.toc.map((item: any, index: number) => ({
                                id: item.id || index + 1,
                                title: item.label || `Chapter ${index + 1}`,
                                href: item.href,
                                cfi: item.cfi,
                                start: index,
                                end: null,
                                subitems: item.subitems?.map((subitem: any, subIndex: number) => ({
                                    id: subitem.id || subIndex + 1,
                                    title: subitem.label || `Section ${subIndex + 1}`,
                                    href: subitem.href,
                                    cfi: subitem.cfi,
                                    start: subIndex,
                                    end: null,
                                    subitems: [],
                                    searchResults: []
                                })) || [],
                                searchResults: []
                            }))

                            setChaptersState(extractedChapters)
                            setChapters(extractedChapters)
                            console.log('EpubReader chapters extracted and set')
                        })

                        setIsLoaded(true)
                        console.log('EpubReader loading complete')
                    }).catch((err: any) => {
                        console.error('Failed to display EPUB:', err)
                        setError('Failed to display EPUB content')
                    })

                } catch (err) {
                    console.error('Failed to load EPUB:', err)
                    setError(err instanceof Error ? err.message : 'Failed to load EPUB')
                }
            }

            loadBook()
        }, [ebookUrl, viewerRef.current, libraryItemId, fileId, ebookFile, readerWidth, readerHeight, setChapters])

        // Apply theme function
        const applyTheme = useCallback(() => {
            if (!renditionRef.current) return

            const theme = ereaderSettings.theme
            const isDark = theme === 'dark'
            const isSepia = theme === 'sepia'

            const fontColor = isDark ? '#fff' : isSepia ? '#5b4636' : '#000'
            const backgroundColor = isDark ? 'rgb(35 35 35)' : isSepia ? 'rgb(244, 236, 216)' : 'rgb(255, 255, 255)'
            const lineSpacing = ereaderSettings.lineSpacing / 100
            const fontScale = ereaderSettings.fontScale / 100
            const textStroke = ereaderSettings.textStroke / 100

            const themeRules = {
                '*': {
                    color: `${fontColor}!important`,
                    'background-color': `${backgroundColor}!important`,
                    'line-height': `${lineSpacing * fontScale}rem!important`,
                    '-webkit-text-stroke': `${textStroke}px ${fontColor}!important`
                },
                'a': {
                    color: `${fontColor}!important`
                }
            }

            renditionRef.current.themes.register({ 'ereader': themeRules })
            renditionRef.current.themes.select('ereader')
        }, [ereaderSettings])

        if (error) {
            return (
                <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                        <p className="text-red-500 mb-4">Error loading EPUB:</p>
                        <p className="text-sm">{error}</p>
                    </div>
                </div>
            )
        }

        return (
            <div className="relative w-full h-full">
                <div ref={setViewerRef} className="w-full h-full" id="viewer" />

                {/* Loading overlay */}
                {!isLoaded && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/80">
                        <div className="text-center">
                            <p className="text-lg mb-4">Loading EPUB...</p>
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                        </div>
                    </div>
                )}

                {/* Navigation buttons - only show when loaded */}
                {isLoaded && (
                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-4">
                        <button
                            onClick={prev}
                            disabled={!hasPrev}
                            className="px-4 py-2 bg-black/50 text-white rounded hover:bg-black/70 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            ← Previous
                        </button>
                        <button
                            onClick={next}
                            disabled={!hasNext}
                            className="px-4 py-2 bg-black/50 text-white rounded hover:bg-black/70 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Next →
                        </button>
                    </div>
                )}
            </div>
        )
    }
)

EpubReader.displayName = 'EpubReader'

export default EpubReader
