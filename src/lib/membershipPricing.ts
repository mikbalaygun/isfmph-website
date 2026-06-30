export function formatMembershipFeeValue(
  currency: string,
  fee: number,
): string {
  const normalizedCurrency = currency.trim().toUpperCase()

  if (!normalizedCurrency) {
    return String(fee)
  }

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: normalizedCurrency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(fee)
  } catch {
    return `${normalizedCurrency} ${fee}`
  }
}
