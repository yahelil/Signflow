// HTTP and offline video seeking use identical inclusive byte boundaries.
export function parseRange(range, size) {
  if (!range) return {start:0, end:size - 1};
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || !(match[1] || match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return start > end ? null : {start, end};
}
