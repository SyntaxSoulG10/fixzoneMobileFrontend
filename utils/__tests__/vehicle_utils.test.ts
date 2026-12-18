import {
  checkVehiclePackageCompatibility,
  formatLicenseNumber,
  formatVehicleModel,
  normalizeVehicleType,
  validateLicenseNumber,
  validateVehicleModel,
} from '../vehicle_utils';

describe('formatLicenseNumber', () => {
  it('uppercases and strips unsupported characters', () => {
    expect(formatLicenseNumber('cab-1234')).toBe('CAB-1234');
    expect(formatLicenseNumber('ab#12$34')).toBe('AB1234');
  });

  it('caps the length at 10 characters', () => {
    expect(formatLicenseNumber('ABCDEFGHIJKLMN')).toBe('ABCDEFGHIJ');
  });

  it('returns an empty string for empty input', () => {
    expect(formatLicenseNumber('')).toBe('');
  });
});

describe('validateLicenseNumber', () => {
  it('accepts a normal Sri Lankan plate', () => {
    expect(validateLicenseNumber('CAB-1234')).toBeNull();
    expect(validateLicenseNumber('WP 12-3456')).toBeNull();
  });

  it('requires a value', () => {
    expect(validateLicenseNumber('   ')).toBe('Vehicle plate number is required');
  });

  it('enforces the minimum length', () => {
    expect(validateLicenseNumber('A1')).toMatch(/at least 4/);
  });

  it('rejects lowercase or special characters', () => {
    expect(validateLicenseNumber('cab-1234')).toMatch(/Only English letters/);
  });

  it('needs at least two digits', () => {
    expect(validateLicenseNumber('ABCD-1')).toBe('Enter a valid vehicle plate number');
  });
});

describe('vehicle model helpers', () => {
  it('formatVehicleModel strips special characters', () => {
    expect(formatVehicleModel('Civic! Type-R')).toBe('Civic Type-R');
  });

  it('validateVehicleModel requires a value', () => {
    expect(validateVehicleModel('')).toBe('Vehicle model is required');
    expect(validateVehicleModel('Corolla 2018')).toBeNull();
  });
});

describe('normalizeVehicleType', () => {
  it.each([
    [undefined, 'ALL'],
    ['Car', 'CAR'],
    ['Sedan', 'CAR'],
    ['Motorcycle / Bike', 'BIKE'],
    ['Van / Minivan', 'VAN'],
    ['Lorry / Truck', 'TRUCK'],
    ['All Types', 'ALL'],
  ])('%s -> %s', (input, expected) => {
    expect(normalizeVehicleType(input)).toBe(expected);
  });
});

describe('checkVehiclePackageCompatibility', () => {
  const car = { vehicleType: 'Car', brand: 'Toyota' };

  it('is compatible with universal packages', () => {
    expect(
      checkVehiclePackageCompatibility(car, { vehicleType: 'All', vehicleBrand: 'All Brands (Universal)' }).isCompatible
    ).toBe(true);
  });

  it('flags a type mismatch', () => {
    const result = checkVehiclePackageCompatibility(car, { vehicleType: 'Bike', vehicleBrand: 'Toyota' });
    expect(result).toMatchObject({ isCompatible: false, typeMatch: false, brandMatch: true });
  });

  it('flags a brand mismatch', () => {
    const result = checkVehiclePackageCompatibility(car, { vehicleType: 'Car', vehicleBrand: 'Honda' });
    expect(result).toMatchObject({ isCompatible: false, typeMatch: true, brandMatch: false });
    expect(result.reason).toContain('Honda');
  });
});
