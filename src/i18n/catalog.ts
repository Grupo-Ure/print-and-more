/**
 * The shape a German file must have to match its English one: the same keys,
 * each with a text. `satisfies Translated<typeof …>` is what makes a text
 * without its German, or a German without its text, fail to compile.
 */
export type Translated<English> = {
  [Key in keyof English]: English[Key] extends string ? string : Translated<English[Key]>
}
