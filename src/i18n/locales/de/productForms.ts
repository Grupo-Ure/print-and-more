import type { Translated } from '../../catalog'
import type { productForms as english } from '../en/productForms'

export const productForms = {
  invalid: {
    quantity: 'Ganze Zahl ≥ 1',
    millimetres: 'Ganze Zahl (mm) ≥ 1',
    stampDimension: 'Ganze Zahl > 0',
    widthOrHeight: 'Mindestens Breite oder Höhe angeben',
    foldPageCountMax: 'Max. 100',
    foldPageCountEven: 'Nur gerade Zahl (2–100)',
    brochurePageCountMax: 'Max. 152',
    brochurePageCountByFour: 'Seitenzahl muss durch 4 teilbar sein',
    brochureLandscape: 'Querformat nur bei Offset oder Offen möglich',
    bindingA3Orientation: 'A3 nur Querformat',
    bindingHeight: 'Höhe max. 300 mm (Bindungskante)',
    bindingCoverFormat: 'A4 Hochformat, 210×297 mm',
    rollupWidth: 'Breite 85 oder 100 cm wählen',
    installationDate: 'Gültiges Datum',
    stampModel: 'Bitte ein Stempelmodell wählen',
    padVariant: 'Farbvariante wählen',
    noGarment: 'Mindestens ein Textil hinzufügen',
    garmentQuantity: 'Jedes Textil braucht eine Menge von mindestens 1',
    garmentOrigin: 'Jedes Textil braucht eine Herkunft',
    garmentUndescribed: 'Textil beschreiben: Marke, Modell, Farbe und Größe',
    customerGarment: 'Kundenware braucht Textilart und Farbe',
    noDesign: 'Mindestens ein Motiv hinzufügen',
    designPlacement: 'Jedes Motiv braucht Position und Größe',
    designPlacementShared: 'Zwei Motive haben dieselbe Position',
    designType: 'Jedes Motiv muss eine Datei oder ein Text sein',
    designFile: 'Bitte die Datei für dieses Motiv wählen',
    designText: 'Ein Textmotiv braucht Text, Farbe und Schriftklasse',
  },
} satisfies Translated<typeof english>
