/** The product list, the product being added, and the product's header, banner, Basic info and Settings tabs. */
export const products = {
  title: 'Products',
  empty: 'No products yet.',
  list: {
    timeLogged: 'Time logged on this product',
  },
  new: {
    add: 'Add product',
    heading: 'New product',
    ofType: 'New {type}',
    text: 'Fill the product in and press Add product. It gets its number once saved.',
  },
  unknownType: 'Unknown product type “{type}” — this build has no form for it.',
  header: {
    assignedTo: 'Assigned to',
    assignHint: 'Assign this product',
    assigneeFailed: 'Assignee could not be changed',
    moreActions: 'More product actions',
    downloadPdf: 'Download PDF',
    pdfFailed: 'PDF could not be generated',
    tabs: 'Product sections',
    basicInfo: 'Basic info',
  },
  release: {
    title: 'Release this product to production?',
    stockNotice: 'Stock deductions are booked automatically on release.',
    confirm: 'Release',
    outOfStock: 'Not enough stock — the product was not released to production',
    moreOptions: 'More release options',
  },
  forceRelease: {
    menu: 'Force release to Production…',
    title: 'Force release to production?',
    text: 'The product moves to production even though its requirements are not fulfilled. The override is recorded in the order history with your name and reason.',
    reason: 'Reason for the emergency release',
    submit: 'Force Release to Production',
  },
  done: {
    title: 'Mark product as done?',
    finishesOrder: 'This is the last open product — the order will be marked as finished.',
    confirm: 'Mark done',
  },
  statusFailed: 'Status could not be updated',
  delete: {
    title: 'Permanently delete this product?',
    confirm: 'Delete product',
    failed: 'Product could not be deleted',
  },
  cancel: {
    title: 'Cancel this product?',
    withdrawsRequest: '{product} — its approval request is withdrawn first.',
    withdrawsMailedRequest:
      '{product} — its approval request is withdrawn first, and the customer is mailed that the link no longer works.',
    confirm: 'Cancel product',
    withdrawFailed: 'The approval request could not be withdrawn — the product was not cancelled',
    failed: 'Product could not be cancelled',
  },
  banner: {
    done: 'This product is done and can no longer be modified.',
    inProduction: 'This product is in production and cannot be modified.',
    awaitingApproval:
      "Waiting for the customer's approval — the product is locked until they answer. Withdraw the request on the Files tab to change it.",
    changesRequested:
      'Round {round}: the customer asked for changes. Send a new round from the Files tab, or an admin forces the release.',
    approvalExpired:
      'Round {round}: the customer did not answer before the link expired. Send a new round from the Files tab, or an admin forces the release.',
    approvalWithdrawn:
      'Round {round} was withdrawn. Send a new round from the Files tab, or an admin forces the release.',
    outOfStock: 'This product cannot be released to production — not enough stock for: {items}.',
  },
  settings: {
    intro: "These settings override the order's settings for this product only.",
    separateDeadline: 'Separate deadline',
    separateDelivery: 'Separate delivery type',
    separatePriority: 'Separate priority',
    failed: 'Save failed',
  },
} as const
