export const wingSideInternationalContacts = (phoneLabel: string) =>
  ['+84 915 250 101', '+84 915 260 101'].flatMap((value) => {
    const digits = value.replace(/\D/g, '')
    return [
      { label: phoneLabel, value, href: `tel:+${digits}` },
      { label: 'WhatsApp', value, href: `https://wa.me/${digits}` },
    ]
  })
