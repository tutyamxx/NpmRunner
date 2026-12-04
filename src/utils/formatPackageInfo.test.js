import { formatCompactNumber, formatShortDate } from './formatPackageInfo';

describe('🏖️ formatPackageInfo', () => {
    it.each([
        [999, '999'],
        [12345, '12.3K'],
        [12345678, '12.3M']
    ])('formatCompactNumber(%i) returns %s', (value, expected) => {
        expect(formatCompactNumber(value)).toBe(expected);
    });

    it('formatShortDate formats in UTC', () => {
        expect(formatShortDate('2026-09-22T23:40:41.971Z')).toBe('Sep 22, 2026');
    });
});
