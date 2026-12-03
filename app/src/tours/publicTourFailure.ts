export type PublicTourFailureReason =
  | 'authentication-rejected'
  | 'connection-failed'
  | 'deadline-exceeded'
  | 'client-aborted'
  | 'database-failed'
  | 'lookup-failed'
  | 'invalid-response'

const failureReasons = new WeakMap<object, PublicTourFailureReason>()

const connectionErrorCodes = new Set([
  'ECONNABORTED',
  'ECONNREFUSED',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EPIPE',
  'ETIMEDOUT',
])

const postgresConnectionCodes = new Set([
  '08000',
  '08001',
  '08003',
  '08004',
  '08006',
  '08007',
  '08P01',
  '57P01',
  '57P02',
  '57P03',
])

const postgresDatabaseCodes = new Set([
  '22001',
  '22003',
  '22007',
  '22008',
  '22012',
  '22023',
  '22P02',
  '23502',
  '23503',
  '23505',
  '23514',
  '40001',
  '40P01',
  '42501',
  '42601',
  '42703',
  '42P01',
  '53100',
  '53200',
  '53300',
  '53400',
  '55P03',
  'XX000',
  'XX001',
  'XX002',
])

const postgresDeadlineCodes = new Set(['57014'])

const deadlineMessages = new Set([
  'Tour resolver deadline exceeded',
  'Tour resolver acquisition deadline exceeded',
])

const property = (value: unknown, name: string): unknown => {
  if (!value || (typeof value !== 'object' && typeof value !== 'function')) return undefined
  try {
    return (value as Record<string, unknown>)[name]
  } catch {
    return undefined
  }
}

const codeOf = (value: unknown): string => {
  const code = property(value, 'code')
  return typeof code === 'string' ? code.toUpperCase() : ''
}

const nameOf = (value: unknown): string => {
  const name = property(value, 'name')
  return typeof name === 'string' ? name : ''
}

const messageOf = (value: unknown): string => {
  const message = property(value, 'message')
  return typeof message === 'string' ? message : ''
}

const errorChain = (error: unknown): unknown[] => {
  const cause = property(error, 'cause')
  return cause === undefined ? [error] : [error, cause]
}

export const markPublicTourFailure = (
  error: unknown,
  reason: PublicTourFailureReason,
): Error => {
  const target = error instanceof Error ? error : new Error('Public tour lookup failed')
  failureReasons.set(target, reason)
  return target
}

export const getPublicTourFailureReason = (
  error: unknown,
): PublicTourFailureReason | undefined => {
  if (!error || (typeof error !== 'object' && typeof error !== 'function')) return undefined
  return failureReasons.get(error as object)
}

export const classifyPublicTourFailure = (error: unknown): PublicTourFailureReason => {
  const marked = getPublicTourFailureReason(error)
  if (marked) return marked

  for (const candidate of errorChain(error)) {
    const message = messageOf(candidate)
    if (deadlineMessages.has(message)) return 'deadline-exceeded'

    const name = nameOf(candidate)
    const code = codeOf(candidate)
    if (name === 'AbortError' || name === 'TimeoutError' || code === 'ABORT_ERR') {
      return 'deadline-exceeded'
    }
    if (connectionErrorCodes.has(code) || postgresConnectionCodes.has(code)) {
      return 'connection-failed'
    }
    if (postgresDeadlineCodes.has(code)) return 'deadline-exceeded'
    if (postgresDatabaseCodes.has(code)) return 'database-failed'
  }

  return 'lookup-failed'
}

const requestIDPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu

export const boundedPublicTourRequestID = (value: string | null | undefined): string =>
  value && requestIDPattern.test(value) ? value : 'unknown'
