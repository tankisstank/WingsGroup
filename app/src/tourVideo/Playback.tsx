'use client'

import { useEffect, useState } from 'react'

export function Playback({ lookup }: { lookup: string }) {
  const [video, setVideo] = useState<{ lookup: string; id: string }>()
  useEffect(() => {
    const abort = new AbortController()
    void fetch(`/api/tour-video/playback?${lookup}`, { cache: 'no-store', signal: abort.signal })
      .then(async response => response.ok ? response.json() : null)
      .then(result => {
        if (!abort.signal.aborted && typeof result?.videoId === 'string' && /^[A-Za-z0-9_-]{11}$/.test(result.videoId)) {
          setVideo({ lookup, id: result.videoId })
        }
      }).catch(() => {})
    return () => abort.abort()
  }, [lookup])
  if (video?.lookup !== lookup) return <p className="container py-4">Xem chi tiết hành trình trong lịch trình từng ngày.</p>
  return <section className="container py-6" aria-label="Video hành trình">
    <iframe className="aspect-video w-full" title="Video hành trình tour" loading="lazy"
      src={`https://www.youtube-nocookie.com/embed/${video.id}`} allowFullScreen />
  </section>
}
