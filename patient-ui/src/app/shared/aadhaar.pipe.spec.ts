import { AadhaarPipe } from './aadhaar.pipe';

describe('AadhaarPipe', () => {
  const pipe = new AadhaarPipe();

  it('masks all but the last 4 digits by default', () => {
    expect(pipe.transform('234567890123')).toBe('XXXX XXXX 0123');
  });

  it('groups digits when revealed', () => {
    expect(pipe.transform('234567890123', true)).toBe('2345 6789 0123');
  });

  it('handles empty and malformed values safely', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform('123')).toBe('XXXX XXXX XXXX');
  });
});
