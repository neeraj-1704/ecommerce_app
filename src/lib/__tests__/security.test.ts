import { describe, expect, it } from 'vitest';
import { sanitizeUserText } from '../security';

describe('sanitizeUserText', () => {
  it('strips HTML and script tags safely', () => {
    expect(sanitizeUserText('<b>Fresh!</b> <script>alert(1)</script>')).toBe('Fresh! alert(1)');
  });

  it('removes control characters and trims surrounding whitespace', () => {
    expect(sanitizeUserText('  Great\u0000 quality\u0007  ')).toBe('Great quality');
  });
});
