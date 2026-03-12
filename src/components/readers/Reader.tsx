'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { useEReader } from '@/contexts/EReaderContext'
import { useReaderGestures } from '@/hooks/useReaderGestures'
import { useEreaderSettings } from '@/hooks/useEreaderSettings'
import { useMediaContext } from '@/contexts/MediaContext'
import EpubReader, { type EpubReaderRef } from './EpubReader'
import TextInput from '@/components/ui/TextInput'
import RangeInput from '@/components/ui/RangeInput'
import ToggleButtonGroup from '@/components/ui/ToggleButtonGroup'
import Modal from '@/components/modals/Modal'

const Reader = () => {
    const {
        show,
        selectedLibraryItem,
        tocOpen,
        showSettings,
        isSearching,
        searchQuery,
        searchResults,
        chapters,
        setChapters,
        ereaderSettings,
        keepProgress,
        ebookFileId,
        setShow,
        setTocOpen,
        setShowSettings,
        setIsSearching,
        setSearchQuery,
        setSearchResults,
        resetSearch,
        updateEreaderSettings
    } = useEReader()

    const { streamLibraryItem } = useMediaContext()
    const { themeItems, spreadItems } = useEreaderSettings()

    const readerRef = useRef<EpubReaderRef>(null)
    const [ebookType, setEbookType] = useState<string | null>(null)

    // Determine ebook type
    useEffect(() => {
        if (!selectedLibraryItem) {
            setEbookType(null)
            return
        }

        let ebookFile = null
        if (ebookFileId) {
            ebookFile = selectedLibraryItem.libraryFiles.find((lf: any) => lf.ino === ebookFileId)
        } else {
            ebookFile = selectedLibraryItem.libraryFiles.find((lf: any) => lf.fileType === 'ebook')
        }

        console.log('Reader ebookType detection:', {
            selectedLibraryItem: !!selectedLibraryItem,
            ebookFileId,
            ebookFile: ebookFile ? {
                ino: ebookFile.ino,
                fileType: ebookFile.fileType,
                ebookFormat: ebookFile.ebookFormat,
                metadata: ebookFile.metadata
            } : null
        })

        if (!ebookFile) {
            setEbookType(null)
            return
        }

        const ebookFormat = ebookFile.ebookFormat || ebookFile.metadata?.ext?.toLowerCase().slice(1)

        console.log('Reader detected ebookFormat:', ebookFormat)

        if (ebookFormat === 'epub') setEbookType('epub')
        else if (ebookFormat === 'mobi' || ebookFormat === 'azw3') setEbookType('mobi')
        else if (ebookFormat === 'pdf') setEbookType('pdf')
        else if (ebookFormat === 'cbz' || ebookFormat === 'cbr') setEbookType('comic')
        else setEbookType(null)
    }, [selectedLibraryItem, ebookFileId])

    const isEpub = ebookType === 'epub'
    const hasSettings = isEpub
    const abTitle = selectedLibraryItem?.media?.metadata?.title || ''
    const abAuthor = selectedLibraryItem?.media?.metadata?.authorName || ''

    const goToChapter = useCallback((href: string) => {
        setTocOpen(false)
        readerRef.current?.goToChapter(href)
    }, [setTocOpen])

    const searchBook = useCallback(async () => {
        if (searchQuery.length > 1 && readerRef.current) {
            const results = await readerRef.current.searchBook(searchQuery)
            setSearchResults(results)
            setIsSearching(true)
        } else {
            resetSearch()
        }
    }, [searchQuery, setSearchResults, setIsSearching, resetSearch])

    const readerMounted = useCallback(() => {
        if (isEpub && readerRef.current) {
            readerRef.current.updateSettings(ereaderSettings)
        }
    }, [isEpub, ereaderSettings])

    const settingsUpdated = useCallback(() => {
        if (readerRef.current) {
            readerRef.current.updateSettings(ereaderSettings)
        }
    }, [ereaderSettings, readerRef])

    const close = useCallback(() => {
        resetSearch()
        setShow(false)
    }, [resetSearch, setShow])

    const next = useCallback(() => {
        readerRef.current?.next()
    }, [])

    const prev = useCallback(() => {
        readerRef.current?.prev()
    }, [])

    // Touch gestures
    useReaderGestures({ onNext: next, onPrev: prev })

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // TODO: Implement hotkey system similar to Vue version
            if (e.key === 'Escape') close()
            else if (e.key === 'ArrowLeft') prev()
            else if (e.key === 'ArrowRight') next()
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [close, next, prev])

    // Simple EPUB loader to extract chapters
    const loadEpubChapters = useCallback(async () => {
        if (!selectedLibraryItem) return

        try {
            // Get the ebook file - use the specified file or the first ebook file
            let ebookFile = null
            if (ebookFileId) {
                ebookFile = selectedLibraryItem.libraryFiles.find((lf: any) => lf.ino === ebookFileId)
            } else {
                // Get the first ebook file
                ebookFile = selectedLibraryItem.libraryFiles.find((lf: any) => lf.fileType === 'ebook')
            }

            if (!ebookFile) return

            const ebookUrl = `/api/items/${selectedLibraryItem.id}/file/${ebookFile.ino}`

            // For now, create chapters based on the book metadata
            // In a real implementation, you would parse the EPUB structure
            const media = selectedLibraryItem.media || {}
            const metadata = media.metadata || {}

            const mockChapters = [
                {
                    id: 1,
                    title: 'Introduction',
                    href: 'introduction',
                    cfi: 'introduction',
                    start: 0,
                    end: null,
                    subitems: [],
                    searchResults: []
                }
            ]

            // If the book has chapters in metadata, use those
            if (metadata.chapters && metadata.chapters.length > 0) {
                const realChapters = metadata.chapters.map((chapter: any, index: number) => ({
                    id: chapter.id || index + 1,
                    title: chapter.title || `Chapter ${index + 1}`,
                    href: chapter.href || `chapter${index + 1}`,
                    cfi: chapter.cfi || `chapter${index + 1}`,
                    start: chapter.start || index,
                    end: chapter.end || null,
                    subitems: chapter.subitems || [],
                    searchResults: []
                }))
                setChapters(realChapters)
            } else {
                setChapters(mockChapters)
            }
        } catch (error) {
            console.error('Failed to load EPUB chapters:', error)
        }
    }, [selectedLibraryItem, ebookFileId, setChapters])

    // Load chapters when the book changes
    useEffect(() => {
        if (show && selectedLibraryItem && ebookType === 'epub') {
            loadEpubChapters()
        }
    }, [show, selectedLibraryItem, ebookType, loadEpubChapters])

    if (!show || !selectedLibraryItem || !ebookType) {
        return null
    }

    return (
        <div
            id="reader"
            data-theme={ereaderSettings.theme}
            className={`group absolute top-0 left-0 w-full z-60 reader-player-open ${streamLibraryItem ? 'reader-player-open' : ''
                } ${ereaderSettings.theme === 'dark' ? 'bg-primary text-white' :
                    ereaderSettings.theme === 'light' ? 'bg-white text-black' :
                        'bg-[rgb(244,236,216)] text-[#5b4636]'
                }`}
            style={{
                height: streamLibraryItem ? 'calc(100% - 164px)' : '100%'
            }}
        >
            {/* Header controls */}
            <div className="absolute top-4 left-4 z-20 flex items-center">
                {isEpub && (
                    <button
                        onClick={() => setTocOpen(!tocOpen)}
                        type="button"
                        aria-label="Table of contents menu"
                        className="inline-flex opacity-80 hover:opacity-100"
                    >
                        <span className="material-symbols text-2xl">menu</span>
                    </button>
                )}
                {hasSettings && (
                    <button
                        onClick={() => setShowSettings(true)}
                        type="button"
                        aria-label="Ereader settings"
                        className="mx-4 inline-flex opacity-80 hover:opacity-100"
                    >
                        <span className="material-symbols text-1.5xl">settings</span>
                    </button>
                )}
            </div>

            {/* Title */}
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2">
                <h1
                    data-type={ebookType}
                    className={`text-lg sm:text-xl md:text-2xl mb-1 ${ebookType === 'comic' ? 'hidden' : ''
                        }`}
                    style={{ lineHeight: '1.15', fontWeight: '100' }}
                >
                    <span style={{ fontWeight: '600' }}>{abTitle}</span>
                    {abAuthor && (
                        <>
                            <span className="hidden md:inline"> – </span>
                            <span className="hidden md:inline">{abAuthor}</span>
                        </>
                    )}
                </h1>
            </div>

            {/* Close button */}
            <div className="absolute top-4 right-4 z-20">
                <button
                    onClick={close}
                    type="button"
                    aria-label="Close ereader"
                    className="inline-flex opacity-80 hover:opacity-100"
                >
                    <span className="material-symbols text-2xl">close</span>
                </button>
            </div>

            {/* Reader component */}
            {ebookType === 'epub' && (
                <EpubReader
                    ref={readerRef}
                    libraryItem={selectedLibraryItem}
                    playerOpen={false}
                    keepProgress={keepProgress}
                    fileId={ebookFileId || undefined}
                />
            )}

            {/* TODO: Add other reader types (mobi, pdf, comic) */}
            {ebookType === 'mobi' && (
                <div className="flex items-center justify-center h-full">
                    <p className="text-xl">MOBI reader not yet implemented</p>
                </div>
            )}

            {ebookType === 'pdf' && (
                <div className="flex items-center justify-center h-full">
                    <p className="text-xl">PDF reader not yet implemented</p>
                </div>
            )}

            {ebookType === 'comic' && (
                <div className="flex items-center justify-center h-full">
                    <p className="text-xl">Comic reader not yet implemented</p>
                </div>
            )}

            {/* TOC side nav */}
            {tocOpen && isEpub && (
                <>
                    <div
                        className="w-full h-full overflow-y-scroll absolute inset-0 bg-black/20 z-20"
                        onClick={() => setTocOpen(false)}
                    />
                    <div
                        className={`w-96 h-full max-h-full absolute top-0 left-0 shadow-xl transition-transform z-30 ${ereaderSettings.theme === 'dark' ? 'bg-primary text-white' :
                            ereaderSettings.theme === 'light' ? 'bg-white text-black' :
                                'bg-[rgb(244,236,216)] text-[#5b4636]'
                            } ${tocOpen ? 'translate-x-0' : '-translate-x-96'
                            }`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex flex-col p-4 h-full">
                            <div className="flex items-center mb-2">
                                <button
                                    onClick={() => setTocOpen(false)}
                                    type="button"
                                    aria-label="Close table of contents"
                                    className="inline-flex opacity-80 hover:opacity-100"
                                >
                                    <span className="material-symbols text-2xl">arrow_back</span>
                                </button>
                                <p className="text-lg font-semibold ml-2">Table of Contents</p>
                            </div>

                            <form onSubmit={(e) => { e.preventDefault(); searchBook(); }} onClick={(e) => e.stopPropagation()}>
                                <TextInput
                                    clearable
                                    value={searchQuery}
                                    onChange={setSearchQuery}
                                    onClear={resetSearch}
                                    placeholder="Search"
                                    customInputClass="text-inherit !bg-inherit"
                                    className="h-8 w-full text-sm flex mb-2"
                                />
                            </form>

                            <div className="overflow-y-auto">
                                {isSearching && !searchResults.length && (
                                    <div className="w-full h-40 justify-center">
                                        <p className="text-center text-xl py-4">No results</p>
                                    </div>
                                )}

                                <ul>
                                    {(isSearching ? searchResults : chapters).map((chapter) => (
                                        <li key={chapter.id || chapter.href} className="py-1">
                                            <a
                                                href={chapter.href}
                                                className="opacity-80 hover:opacity-100"
                                                onClick={(e) => {
                                                    e.preventDefault()
                                                    goToChapter(chapter.href)
                                                }}
                                            >
                                                {chapter.title}
                                            </a>

                                            {chapter.searchResults?.map((searchResult) => (
                                                <div key={searchResult.cfi} className="text-sm py-1 pl-4">
                                                    <a
                                                        href={searchResult.cfi}
                                                        className="opacity-50 hover:opacity-100"
                                                        onClick={(e) => {
                                                            e.preventDefault()
                                                            goToChapter(searchResult.cfi)
                                                        }}
                                                    >
                                                        {searchResult.excerpt}
                                                    </a>
                                                </div>
                                            ))}

                                            {chapter.subitems?.map((subchapter) => (
                                                <ul key={subchapter.id || subchapter.href}>
                                                    <li className="py-1 pl-4">
                                                        <a
                                                            href={subchapter.href}
                                                            className="opacity-80 hover:opacity-100"
                                                            onClick={(e) => {
                                                                e.preventDefault()
                                                                goToChapter(subchapter.href)
                                                            }}
                                                        >
                                                            {subchapter.title}
                                                        </a>

                                                        {subchapter.searchResults?.map((subChapterSearchResult) => (
                                                            <div key={subChapterSearchResult.cfi} className="text-sm py-1 pl-4">
                                                                <a
                                                                    href={subChapterSearchResult.cfi}
                                                                    className="opacity-50 hover:opacity-100"
                                                                    onClick={(e) => {
                                                                        e.preventDefault()
                                                                        goToChapter(subChapterSearchResult.cfi)
                                                                    }}
                                                                >
                                                                    {subChapterSearchResult.excerpt}
                                                                </a>
                                                            </div>
                                                        ))}
                                                    </li>
                                                </ul>
                                            ))}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* Settings modal */}
            {showSettings && (
                <Modal
                    isOpen={showSettings}
                    onClose={() => setShowSettings(false)}
                    className="w-full max-w-2xl"
                >
                    <div className="p-4">
                        <h2 className="text-xl font-semibold mb-4">Reader Settings</h2>
                        <ToggleButtonGroup
                            value={ereaderSettings.theme}
                            onChange={(value) => updateEreaderSettings({ theme: value as 'black' | 'dark' | 'light' | 'sepia' })}
                            items={themeItems.theme}
                        />

                        <div className="flex items-center mb-4">
                            <div className="w-40">
                                <p className="text-lg">Font Family:</p>
                            </div>
                            <ToggleButtonGroup
                                value={ereaderSettings.font}
                                onChange={(value) => updateEreaderSettings({ font: value as 'serif' | 'sans-serif' })}
                                items={themeItems.font}
                            />
                        </div>

                        <div className="flex items-center mb-4">
                            <div className="w-40">
                                <p className="text-lg">Font Scale:</p>
                            </div>
                            <RangeInput
                                value={ereaderSettings.fontScale}
                                min={5}
                                max={300}
                                step={5}
                                onChange={(value) => updateEreaderSettings({ fontScale: value })}
                            />
                        </div>

                        <div className="flex items-center mb-4">
                            <div className="w-40">
                                <p className="text-lg">Line Spacing:</p>
                            </div>
                            <RangeInput
                                value={ereaderSettings.lineSpacing}
                                min={100}
                                max={300}
                                step={5}
                                onChange={(value) => updateEreaderSettings({ lineSpacing: value })}
                            />
                        </div>

                        <div className="flex items-center mb-4">
                            <div className="w-40">
                                <p className="text-lg">Font Boldness:</p>
                            </div>
                            <RangeInput
                                value={ereaderSettings.fontBoldness}
                                min={0}
                                max={300}
                                step={5}
                                onChange={(value) => updateEreaderSettings({ fontBoldness: value })}
                            />
                        </div>

                        <div className="flex items-center">
                            <div className="w-40">
                                <p className="text-lg">Layout:</p>
                            </div>
                            <ToggleButtonGroup
                                value={ereaderSettings.spread}
                                onChange={(value) => updateEreaderSettings({ spread: value as 'none' | 'auto' })}
                                items={spreadItems}
                            />
                        </div>
                    </div>
                </Modal>
            )}
        </div >
    )
}

export default Reader