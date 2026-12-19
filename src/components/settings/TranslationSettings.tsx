import { useMemo, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import { ADJUSTABLE_AREAS, ADJUSTABLE_TEXTS, placeholdersOf, type CatalogText } from '../../i18n/overrides'
import { useWording } from '../../i18n/useWording'
import {
  useRemoveTranslationOverride,
  useSaveTranslationOverride,
  useTextDescriptions,
  useTranslationOverrides,
} from '../../queries/translationOverrideQueries'
import { describeFailure } from '../../lib/failureMessage'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { TEST_IDS } from '@e2e/support/testIds'

const IDS = TEST_IDS.settings.translations
const DIALOG_IDS = IDS.dialog

/** The area filter's value while no area is picked. */
const ALL_AREAS = 'ALL'

/** How many matches the list shows: the section is for looking a text up, not for reading the catalog through. */
const SHOWN_LIMIT = 100

/** One text as the section lists it: the catalog's, with the German the app shows now and where it appears. */
type ListedText = CatalogText & {
  /** The German the app ships with; `german` is the override while there is one. */
  shipped: string
  isChanged: boolean
  where: string
}

/**
 * Settings → Translations: every text of the app whose German the shop may
 * change — its English, its German and where it appears — found by a search
 * over all three and narrowed by area. A row's dialog changes the German
 * (`translation_overrides`) or puts it back to the wording the app shipped
 * with. The list is built from the bundled catalogs; the descriptions of
 * where a text appears are their own file per language, loaded here.
 */
export function TranslationSettings() {
  const { t, language } = useWording()
  const overrides = useTranslationOverrides()
  const descriptions = useTextDescriptions(language)
  const [search, setSearch] = useState('')
  const [area, setArea] = useState<string>(ALL_AREAS)
  const [changedOnly, setChangedOnly] = useState(false)
  const [editingKey, setEditingKey] = useState<string | null>(null)

  const texts = useMemo<ListedText[]>(() => {
    const germanByKey = new Map((overrides.data ?? []).map(row => [row.key, row.german]))
    return ADJUSTABLE_TEXTS.map(text => {
      const changed = germanByKey.get(text.key)
      return {
        ...text,
        shipped: text.german,
        german: changed ?? text.german,
        isChanged: changed !== undefined,
        where: descriptions.data?.[text.key] ?? '',
      }
    })
  }, [overrides.data, descriptions.data])

  const matches = useMemo(() => {
    const query = search.trim().toLowerCase()
    return texts.filter(text => {
      if (area !== ALL_AREAS && text.area !== area) return false
      if (changedOnly && !text.isChanged) return false
      if (!query) return true
      return (
        text.english.toLowerCase().includes(query) ||
        text.german.toLowerCase().includes(query) ||
        text.where.toLowerCase().includes(query)
      )
    })
  }, [texts, search, area, changedOnly])

  const shown = matches.slice(0, SHOWN_LIMIT)
  const editing = editingKey === null ? null : (texts.find(text => text.key === editingKey) ?? null)

  return (
    <>
      <h1>{t('settings.translations.title')}</h1>

      <section data-testid={IDS.root} className="rounded-md border border-neutral-200">
        <div className="border-b border-neutral-200 px-4 py-3">
          <h2 className="font-semibold">{t('settings.translations.texts')}</h2>
          <p className="text-xs text-neutral-500 desktop:text-sm">{t('settings.translations.text')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 px-4 py-3">
          <Input
            data-testid={IDS.search}
            className="min-w-56 flex-1"
            value={search}
            placeholder={t('settings.translations.search')}
            aria-label={t('settings.translations.search')}
            onChange={event => setSearch(event.target.value)}
          />
          <Select value={area} onValueChange={setArea}>
            <SelectTrigger
              className="w-52"
              data-testid={IDS.area}
              data-value={area}
              aria-label={t('settings.translations.filterArea')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_AREAS}>{t('settings.translations.allAreas')}</SelectItem>
              {ADJUSTABLE_AREAS.map(name => (
                <SelectItem key={name} value={name}>
                  {t(`settings.translations.area.${name}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Checkbox
              id="translation-settings-changed-only"
              data-testid={IDS.changedOnly}
              checked={changedOnly}
              onCheckedChange={checked => setChangedOnly(checked === true)}
            />
            <Label htmlFor="translation-settings-changed-only">{t('settings.translations.changedOnly')}</Label>
          </div>
        </div>

        {overrides.isError && (
          <p className="border-b border-neutral-200 px-4 py-2 text-sm text-destructive">
            {describeFailure(overrides.error, t('settings.translations.notLoaded'))}
          </p>
        )}

        <p data-testid={IDS.count} data-count={matches.length} className="px-4 py-2 text-xs text-neutral-500">
          {t('settings.translations.matches', { count: matches.length })}
          {matches.length > shown.length && ` · ${t('settings.translations.capped', { shown: shown.length })}`}
        </p>

        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[28%] pl-4">{t('settings.translations.english')}</TableHead>
              <TableHead className="w-[32%]">{t('settings.translations.german')}</TableHead>
              <TableHead>{t('settings.translations.where')}</TableHead>
              <TableHead className="w-24 pr-4" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.length === 0 && (
              <TableRow data-testid={IDS.empty}>
                <TableCell colSpan={4} className="pl-4 text-neutral-500">
                  {overrides.isLoading ? t('shared.loading') : t('settings.translations.empty')}
                </TableCell>
              </TableRow>
            )}
            {shown.map(text => (
              <TableRow key={text.key} data-testid={IDS.row} data-key={text.key} data-changed={text.isChanged}>
                <TableCell className="pl-4 align-top whitespace-normal">{text.english}</TableCell>
                <TableCell className="align-top whitespace-normal">
                  <span data-testid={IDS.rowGerman}>{text.german}</span>
                  {text.isChanged && (
                    <Badge variant="secondary" className="ml-2 align-middle">
                      {t('settings.translations.changed')}
                    </Badge>
                  )}
                </TableCell>
                <TableCell data-testid={IDS.rowWhere} className="align-top whitespace-normal text-neutral-500">
                  {text.where}
                </TableCell>
                <TableCell className="pr-4 text-right align-top">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid={IDS.rowChange}
                    disabled={overrides.isLoading || overrides.isError}
                    onClick={() => setEditingKey(text.key)}
                  >
                    {t('settings.translations.change')}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {editing && <TranslationDialog key={editing.key} text={editing} onClose={() => setEditingKey(null)} />}
    </>
  )
}

/** Changes one text's German, or puts it back; refuses a wording that loses or adds a placeholder. */
function TranslationDialog({ text, onClose }: { text: ListedText; onClose: () => void }) {
  const { t } = useWording()
  const saveOverride = useSaveTranslationOverride()
  const removeOverride = useRemoveTranslationOverride()
  const [german, setGerman] = useState(text.german)
  const [error, setError] = useState('')
  const busy = saveOverride.isPending || removeOverride.isPending

  const putBack = async () => {
    setError('')
    try {
      await removeOverride.mutateAsync(text.key)
      onClose()
    } catch {
      setError(t('settings.translations.dialog.notPutBack'))
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const wording = german.trim()
    if (!wording) {
      setError(t('settings.translations.dialog.blank'))
      return
    }
    const expected = placeholdersOf(text.english)
    if (placeholdersOf(wording).join() !== expected.join()) {
      setError(
        expected.length > 0
          ? t('settings.translations.dialog.placeholders', { placeholders: expected.map(name => `{${name}}`).join(' ') })
          : t('settings.translations.dialog.noPlaceholders'),
      )
      return
    }
    // The shipped wording typed in again is no change: the text goes back to the catalog's.
    if (wording === text.shipped) {
      if (text.isChanged) await putBack()
      else onClose()
      return
    }

    setError('')
    try {
      await saveOverride.mutateAsync({ key: text.key, german: wording })
      onClose()
    } catch {
      setError(t('settings.translations.dialog.notSaved'))
    }
  }

  return (
    <Dialog open onOpenChange={open => !open && !busy && onClose()}>
      <DialogContent data-testid={DIALOG_IDS.root} data-key={text.key} className="desktop:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('settings.translations.dialog.title')}</DialogTitle>
          <DialogDescription>{t('settings.translations.dialog.text')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <ReadOnlyText label={t('settings.translations.english')}>{text.english}</ReadOnlyText>
          {text.where && <ReadOnlyText label={t('settings.translations.where')}>{text.where}</ReadOnlyText>}
          {text.isChanged && (
            <ReadOnlyText label={t('settings.translations.dialog.shipped')}>{text.shipped}</ReadOnlyText>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="translation-dialog-german">{t('settings.translations.german')}</Label>
            <Textarea
              id="translation-dialog-german"
              data-testid={DIALOG_IDS.german}
              rows={3}
              className="max-h-[40vh]"
              value={german}
              onChange={event => setGerman(event.target.value)}
            />
          </div>

          {error && (
            <div
              data-testid={DIALOG_IDS.error}
              className="flex items-start gap-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              {error}
            </div>
          )}

          <DialogFooter>
            {text.isChanged && (
              <Button
                type="button"
                variant="outline"
                className="mr-auto"
                data-testid={DIALOG_IDS.putBack}
                disabled={busy}
                onClick={() => void putBack()}
              >
                {t('settings.translations.dialog.putBack')}
              </Button>
            )}
            <Button type="button" variant="outline" data-testid={DIALOG_IDS.cancel} disabled={busy} onClick={onClose}>
              {t('shared.action.cancel')}
            </Button>
            <Button type="submit" data-testid={DIALOG_IDS.submit} disabled={busy}>
              {t(busy ? 'shared.action.saving' : 'shared.action.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ReadOnlyText({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-neutral-500">{label}</span>
      <p className="whitespace-pre-line">{children}</p>
    </div>
  )
}
