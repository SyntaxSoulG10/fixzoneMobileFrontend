import { isServiceCenterOpen } from '../businessHours';

const at = (h: number, m = 0) => new Date(2026, 0, 5, h, m);

describe('isServiceCenterOpen', () => {
  it('handles 12-hour ranges', () => {
    expect(isServiceCenterOpen('08:00 AM - 05:00 PM', at(9))).toBe(true);
    expect(isServiceCenterOpen('08:00 AM - 05:00 PM', at(7, 59))).toBe(false);
  });

  it('treats closing time as exclusive', () => {
    expect(isServiceCenterOpen('08:00 AM - 05:00 PM', at(17))).toBe(false);
  });

  it('handles 24-hour ranges', () => {
    expect(isServiceCenterOpen('09:00 - 18:00', at(12))).toBe(true);
  });

  it('handles overnight ranges', () => {
    expect(isServiceCenterOpen('09:00 PM - 02:00 AM', at(23))).toBe(true);
    expect(isServiceCenterOpen('09:00 PM - 02:00 AM', at(1))).toBe(true);
    expect(isServiceCenterOpen('09:00 PM - 02:00 AM', at(12))).toBe(false);
  });

  it('returns null for missing or malformed input', () => {
    expect(isServiceCenterOpen(undefined)).toBeNull();
    expect(isServiceCenterOpen('always open')).toBeNull();
  });
});
