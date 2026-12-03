import { formatArchiveSize } from './formatArchiveSize';

describe('formatArchiveSize', () => {
  it.each([
    ['0', '0 B'],
    ['524', '524 B'],
    ['1200', '1.2 KB'],
    ['22553', '23 KB'],
    ['999999', '1 MB'],
    ['8000000', '8 MB'],
    ['2400000000', '2.4 GB'],
  ])('formats %s bytes as %s', (bytes, expected) => {
    expect(formatArchiveSize(bytes)).toBe(expected);
  });
});
