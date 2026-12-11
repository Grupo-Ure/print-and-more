import { reportError } from './sentry'

/**
 * What the app says when something fails.
 *
 * The user only ever reads a sentence the app wrote: the raw text of a
 * failure — a database refusal, a storage or edge-function error — names
 * tables and internal rules, is written for developers and is not the app's
 * to word or translate. So a failure is turned into a message here, in one
 * place:
 *
 * - a failure the user can act on is recognised by a stable reason (never by
 *   its English text) and gets the sentence of that reason;
 * - a failure that carries the app's own sentence (`UserMessageError`) shows
 *   that sentence;
 * - everything else shows the generic sentence of the action that failed,
 *   handed in by the caller, and its detail goes to Sentry.
 */

/** A reason for a failure that the user can do something about. */
export type FailureReason =
  | 'NO_CONNECTION'
  | 'SESSION_ENDED'
  | 'RECORD_CHANGED'
  | 'NOT_ALLOWED'
  | 'APPROVAL_REQUEST_CLOSED'
  | 'CUSTOMER_EMAIL_MISSING'
  | 'STOCK_EXCEEDED'
  | 'WRONG_CREDENTIALS'
  | 'TOO_MANY_ATTEMPTS'
  | 'SAME_PASSWORD'
  | 'WEAK_PASSWORD'
  | 'EMAIL_TAKEN'
  | 'ACCOUNT_IN_HISTORY'

/**
 * A failure whose message is a sentence the app wrote for the user — thrown
 * by the app's own code, shown as it is and not reported.
 */
export class UserMessageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UserMessageError'
  }
}

/**
 * A failure with a known reason, for the code that learns the reason some
 * other way than a database hint — the `manage-users` function's answer.
 * `cause` keeps the original failure.
 */
export class RefusalError extends Error {
  readonly reason: FailureReason

  constructor(reason: FailureReason, cause?: unknown) {
    super(reason, { cause })
    this.name = 'RefusalError'
    this.reason = reason
  }
}

const STOCK_EXCEEDED_SENTENCE = 'Not enough available. The stock changed in the meantime.'

/** The sentence of each reason. Every one is a row of the Notion table *Error messages*. */
const REASON_SENTENCES: Record<FailureReason, string> = {
  NO_CONNECTION: 'No connection to the server. Check the network and try again.',
  SESSION_ENDED: 'Your session has ended. Please sign in again.',
  RECORD_CHANGED:
    'This was changed in the meantime, so the action is no longer possible. The view now shows the current state.',
  NOT_ALLOWED: 'You are not allowed to do this. Ask an admin.',
  APPROVAL_REQUEST_CLOSED: 'This request is no longer open: it has been answered, has expired or was withdrawn.',
  CUSTOMER_EMAIL_MISSING: 'The customer has no email address. Add one to the customer, then send the request.',
  STOCK_EXCEEDED: STOCK_EXCEEDED_SENTENCE,
  WRONG_CREDENTIALS: 'Email or password is incorrect.',
  TOO_MANY_ATTEMPTS: 'Too many attempts. Wait a moment and try again.',
  SAME_PASSWORD: 'The new password must differ from the current one.',
  WEAK_PASSWORD: 'This password is too weak. Choose a longer or less common one.',
  EMAIL_TAKEN: 'An account with this email address already exists.',
  ACCOUNT_IN_HISTORY:
    'This account appears in the history and cannot be deleted. The history is a record that is kept.',
}

/**
 * The reasons the database states as the HINT of a refusal
 * (migration `refusal_reasons`). A shortage on release, `INSUFFICIENT_STOCK`,
 * is not among them: the release service turns it into its own error, with
 * the short targets.
 */
const REASON_BY_HINT: Record<string, FailureReason> = {
  RECORD_CHANGED: 'RECORD_CHANGED',
  NOT_ALLOWED: 'NOT_ALLOWED',
  APPROVAL_REQUEST_CLOSED: 'APPROVAL_REQUEST_CLOSED',
  CUSTOMER_EMAIL_MISSING: 'CUSTOMER_EMAIL_MISSING',
  STOCK_EXCEEDED: 'STOCK_EXCEEDED',
}

/** Error codes of Postgres, PostgREST and the sign-in service that state a reason. */
const REASON_BY_CODE: Record<string, FailureReason> = {
  // Postgres: insufficient_privilege — a row-level security refusal.
  '42501': 'NOT_ALLOWED',
  // PostgREST: the access token has expired.
  PGRST301: 'SESSION_ENDED',
  session_expired: 'SESSION_ENDED',
  session_not_found: 'SESSION_ENDED',
  refresh_token_not_found: 'SESSION_ENDED',
  refresh_token_already_used: 'SESSION_ENDED',
  bad_jwt: 'SESSION_ENDED',
  invalid_credentials: 'WRONG_CREDENTIALS',
  over_request_rate_limit: 'TOO_MANY_ATTEMPTS',
  same_password: 'SAME_PASSWORD',
  weak_password: 'WEAK_PASSWORD',
  email_exists: 'EMAIL_TAKEN',
  user_already_exists: 'EMAIL_TAKEN',
}

/** Error classes of supabase-js that state a reason by their name. */
const REASON_BY_NAME: Record<string, FailureReason> = {
  AuthRetryableFetchError: 'NO_CONNECTION',
  FunctionsFetchError: 'NO_CONNECTION',
  AuthSessionMissingError: 'SESSION_ENDED',
  AuthWeakPasswordError: 'WEAK_PASSWORD',
}

/**
 * How a browser words a request that never reached the server. There is no
 * code for it: `fetch` rejects with a plain `TypeError`, and supabase-js
 * passes its text on.
 */
const UNREACHABLE_SERVER = /failed to fetch|networkerror|network request failed|load failed/i

function textField(error: unknown, key: string): string | null {
  if (typeof error !== 'object' || error === null || !(key in error)) return null
  const value = (error as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : null
}

/** The reason of a failure, or null when it states none the app knows. */
export function failureReason(error: unknown): FailureReason | null {
  if (error instanceof RefusalError) return error.reason

  const hint = textField(error, 'hint')
  if (hint != null && hint in REASON_BY_HINT) return REASON_BY_HINT[hint]

  const code = textField(error, 'code')
  if (code != null && code in REASON_BY_CODE) return REASON_BY_CODE[code]

  const name = textField(error, 'name')
  if (name != null && name in REASON_BY_NAME) return REASON_BY_NAME[name]

  const message = textField(error, 'message')
  if (message != null && UNREACHABLE_SERVER.test(message)) return 'NO_CONNECTION'

  return null
}

function reasonSentence(reason: FailureReason, error: unknown): string {
  if (reason !== 'STOCK_EXCEEDED') return REASON_SENTENCES[reason]
  // book_stock states what is available as the refusal's detail.
  const available = textField(error, 'details')
  return available != null && /^\d+$/.test(available)
    ? `Only ${available} available. The stock changed in the meantime.`
    : STOCK_EXCEEDED_SENTENCE
}

/**
 * The sentence to show for a failure, without reporting it — for render code
 * (a failed query's inline error), where TanStack Query's cache has reported
 * the failure already.
 *
 * @param error - whatever was thrown or returned as the failure.
 * @param fallback - the generic sentence of the action that failed.
 */
export function describeFailure(error: unknown, fallback: string): string {
  if (error instanceof UserMessageError) return error.message
  const reason = failureReason(error)
  return reason == null ? fallback : reasonSentence(reason, error)
}

/**
 * The sentence to show for a failure caught in an event handler. A failure
 * with no reason and no sentence of its own is reported to Sentry with the
 * sentence the user saw, and shows `fallback`.
 *
 * @param error - whatever was thrown or returned as the failure.
 * @param fallback - the generic sentence of the action that failed.
 */
export function failureMessage(error: unknown, fallback: string): string {
  if (!(error instanceof UserMessageError) && failureReason(error) == null) {
    reportError(error, { shown: fallback })
  }
  return describeFailure(error, fallback)
}
