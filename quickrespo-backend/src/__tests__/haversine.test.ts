import { haversineDistanceMeters } from '../utils/haversine';
import { getCategoryConfig, CATEGORIES } from '../utils/categoryMap';

describe('haversineDistanceMeters', () => {
  it('returns 0 for identical coordinates', () => {
    expect(haversineDistanceMeters(18.5204, 73.8567, 18.5204, 73.8567)).toBe(0);
  });

  it('computes approximate distance between two Pune landmarks', () => {
    // Shivajinagar to Deccan Gymkhana (~2.2 km)
    const meters = haversineDistanceMeters(18.5308, 73.8475, 18.5158, 73.8414);
    expect(meters).toBeGreaterThan(1500);
    expect(meters).toBeLessThan(2500);
  });
});

describe('categoryMap', () => {
  it('contains hospital as an emergency category', () => {
    const hospital = getCategoryConfig('hospital');
    expect(hospital).toBeDefined();
    expect(hospital?.isEmergency).toBe(true);
  });

  it('has unique category IDs', () => {
    const ids = CATEGORIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
