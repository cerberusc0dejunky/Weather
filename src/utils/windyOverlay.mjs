/**
 * @param {'radar' | 'wind'} mode
 * @returns {'rain' | 'wind'}
 */
export function getWindyOverlayForMapMode(mode) {
  return mode === 'radar' ? 'rain' : 'wind';
}
