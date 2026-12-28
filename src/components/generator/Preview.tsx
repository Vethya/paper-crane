'use client'

import dynamic from 'next/dynamic'
import { useAtom, useAtomValue, useStore } from 'jotai'
import {
  useState,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ComponentProps
} from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  PrintIcon,
  SpinnerIcon,
  ZoomInIcon,
  ZoomOutIcon
} from '@/components/ui/icons'
import {
  resumeAtom,
  resumePhotoAtom,
  isLoadingResumeAtom
} from '../../atoms/resume'
import { requestSourceZip } from '@/lib/sourceZipRequest'
import { useRenderIndicator } from '@/hooks/useRenderIndicator'
import { toast } from '@/components/ui/sonner'
import { Button } from '@/components/ui/button'
import { formDataAtom } from '../../atoms/formData'
import { clampPdfPage, retainPdfUrl, releasePdfUrl } from '../../lib/pdfBuffer'
import { getEngineDownload, subscribeEngineDownload } from '../../lib/latex'

// Configure PDF.js before either component is rendered. If the worker is
// configured in an effect, Document can start loading the PDF first and leave
// PDF.js with a destroyed message handler during a file change.
const loadPdfModule = async () => {
  const mod = await import('react-pdf')
  mod.pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
  return mod
}

const Document = dynamic(
  () => loadPdfModule().then((mod) => ({ default: mod.Document })),
  { ssr: false }
)
const Page = dynamic(
  () => loadPdfModule().then((mod) => ({ default: mod.Page })),
  { ssr: false }
)

interface PdfBuffer {
  url: string
  numPages: number
}

interface PreviewProps {
  className?: string
  formId?: string
}

const ZOOM_STEPS = [1.0, 1.25, 1.5, 2.0]

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
}

export function Preview({ className, formId = 'resume-form' }: PreviewProps) {
  const [resume, setResume] = useAtom(resumeAtom)
  const store = useStore()
  const formData = useAtomValue(formDataAtom)
  const photoUrl = useAtomValue(resumePhotoAtom)
  const isLoadingResume = useAtomValue(isLoadingResumeAtom)
  const hasJson = formData !== null
  const [buffers, setBuffers] = useState<{
    requestedUrl: string
    displayed: PdfBuffer | null
    candidate: PdfBuffer | null
  }>({ requestedUrl: '', displayed: null, candidate: null })
  // Adjust before children commit so a superseded candidate cannot stay mounted.
  if (buffers.requestedUrl !== resume.url) {
    setBuffers({
      ...buffers,
      requestedUrl: resume.url,
      candidate:
        resume.url && resume.url !== buffers.displayed?.url
          ? { url: resume.url, numPages: 0 }
          : null
    })
  }
  const { displayed, candidate } = buffers
  const numPages = displayed?.numPages ?? 1
  const [pageNumber, setPageNumber] = useState(1)
  const [zoom, setZoom] = useState(1.0)
  const containerRef = useRef<HTMLOutputElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const scrollRef = useRef<HTMLElement>(null)
  const swapScroll = useRef<{ top: number; left: number } | null>(null)
  const isNarrow = containerWidth > 0 && containerWidth < 520
  const pageWidth =
    containerWidth > 0
      ? (containerWidth - (isNarrow ? 24 : 48)) * zoom
      : undefined
  const target = useRef({ pageNumber, pageWidth, candidate })
  useLayoutEffect(() => {
    target.current = { pageNumber, pageWidth, candidate }
  })

  const displayedUrl = displayed?.url ?? ''
  const candidateUrl = candidate?.url ?? ''
  useLayoutEffect(() => {
    retainPdfUrl(displayedUrl)
    retainPdfUrl(candidateUrl)
    return () => {
      releasePdfUrl(displayedUrl)
      releasePdfUrl(candidateUrl)
    }
  }, [displayedUrl, candidateUrl])

  useLayoutEffect(() => {
    if (!swapScroll.current || !scrollRef.current) return
    scrollRef.current.scrollTop = swapScroll.current.top
    scrollRef.current.scrollLeft = swapScroll.current.left
    swapScroll.current = null
  }, [displayedUrl])

  useEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width)
    })
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  const failCandidate = (url: string) => {
    if (target.current.candidate?.url !== url) return
    setResume((current) =>
      current.url === url
        ? { ...current, url: displayedUrl, isError: true }
        : current
    )
  }

  const promoteCandidate = (
    url: string,
    renderedPage: number,
    width: number
  ) => {
    const current = target.current
    const pdf = current.candidate
    if (
      pdf?.url !== url ||
      store.get(resumeAtom).url !== url ||
      current.pageWidth !== width ||
      renderedPage !== clampPdfPage(current.pageNumber, pdf.numPages)
    )
      return
    if (scrollRef.current) {
      swapScroll.current = {
        top: scrollRef.current.scrollTop,
        left: scrollRef.current.scrollLeft
      }
    }
    setPageNumber(renderedPage)
    setBuffers((state) =>
      state.candidate?.url === url
        ? { ...state, displayed: pdf, candidate: null }
        : state
    )
  }

  const handleDownloadPdf = useCallback(() => {
    if (displayedUrl) triggerDownload(displayedUrl, 'resume.pdf')
  }, [displayedUrl])

  const handleDownloadLatex = useCallback(async () => {
    if (!formData) return
    // The menu has closed, so the wait shows in a toast.
    const id = toast.loading('Preparing your ZIP')
    try {
      const { zip, missingPhoto } = await requestSourceZip(formData, photoUrl)
      const url = URL.createObjectURL(zip)
      triggerDownload(url, 'resume.zip')
      URL.revokeObjectURL(url)
      if (missingPhoto)
        toast.error('Unable to load your photo, so the ZIP does not have it.', {
          id
        })
      else toast.dismiss(id)
    } catch (err) {
      console.error('[Preview] LaTeX download failed:', err)
      toast.error('Unable to download the LaTeX source.', { id })
    }
  }, [formData, photoUrl])

  const handleDownloadJson = useCallback(() => {
    if (!formData) return
    const blob = new Blob([JSON.stringify(formData, null, 2)], {
      type: 'application/json'
    })
    const url = URL.createObjectURL(blob)
    triggerDownload(url, 'resume.json')
    URL.revokeObjectURL(url)
  }, [formData])

  const handlePrint = useCallback(() => {
    if (displayedUrl) window.open(displayedUrl, '_blank')
  }, [displayedUrl])

  const handlePrevPage = useCallback(() => {
    setPageNumber((p) => Math.max(1, p - 1))
  }, [])

  const handleNextPage = useCallback(() => {
    setPageNumber((p) => Math.min(numPages, p + 1))
  }, [numPages])

  const handleZoomOut = useCallback(() => {
    setZoom((z) => {
      const idx = ZOOM_STEPS.indexOf(z)
      return idx > 0 ? ZOOM_STEPS[idx - 1] : z
    })
  }, [])

  const handleZoomIn = useCallback(() => {
    setZoom((z) => {
      const idx = ZOOM_STEPS.indexOf(z)
      return idx < ZOOM_STEPS.length - 1 ? ZOOM_STEPS[idx + 1] : z
    })
  }, [])

  const zoomIdx = ZOOM_STEPS.indexOf(zoom)
  const hasPdf = !!displayed
  const isBuilding = resume.isLoading || isLoadingResume
  const indicator = useRenderIndicator(
    resume.isLoading || !!candidate,
    hasPdf,
    resume.isError
  )
  const download = useSyncExternalStore(
    subscribeEngineDownload,
    getEngineDownload,
    getEngineDownload
  )
  const downloadPercent = download?.total
    ? Math.round((download.loaded / download.total) * 100)
    : null
  // Cached engine files load in a moment; only a real download shows the card
  const downloading = !!download
  const [showDownload, setShowDownload] = useState(false)
  useEffect(() => {
    if (!downloading) return setShowDownload(false)
    const timer = setTimeout(() => setShowDownload(true), 400)
    return () => clearTimeout(timer)
  }, [downloading])

  return (
    <output
      ref={containerRef}
      className={twMerge(
        clsx(
          'relative flex w-full flex-1 flex-col bg-app-control dark:bg-app-surface',
          className
        )
      )}
    >
      {/* Floats over the page. */}
      <div
        role="toolbar"
        aria-label="Preview"
        className="absolute left-1/2 top-[11px] z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-popover p-[5px] shadow-app-pop"
      >
        {indicator === 'spinner' && (
          <SpinnerIcon
            size={15}
            className={clsx(
              'absolute animate-spin text-slate-400',
              isNarrow ? 'left-1/2 top-full -ml-2 mt-2.5' : 'right-full mr-2.5'
            )}
            role="status"
            aria-label="Rendering"
          />
        )}
        {numPages > 1 && (
          <>
            <ToolButton
              title="Previous page"
              onClick={handlePrevPage}
              disabled={pageNumber <= 1}
            >
              <ChevronLeftIcon />
            </ToolButton>
            <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-slate-400">
              {pageNumber} / {numPages}
            </span>
            <ToolButton
              title="Next page"
              onClick={handleNextPage}
              disabled={pageNumber >= numPages}
            >
              <ChevronRightIcon />
            </ToolButton>
          </>
        )}
        <ToolButton
          title="Zoom out"
          onClick={handleZoomOut}
          disabled={zoomIdx <= 0}
        >
          <ZoomOutIcon />
        </ToolButton>
        <ToolButton
          title="Zoom in"
          onClick={handleZoomIn}
          disabled={zoomIdx >= ZOOM_STEPS.length - 1}
        >
          <ZoomInIcon />
        </ToolButton>
        <ToolButton
          title="Print"
          onClick={handlePrint}
          disabled={!hasPdf || isBuilding}
        >
          <PrintIcon />
        </ToolButton>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" title="Download" className="ml-1">
              <DownloadIcon weight="bold" />
              {!isNarrow && 'Download'}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[180px]">
            <DropdownMenuItem
              onClick={handleDownloadPdf}
              disabled={!hasPdf || isBuilding}
            >
              PDF
              <span className="ml-auto text-xs text-slate-400">.pdf</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleDownloadLatex}
              disabled={!hasJson || isBuilding}
            >
              LaTeX source
              <span className="ml-auto text-xs text-slate-400">.zip</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleDownloadJson}
              disabled={!hasJson || isBuilding}
            >
              JSON
              <span className="ml-auto text-xs text-slate-400">.json</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {indicator === 'error' && (
        <div
          role="alert"
          className="pointer-events-none absolute inset-x-0 top-[3.75rem] z-10 flex justify-center px-4"
        >
          <p className="pointer-events-auto rounded-full bg-popover px-4 py-2 text-[0.8125rem] font-medium text-red-400 shadow-app-pop">
            {"Couldn't render"}{' '}
            <button type="submit" form={formId} className="ml-2 underline">
              Retry
            </button>
          </p>
        </div>
      )}
      {/* PDF viewer */}
      <article
        ref={scrollRef}
        className="relative flex-1 overflow-y-auto"
        style={{
          overflowX: zoom > 1 ? 'auto' : 'hidden',
          overflowAnchor: 'none'
        }}
      >
        {[displayed, candidate].map((pdf) =>
          pdf ? (
            <div
              key={pdf.url}
              aria-hidden={pdf !== displayed}
              className={clsx(
                'w-full',
                pdf !== displayed &&
                  'pointer-events-none invisible absolute left-0 top-0'
              )}
            >
              <Document
                file={pdf.url}
                onLoadSuccess={({ numPages }) =>
                  setBuffers((state) =>
                    state.candidate?.url === pdf.url &&
                    state.candidate.numPages !== numPages
                      ? { ...state, candidate: { url: pdf.url, numPages } }
                      : state
                  )
                }
                onSourceError={() => failCandidate(pdf.url)}
                onLoadError={() => failCandidate(pdf.url)}
                loading=""
                error=""
                className={clsx(
                  'w-full transition-opacity',
                  isBuilding && 'opacity-60'
                )}
              >
                {pdf.numPages > 0 && pageWidth !== undefined && (
                  <Page
                    pageNumber={clampPdfPage(pageNumber, pdf.numPages)}
                    width={pageWidth}
                    onRenderSuccess={({ pageNumber }) =>
                      promoteCandidate(pdf.url, pageNumber, pageWidth)
                    }
                    onLoadError={() => failCandidate(pdf.url)}
                    onRenderError={() => failCandidate(pdf.url)}
                    renderAnnotationLayer={false}
                    renderTextLayer={false}
                    loading=""
                    error=""
                    className="flex justify-center !bg-transparent pb-[4.5rem] pt-[4.125rem] [&>canvas]:rounded-app-small [&>canvas]:shadow-[0_14px_36px_-14px_rgb(0_0_0/0.35)]"
                  />
                )}
              </Document>
            </div>
          ) : null
        )}
        {!hasPdf && !candidate && !isBuilding && (
          <div className="flex h-full flex-col items-center justify-center gap-1 px-8 text-center">
            <p className="text-sm font-semibold text-white">No preview yet</p>
            <p className="max-w-xs text-[0.8125rem] text-slate-400">
              Fill in your details to build your resume.
            </p>
          </div>
        )}
        {indicator === 'loading-engine' && !showDownload && (
          <div
            aria-live="polite"
            className="flex h-full items-center justify-center gap-2 text-sm text-slate-400"
          >
            <SpinnerIcon
              size={15}
              aria-hidden="true"
              className="animate-spin"
            />
            Loading preview engine
          </div>
        )}
      </article>

      {/* Over the preview only, so the form stays usable while it downloads */}
      {download && showDownload && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xs rounded-app-card bg-popover p-4 shadow-app-pop">
            <p className="text-sm font-semibold text-white">Hang tight!</p>
            <p className="mt-1 text-[0.8125rem] text-slate-400">
              We&apos;re downloading the preview engine. This only happens on
              your first visit.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-app-control">
                <div
                  className={clsx(
                    'h-full rounded-full bg-white transition-[width]',
                    !download.total && 'animate-pulse'
                  )}
                  style={{ width: `${downloadPercent ?? 100}%` }}
                />
              </div>
              {downloadPercent !== null && (
                <span className="w-8 text-right text-xs tabular-nums text-slate-400">
                  {downloadPercent}%
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </output>
  )
}

function ToolButton(props: ComponentProps<typeof Button>) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-9 sm:size-[1.875rem]"
      {...props}
    />
  )
}
