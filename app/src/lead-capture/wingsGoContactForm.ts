import type { Form } from '@/payload-types'
import type { getPayload } from 'payload'

export const isWingsGoContactConsent = (field: { blockType: string; name?: string }) =>
  field.blockType === 'checkbox' && field.name === 'consent'

export const getWingsGoHoldForm = (form: Form, compact = true): Form => {
  const names = new Set(form.fields?.flatMap((field) => ('name' in field ? [field.name] : [])))
  if (!names.has('phone') || (!names.has('full-name') && !names.has('name'))) {
    throw new Error('The WingsGo contact form requires name and phone fields.')
  }
  return {
    ...form,
    fields: [
      ...(form.fields || [])
        .filter(
          (field) =>
            !compact ||
            (field.blockType === 'checkbox' && !isWingsGoContactConsent(field)) ||
            field.blockType === 'message' ||
            ('name' in field && ['full-name', 'name', 'phone', 'guests'].includes(field.name)),
        )
        .map((field) =>
          'name' in field && ['full-name', 'name', 'phone', 'guests'].includes(field.name)
            ? { ...field, required: true }
            : 'required' in field && (field.blockType !== 'checkbox' || isWingsGoContactConsent(field))
              ? { ...field, required: false }
              : field,
        ),
      ...((form.fields || []).some((field) => 'name' in field && field.name === 'guests')
        ? []
        : [{ blockType: 'number' as const, label: 'Số khách', name: 'guests', required: true }]),
    ],
  }
}

export const resolveWingsGoContactForm = async ({
  payload,
  siteID,
  locale,
}: {
  payload: Awaited<ReturnType<typeof getPayload>>
  siteID: number | string
  locale: 'en' | 'vi'
}): Promise<Form | null> => {
  const pages = await payload.find({
    collection: 'pages',
    depth: 0,
    draft: false,
    fallbackLocale: false,
    limit: 1,
    locale,
    overrideAccess: true,
    pagination: false,
    where: {
      and: [
        { site: { equals: siteID } },
        { pathname: { equals: '/lien-he' } },
        { _status: { equals: 'published' } },
      ],
    },
  })
  const block = pages.docs[0]?.layout?.find((entry) => entry.blockType === 'formBlock')
  const formID =
    block?.blockType === 'formBlock' && block.form
      ? typeof block.form === 'object'
        ? block.form.id
        : block.form
      : null
  if (formID === null) return null
  const form = await payload.findByID({
    collection: 'forms',
    depth: 0,
    id: formID,
    overrideAccess: true,
  })
  const formSite = typeof form.site === 'object' ? form.site?.id : form.site
  return String(formSite) === String(siteID) ? form : null
}
