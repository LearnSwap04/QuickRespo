import { DistancePipe } from './distance.pipe';

describe('DistancePipe', () => {
  const pipe = new DistancePipe();

  it('formats distances under 1 km in meters', () => {
    expect(pipe.transform(450)).toBe('450 m');
  });

  it('formats distances 1 km and above in km', () => {
    expect(pipe.transform(2450)).toBe('2.5 km');
  });

  it('handles nullish values', () => {
    expect(pipe.transform(null)).toBe('—');
  });
});
