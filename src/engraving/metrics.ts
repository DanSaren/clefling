/** Engraving measurements, taken from Bravura's own metadata. Unit: SP = one staff space. */

export const SP = 10;
export const STEP = SP / 2;

export const STAFF_LINE = 0.13 * SP;
export const STEM = 0.12 * SP;
export const LEDGER = 0.16 * SP;
export const LEDGER_EXTENSION = 0.4 * SP;
export const BEAM = 0.5 * SP;
export const BEAM_GAP = 0.25 * SP;
export const THIN_BAR = 0.16 * SP;
export const THICK_BAR = 0.5 * SP;
export const BAR_GAP = 0.4 * SP;

/** Where a stem meets the notehead: right side going up, left side going down. */
export const STEM_ATTACH_X = 1.18 * SP;
export const STEM_ATTACH_Y = 0.168 * SP;
/** One octave is the standard length of a stem. */
export const STEM_LENGTH = 3.5 * SP;

export const HEAD_WIDTH = 1.18 * SP;
export const WHOLE_WIDTH = 1.688 * SP;

/** Distance between the two staves of a grand staff, line to line. */
export const GRAND_GAP = 9 * SP;
export const STAFF_HEIGHT = 4 * SP;
