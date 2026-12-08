export function formatPrice(val: number | string): string {
  const num = typeof val === 'number' ? val : parseFloat(val);
  if (Number.isNaN(num)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(num);
}
