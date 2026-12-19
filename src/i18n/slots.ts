/** Stands around a slot's name while its text is put together; a private-use character no text contains. */
const MARK = '\uE000'

/**
 * A text with something other than plain text in its placeholders, such as a
 * coloured word: the text's pieces in the order its language puts them, each
 * placeholder replaced by the part of that name.
 *
 * `fillSlots(slots => t('account.menu.greeting', slots), { name: <b>Anna</b> })`
 * gives `['Hi, ', <b>Anna</b>]`.
 */
export function fillSlots<Parts extends Record<string, unknown>>(
  write: (slots: { [Name in keyof Parts]: string }) => string,
  parts: Parts,
): (string | Parts[keyof Parts])[] {
  const slots = Object.fromEntries(Object.keys(parts).map(name => [name, `${MARK}${name}${MARK}`]))
  return (
    write(slots as { [Name in keyof Parts]: string })
      .split(MARK)
      // Every second piece is a slot's name.
      .map((piece, index) => (index % 2 === 1 ? (parts[piece] as Parts[keyof Parts]) : piece))
      .filter(piece => piece !== '')
  )
}
