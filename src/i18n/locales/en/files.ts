/** The Files tab, the file picker of the product forms, and the customer approval asked for on that tab. */
export const files = {
  scope: {
    label: 'Show files of',
    product: 'This product',
    productFiles: 'Product files',
    productCaption: 'Files of this product',
    orderFiles: 'Order files',
    orderCaption: 'Files of the whole order',
  },
  table: {
    selected: 'Selected',
    select: 'Select {fileName}',
    path: 'Path',
    role: 'Role',
    displayName: 'Display name',
    editName: 'Edit name',
    editNameOf: 'Edit name: {fileName}',
    open: 'Open in file manager',
    removeLink: 'Remove link',
    remove: 'Remove: {fileName}',
  },
  link: {
    browseOrDrop: 'Click to browse, or drop files here',
    first: 'Click here or drop files to link them',
    more: 'Add files',
    done_one: '{count} file linked',
    done_other: '{count} files linked',
  },
  failed: {
    load: 'Files could not be loaded',
    add: 'The file could not be added.',
    save: 'The file could not be saved.',
    remove: 'The file could not be removed.',
    removeShown:
      'This file was shown to the customer in an approval round and stays with the order as its record.',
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
