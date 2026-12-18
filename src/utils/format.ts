const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(value: number, showDecimals = false): string {
  const abs = Math.abs(value);
  const formatted = showDecimals
    ? inrDecimalFormatter.format(abs)
    : inrFormatter.format(Math.round(abs));
  return `${value < 0 ? '-' : ''}₹${formatted}`;
}

export function formatSignedINR(value: number): string {
  if (Math.abs(value) < 0.5) {
    return '₹0';
  }
  const sign = value > 0 ? '+' : '-';
  return `${sign}₹${inrFormatter.format(Math.round(Math.abs(value)))}`;
}

export function formatSignedPercent(value: number): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${Math.abs(value).toFixed(2)}%`;
}

export function formatPrice(value: number, currencySymbol = '₹'): string {
  return `${currencySymbol}${inrDecimalFormatter.format(value)}`;
}

export function formatVolume(volume: number): string {
  if (volume >= 10_000_000) {
    return `${(volume / 10_000_000).toFixed(2)} Cr`;
  }
  if (volume >= 100_000) {
    return `${(volume / 100_000).toFixed(2)} L`;
  }
  if (volume >= 1_000) {
    return `${(volume / 1_000).toFixed(1)}K`;
  }
  return `${Math.round(volume)}`;
}
