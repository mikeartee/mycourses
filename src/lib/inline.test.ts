import { describe, it, expect } from 'vitest';
import { splitInline } from './inline';

describe('splitInline', () => {
  it('returns plain text as one segment', () => {
    expect(splitInline('Just words')).toEqual([{ code: false, text: 'Just words' }]);
  });

  it('marks backtick-wrapped text as code', () => {
    expect(splitInline('What does `age = 36` do?')).toEqual([
      { code: false, text: 'What does ' },
      { code: true, text: 'age = 36' },
      { code: false, text: ' do?' },
    ]);
  });

  it('handles code at the start and end, and several code spans', () => {
    expect(splitInline('`a` and `b`')).toEqual([
      { code: true, text: 'a' },
      { code: false, text: ' and ' },
      { code: true, text: 'b' },
    ]);
  });

  it('shows text as written when a backtick is unmatched', () => {
    expect(splitInline('a ` b')).toEqual([{ code: false, text: 'a ` b' }]);
  });

  it('never turns angle brackets into markup', () => {
    expect(splitInline('`<b>x</b>`')).toEqual([{ code: true, text: '<b>x</b>' }]);
  });
});
