import { formatTimeFromBackend, formatTimeToBackend, getDaysSinceService, getLastServiceDate } from '../date_utils';

describe('formatTimeToBackend', () => {
  it.each([
    ['02:15 PM', '14:15'],
    ['12:00 PM', '12:00'],
    ['12:30 AM', '00:30'],
    ['09:05 AM', '09:05'],
    ['14:15', '14:15'],
    ['', ''],
  ])('%s -> %s', (input, expected) => {
    expect(formatTimeToBackend(input)).toBe(expected);
  });
});

describe('formatTimeFromBackend', () => {
  it.each([
    ['14:45:00', '02:45 PM'],
    ['00:10', '12:10 AM'],
    ['12:00', '12:00 PM'],
    ['09:30', '09:30 AM'],
    ['02:45 PM', '02:45 PM'],
  ])('%s -> %s', (input, expected) => {
    expect(formatTimeFromBackend(input)).toBe(expected);
  });

  it('round-trips with formatTimeToBackend', () => {
    expect(formatTimeFromBackend(formatTimeToBackend('07:20 PM'))).toBe('07:20 PM');
  });
});

describe('getDaysSinceService', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 5, 15, 10, 0, 0)); // 15 Jun 2026, local time
  });
  afterAll(() => jest.useRealTimers());

  it('counts whole days for DD/MM/YYYY dates', () => {
    expect(getDaysSinceService('05/06/2026')).toBe(10);
  });

  it('returns 0 for future dates', () => {
    expect(getDaysSinceService('20/06/2026')).toBe(0);
  });

  it('returns undefined for missing or invalid input', () => {
    expect(getDaysSinceService('N/A')).toBeUndefined();
    expect(getDaysSinceService('not a date')).toBeUndefined();
  });
});

describe('getLastServiceDate', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-06-15T10:00:00Z'));
  });
  afterAll(() => jest.useRealTimers());

  const bookings = [
    { vehicleId: 'v1', bookingDate: '2026-01-10', status: 'COMPLETED' },
    { vehicleId: 'v1', bookingDate: '2026-04-02', status: 'COMPLETED' },
    { vehicleId: 'v1', bookingDate: '2026-05-01', status: 'CANCELLED' },
    { vehicleId: 'v1', bookingDate: '2026-09-01', status: 'COMPLETED' }, // future
    { vehicleId: 'v2', bookingDate: '2026-06-01', status: 'COMPLETED' },
  ];

  it('picks the latest completed past booking for the vehicle', () => {
    expect(getLastServiceDate('v1', bookings)).toBe('2026-04-02');
  });

  it('falls back to the provided date when there is no completed booking', () => {
    expect(getLastServiceDate('v3', bookings, '2025-12-01')).toBe('2025-12-01');
  });

  it('returns N/A when nothing is known', () => {
    expect(getLastServiceDate('v3', bookings)).toBe('N/A');
  });
});
