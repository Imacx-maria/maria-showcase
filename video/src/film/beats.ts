// The film runs at 100 beats per minute: 18 frames to a beat, 72 to a bar, at 30 fps.
// Every chapter lasts a whole number of bars and its cuts land on beats or half beats,
// so the picture and the score share one grid.
export const BEAT = 18;
export const BAR = 4 * BEAT;
/** A chapter keeps rendering its held final state this many frames past its length, while the next one wipes in over it. */
export const TAIL = 14;
