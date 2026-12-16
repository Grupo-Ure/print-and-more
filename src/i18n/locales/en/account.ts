/** Sign-in, the account menu and the profile page. */
export const account = {
  signIn: {
    title: 'Welcome back',
    text: 'Sign in to your workspace to continue',
    emailExample: 'you@example.com',
    password: 'Password',
    submit: 'Sign in',
    submitting: 'Signing in…',
    or: 'or',
    google: 'Sign in with Google',
    redirecting: 'Redirecting…',
    failed: 'Sign-in failed. Please try again.',
    googleFailed: 'Sign-in with Google failed. Please try again.',
  },
  password: {
    change: 'Change password',
    changeText: 'Pick something at least {count} characters long.',
    choose: 'Choose your password',
    chooseText: 'Your account was created with a temporary password. Set your own to continue.',
    new: 'New password',
    repeat: 'Repeat new password',
    save: 'Save password',
    tooShort: 'Use at least {count} characters.',
    mismatch: 'The two entries do not match.',
    saved: 'Password updated',
    notSaved: 'The password could not be changed.',
  },
  menu: {
    greeting: 'Hi, {name}',
    since: 'Since {date}',
    profileSettings: 'Profile settings',
    signOut: 'Sign out',
  },
  profile: {
    language: 'Language',
    languageNotSaved: 'The language could not be saved.',
  },
} as const
