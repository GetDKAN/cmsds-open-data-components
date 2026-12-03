export const formatArchiveSize = (value: string | number): string => {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB'];
  let unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1000)), units.length - 1);
  let amount = bytes / 1000 ** unitIndex;

  if (unitIndex > 0 && amount >= 999.95 && unitIndex < units.length - 1) {
    unitIndex += 1;
    amount = bytes / 1000 ** unitIndex;
  }

  const formattedAmount = unitIndex > 0 && amount < 10
    ? Number(amount.toFixed(1))
    : Math.round(amount);
  return `${formattedAmount} ${units[unitIndex]}`;
};
