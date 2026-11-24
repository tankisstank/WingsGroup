import React from 'react'

import type { Page } from '@/payload-types'

import { CMSLink } from '@/components/Link'
import { Media } from '@/components/Media'
import RichText from '@/components/RichText'
import { ResponsiveHeroVideo } from '@/heros/presentations/ResponsiveHeroVideo'
import type { SupportedLocaleCode } from '@/utilities/locales'

export type MediumImpactHeroProps = Page['hero'] & {
  resolvedLocale?: SupportedLocaleCode
  showMediaCaption?: boolean
}

export const MediumImpactHero: React.FC<MediumImpactHeroProps> = ({
  links,
  media,
  video,
  resolvedLocale,
  richText,
  showMediaCaption = true,
}) => {
  const asset = typeof media === 'object' ? media : null
  const hasVideo = Boolean(asset?.mimeType?.startsWith('video/') || video?.desktopVideo || video?.mobileVideo)
  const poster = typeof video?.poster === 'object' ? video.poster : null
  const dimensions = poster ?? asset
  const ratio = dimensions?.width && dimensions.height ? `${dimensions.width} / ${dimensions.height}` : undefined
  return (
    <section className="site-detail-hero">
      <div className="container site-detail-hero__grid">
        <div className="site-detail-hero__intro">
          {richText && <RichText className="mb-6" data={richText} enableGutter={false} />}

          {Array.isArray(links) && links.length > 0 && (
            <ul className="site-detail-hero__actions">
              {links.map(({ link }, i) => {
                return (
                  <li key={i}>
                    <CMSLink {...link} />
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        {(asset || hasVideo) && (
          <div className="site-detail-hero__media">
            {hasVideo ? (
              <div className="site-detail-hero__picture aspect-video" style={{ aspectRatio: ratio }}>
                <ResponsiveHeroVideo media={media} video={video} resolvedLocale={resolvedLocale} objectFit="contain" />
              </div>
            ) : (
              <Media
                className="site-detail-hero__picture"
                imgClassName="site-detail-hero__image"
                priority
                resource={asset}
              />
            )}
            {showMediaCaption && asset?.caption && (
              <div className="mt-3">
                <RichText data={asset.caption} enableGutter={false} />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
