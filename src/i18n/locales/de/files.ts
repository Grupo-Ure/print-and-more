import type { Translated } from '../../catalog'
import type { files as english } from '../en/files'

export const files = {
  link: {
    browseOrDrop: 'Klicken zum Auswählen oder Dateien hier ablegen',
    done_one: '{count} Datei verknüpft',
    done_other: '{count} Dateien verknüpft',
  },
  failed: {
    load: 'Dateien konnten nicht geladen werden',
    add: 'Die Datei konnte nicht hinzugefügt werden.',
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
