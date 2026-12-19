/** The production sheet, the PDF printed per product. Its spec fields read as on the product's form (`productForms.field`). */
export const productionSheet = {
  unknownCustomer: 'Unknown',
  created: 'Created',
  /** In capitals, so it stands out on paper. */
  highPriority: 'HIGH',
  specification: 'Specification',
  field: 'Field',
  value: 'Value',
  widthMm: 'Width (mm)',
  heightMm: 'Height (mm)',
  pad: 'Pad',
  garmentType: 'Garment',
  suppliedBy: 'Supplied by',
  /** The values of the column "Supplied by". */
  byCustomer: 'Customer',
  byShop: 'Shop',
  pieces_one: '{count} piece',
  pieces_other: '{count} pieces',
  noGarments: 'No garment lines.',
  noDesigns: 'No designs.',
  page: 'Page {page} / {total}',
} as const
