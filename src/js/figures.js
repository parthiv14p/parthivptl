/**
 * The two pictures of Parthiv that stand in the studio (portrait.js).
 * form: which way every point looks; depth: how near it is; shade: his soft shadow, with 400 pixels of room round it.
 * lens: middle and radius of both glasses. badge: middle, size and turn of the place for the visitor's drawing.
 */
const at = (name) => ({ depth: `/images/${name}-depth.webp`, form: `/images/${name}-form.webp`, shade: `/images/${name}-shade.webp` });

/** Drawn, in the middle of a jump: the hero. The drawing is sewn on his bag. */
export const LEAP = {
  ...at('parthiv-leap'),
  w: 1024,
  h: 1536,
  lens: [[0.4912, 0.1878, 0.0259, 0.0152], [0.5705, 0.1969, 0.0288, 0.016]],
  badge: [0.2575, 0.492, 0.05, 0.3],
  turn: [0.034, 0.014],
  far: 1.5, // how far from the wall he is
  middle: [0.53, 0.42], // of his body
};
/** The photo: the last screen. */
export const PHOTO = {
  ...at('parthiv-hero'),
  w: 1140,
  h: 1024,
  lens: [[0.3936, 0.3345, 0.0412, 0.0398], [0.5142, 0.3338, 0.0424, 0.0402]],
  badge: [0.692, 0.853, 0.088, 0.175],
  turn: [0.03, 0.018],
  far: 1,
  middle: [0.5, 0.4],
};
