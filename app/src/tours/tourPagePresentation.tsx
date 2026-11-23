import React from 'react'

export const asArray = <T,>(value?: T[] | null) => (Array.isArray(value) ? value : [])

export const asDoc = <T extends object>(value: T | number | string | null | undefined): T | null =>
  value && typeof value === 'object' ? value : null

export const Panel = ({ children, className = '', ...props }: React.HTMLAttributes<HTMLElement>) => (
  <section
    className={`rounded-[28px] border border-border/70 bg-card/95 p-6 shadow-sm ${className}`}
    {...props}
  >
    {children}
  </section>
)

export const SectionHeading = ({
  eyebrow,
  title,
  description,
  level = 'h2',
}: {
  description?: null | string
  eyebrow: string
  level?: 'h1' | 'h2'
  title: string
}) => (
  <div className="mb-6">
    <p className="site-brand-kicker text-xs font-semibold uppercase tracking-[0.18em]">{eyebrow}</p>
    {level === 'h1' ? (
      <h1 className="mt-2 text-3xl font-semibold text-foreground md:text-4xl">{title}</h1>
    ) : (
      <h2 className="mt-2 text-2xl font-semibold text-foreground md:text-3xl">{title}</h2>
    )}
    {description ? (
      <p className="mt-2 max-w-4xl text-sm text-muted-foreground md:text-base">{description}</p>
    ) : null}
  </div>
)

export const getBadgeGroups = (badges: Array<Record<string, any>>) => {
  const groups = {
    categories: [] as string[],
    suitable: [] as string[],
    themes: [] as string[],
    trust: [] as string[],
    types: [] as string[],
  }

  for (const badge of badges) {
    const label = String(badge.label || '')

    if (label.startsWith('Category:')) {
      groups.categories.push(label.replace('Category:', '').trim())
      continue
    }

    if (label.startsWith('Theme:')) {
      groups.themes.push(label.replace('Theme:', '').trim())
      continue
    }

    if (label.startsWith('Type:')) {
      groups.types.push(label.replace('Type:', '').trim())
      continue
    }

    if (label.startsWith('Suitable:')) {
      groups.suitable.push(label.replace('Suitable:', '').trim())
      continue
    }

    groups.trust.push(label)
  }

  return groups
}
