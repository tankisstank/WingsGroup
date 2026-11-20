const storageKey = 'wingsgo-contact:v1'

type ContactFields = Partial<Record<'full-name' | 'name' | 'phone', string>>

const normalizeContact = (name: unknown, phone: unknown) => {
  if (typeof name !== 'string' || typeof phone !== 'string') return null
  const fullName = name.trim()
  const number = phone.trim()
  if (!fullName || fullName.length > 200 || !/^0\d{9}$/u.test(number)) return null
  return { fullName, phone: number }
}

export function readWingsGoRememberedContact(): ContactFields {
  try {
    const raw = window.sessionStorage.getItem(storageKey)
    if (!raw) return {}
    const stored = JSON.parse(raw)
    const contact = normalizeContact(stored?.fullName, stored?.phone)
    return contact ? { 'full-name': contact.fullName, name: contact.fullName, phone: contact.phone } : {}
  } catch {
    return {}
  }
}

export function rememberWingsGoContact(submissionData: { field: string; value: unknown }[]) {
  const fields = Object.fromEntries(submissionData.map(({ field, value }) => [field, value]))
  const contact = normalizeContact(fields['full-name'] || fields.name, fields.phone)
  if (!contact) return
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(contact))
  } catch {
    // Contact submission also works when the browser disables session storage.
  }
}
