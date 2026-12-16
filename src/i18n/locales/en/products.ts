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
  settings: {
    intro: "These settings override the order's settings for this product only.",
    separateDeadline: 'Separate deadline',
    separateDelivery: 'Separate delivery type',
    separatePriority: 'Separate priority',
    failed: 'Save failed',
  },
} as const
