export type FormattedArchiveSize = {
  size: number;
  sizeLabel: 'KB' | 'MB' | 'GB' | 'TB';
};

/**
 * Formats decimal byte sizes with whole-unit rounding and units from KB to TB.
 * To match PDC archives, values below 1,000 bytes (including zero) display as
 * 1 KB; invalid values display as 0 KB.
 */
export const formatArchiveSize = (value: string | number): FormattedArchiveSize => {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) {
    return { size: 0, sizeLabel: 'KB' };
  }

  const units: FormattedArchiveSize['sizeLabel'][] = ['KB', 'MB', 'GB', 'TB'];
  if (bytes < 1000) return { size: 1, sizeLabel: 'KB' };

  const unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1000)) - 1, units.length - 1);
  return {
    size: Number((bytes / 1000 ** (unitIndex + 1)).toFixed(0)),
    sizeLabel: units[unitIndex],
  };
};
