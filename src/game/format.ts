/** Rupees grouped the way most of the world reads them: ₹150,000. */
export const rupees = (amount: number): string => `${amount < 0 ? '−' : ''}₹${Math.round(Math.abs(amount)).toLocaleString('en-US')}`;

/** A pixel of road is about a metre. */
export function distance(px: number): string {
  return px < 950 ? Math.max(10, Math.round(px / 10) * 10) + ' m' : (px / 1000).toFixed(1) + ' km';
}
