import { formatArchiveSize } from './formatArchiveSize';

describe('formatArchiveSize', () => {
  it.each([
    ['0', { size: 1, sizeLabel: 'KB' }],
    ['524', { size: 1, sizeLabel: 'KB' }],
    ['1200', { size: 1, sizeLabel: 'KB' }],
    ['22553', { size: 23, sizeLabel: 'KB' }],
    ['999999', { size: 1000, sizeLabel: 'KB' }],
    ['1000000', { size: 1, sizeLabel: 'MB' }],
    ['8000000', { size: 8, sizeLabel: 'MB' }],
    ['2400000000', { size: 2, sizeLabel: 'GB' }],
    ['2400000000000', { size: 2, sizeLabel: 'TB' }],
    ['invalid', { size: 0, sizeLabel: 'KB' }],
    ['-500', { size: 0, sizeLabel: 'KB' }],
  ])('formats %s bytes', (bytes, expected) => {
    expect(formatArchiveSize(bytes)).toEqual(expected);
  });
});
