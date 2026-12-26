/**
 * A BUSY BODY TO JUDGE A BOARD BY: about what a turn 7 looks like, laid out with the game's own means (a
 * scenario's placed infections and the lesson's written arrivals), with every organ whole.
 */
export const BUSY_PLACED = [
  { dz: 'Influenza', step: 1 },
  { dz: 'Cholera', step: 2 },
  { dz: 'Tetanus', step: 3 },
  { dz: 'Dengue', step: 2 },
  { dz: 'Strep throat', step: 4 },
  { dz: 'Tuberculosis', step: 5 },
] as const;

export const BUSY_WRITTEN: readonly (readonly string[])[] = [
  ['Pneumonia'],
  ['Malaria'],
  ['Measles'],
];
