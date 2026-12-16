import type { Translated } from '../../catalog'
import type { files as english } from '../en/files'

export const files = {
  scope: {
    label: 'Dateien anzeigen von',
    product: 'Dieses Produkt',
    productFiles: 'Produktdateien',
    productCaption: 'Dateien dieses Produkts',
    orderFiles: 'Auftragsdateien',
    orderCaption: 'Dateien des gesamten Auftrags',
  },
  table: {
    selected: 'Ausgewählt',
    select: '{fileName} auswählen',
    path: 'Pfad',
    role: 'Rolle',
    displayName: 'Anzeigename',
    editName: 'Namen bearbeiten',
    editNameOf: 'Namen bearbeiten: {fileName}',
    open: 'Im Dateimanager öffnen',
    removeLink: 'Verknüpfung entfernen',
    remove: 'Entfernen: {fileName}',
  },
  link: {
    browseOrDrop: 'Klicken zum Auswählen oder Dateien hier ablegen',
    first: 'Hier klicken oder Dateien ablegen, um sie zu verknüpfen',
    more: 'Dateien hinzufügen',
    done_one: '{count} Datei verknüpft',
    done_other: '{count} Dateien verknüpft',
  },
  failed: {
    load: 'Dateien konnten nicht geladen werden',
    add: 'Die Datei konnte nicht hinzugefügt werden.',
    save: 'Die Datei konnte nicht gespeichert werden.',
    remove: 'Die Datei konnte nicht entfernt werden.',
    removeShown: 'Diese Datei wurde dem Kunden in einer Freigaberunde gezeigt und bleibt als Nachweis beim Auftrag.',
  },
  desktopOnly: {
    link: 'Zum Verknüpfen von Dateien wird die Desktop-App benötigt.',
    linkDropped: 'Zum Verknüpfen abgelegter Dateien wird die Desktop-App benötigt.',
    open: 'Zum Öffnen von Dateien wird die Desktop-App benötigt.',
  },
  picker: {
    addArtwork: 'Druckdaten hinzufügen',
    dropArtwork: 'Druckdaten hier ablegen oder klicken zum Auswählen',
    orderFiles: 'Auftragsdateien',
    orderFilesCount: 'Auftragsdateien ({count})',
    apply: '{fileName} übernehmen',
    empty: 'Mit diesem Auftrag sind noch keine Dateien verknüpft.',
    emptyHint: 'Legen Sie die Druckdaten im ersten Tab ab, um sie zu verknüpfen.',
  },
} satisfies Translated<typeof english>
