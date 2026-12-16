/** The Files tab, the file picker of the product forms, and the customer approval asked for on that tab. */
export const files = {
  link: {
    browseOrDrop: 'Click to browse, or drop files here',
    done_one: '{count} file linked',
    done_other: '{count} files linked',
  },
  failed: {
    load: 'Files could not be loaded',
    add: 'The file could not be added.',
  },
  desktopOnly: {
    link: 'Linking files requires the desktop app.',
    linkDropped: 'Linking dropped files requires the desktop app.',
    open: 'Opening files requires the desktop app.',
  },
  picker: {
    addArtwork: 'Add artwork',
    dropArtwork: 'Drop artwork here or click to browse',
    orderFiles: 'Order files',
    orderFilesCount: 'Order files ({count})',
    apply: 'Apply {fileName}',
    empty: 'No files are linked to this order yet.',
    emptyHint: 'Drop the artwork on the first tab to link it.',
  },
} as const
