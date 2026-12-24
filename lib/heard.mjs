// Reads one spoken answer to "are you open today?" without a model. Anything unclear stays unsure, never a guess.
export function heard(answer) {
  const s = ` ${String(answer ?? '').toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
  if (!s.trim()) return 'unsure';
  if (/ (not sure|don't know|maybe|might|call back|hold on|one moment|who is this) /.test(s)) return 'unsure';
  const closed = / (closed|not open|aren't open|isn't open|won't be open|we're off|not today|closing for the day) /.test(s) || /^ (no|nope|nah) /.test(s);
  const open = / (we're open|we are open|open (till|until|to|from|all|at|today|now|as usual|24)|yes|yeah|yep|yup|sure are|we are) /.test(s) && !/ (not|aren't|isn't|won't be) open /.test(s);
  if (closed && open) return / closed (till|until|today) /.test(s) && !/ (yes|yeah|yep|yup) /.test(s) ? 'closed' : 'unsure';
  return closed ? 'closed' : open ? 'open' : 'unsure';
}
