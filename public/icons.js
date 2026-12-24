const shapes = {
  download:'M12 3v12m-5-5 5 5 5-5M4 15v3q0 2 2 2h12q2 0 2-2v-3',
  check:'m4 12 5 5L20 6',
  book:'M12 6C9 3.5 5 3.5 2 4.5v15c3-1 7-1 10 1.5 3-2.5 7-2.5 10-1.5v-15C19 3.5 15 3.5 12 6v15',
  history:'M3 11a9 9 0 1 1 1.7 6M3 5v6h6m3-4v5l3 2',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9.3 9a2.8 2.8 0 1 1 4.1 2.5Q12 12.3 12 14m0 3v.1',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.1',
  type:'M2 19 8 4l6 15M4 14h8m4-4q5-3 5 2v7m0-5q-6-1-6 2.5c0 3.5 4.5 3 6 .5',
  arrow:'M3 12h17m-7-7 7 7-7 7',
  x:'m6 6 12 12M6 18 18 6',
  layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  replay:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
  loop:'m14 2 3 3-3 3M3 11V9q0-4 4-4h10M10 22l-3-3 3-3m11-3v2q0 4-4 4H7',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6', left:'m15 6-6 6 6 6',
  play:'M6 4.7Q6 2.7 7.8 3.7L20 11Q21.5 12 20 13L7.8 20.3Q6 21.3 6 19.3Z',
  pause:'M5 4h5v16H5zM14 4h5v16h-5z',
  external:'M14 4h6v6m0-6L10 14m0-9H5q-1 0-1 1v13q0 1 1 1h13q1 0 1-1v-5'
};
export function icon(name) {
  const solid = ['play','pause'].includes(name);
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${solid?'currentColor':'none'}" stroke="currentColor" stroke-width="${solid?0:1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[name]}"/></svg>`;
}
