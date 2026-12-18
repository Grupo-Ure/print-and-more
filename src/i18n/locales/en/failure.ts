/** The reasons of a failure that the user can act on. Every one is a row of the Notion table *Error messages*. */
export const failure = {
  noConnection: 'No connection to the server. Check the network and try again.',
  sessionEnded: 'Your session has ended. Please sign in again.',
  recordChanged:
    'This was changed in the meantime, so the action is no longer possible. The view now shows the current state.',
  notAllowed: 'You are not allowed to do this. Ask an admin.',
  approvalRequestClosed: 'This request is no longer open: it has been answered, has expired or was withdrawn.',
  customerEmailMissing: 'The customer has no email address. Add one to the customer, then send the request.',
  stockExceeded: 'Not enough available. The stock changed in the meantime.',
  stockExceededBy: 'Only {available} available. The stock changed in the meantime.',
  wrongCredentials: 'Email or password is incorrect.',
  tooManyAttempts: 'Too many attempts. Wait a moment and try again.',
  samePassword: 'The new password must differ from the current one.',
  weakPassword: 'This password is too weak. Choose a longer or less common one.',
  emailTaken: 'An account with this email address already exists.',
  accountInHistory:
    'This account appears in the history and cannot be deleted. The history is a record that is kept.',
} as const
