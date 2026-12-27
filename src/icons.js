const paths = {
  code: 'm7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2.2 5.3L21 21',
  bookmark: 'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z',
  github:
    'M9 21v-3q-1-2 0-3c-5 0-7-5-4-9q-1-1 0-3l4 2q3-1 6 0l4-2q1 2 0 4c3 4 1 8-4 8q1 1 1 3v3M9 19C3 20 6 16 2 16',
  external: 'M6 18 18 6M7 6h11v11',
  filter:
    'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  sort: 'M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4',
  chevron: 'm9 6 6 6-6 6',
  back: 'M21 12H3m8-8-8 8 8 8',
  link: 'M8 10 5 13a4.25 4.25 0 0 0 6 6l3-3m2-2 3-3a4.25 4.25 0 0 0-6-6l-3 3m-1 7 6-6',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  shrink: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  rotate: 'M8 6c-9 2-9 10 1 12m6 0c10-2 10-10 0-12m3-2-4 2 3 3M6 20l4-2-3-3',
  bones: 'M14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM4 8l8 3 8-3m-8 3v4m-4 6 4-6 4 6',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  home: 'M3 9a9 9 0 1 1 .5 7M3 4v6h6',
  pause: 'M9 6v12m6-12v12',
  play: 'M7 5v14l12-7Z',
  prev: 'M5 5v14M19 6v12L9 12Z',
  next: 'M19 5v14M5 6v12l10-6Z',
  loop: 'M3 11V9q0-3 3-3h14m-3-3 3 3-3 3m4 4v2q0 3-3 3H4m3 3-3-3 3-3',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.4',
  download: 'M4 15v4q0 1 1 1h14q1 0 1-1v-4M12 3v12m-5-5 5 5 5-5',
  close: 'M5 5 19 19M19 5 5 19',
  copy: 'M9 8h11v13H9zM5 16H4V3h11v1',
  check: 'm4 12 5 5L20 6',
  box: 'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10',
  camera: 'M3 6h12v12H3zm12 4 6-3v10l-6-3',
  clip: 'M5 4h14v16H5zM9 4v16M15 4v16M5 9h4m-4 6h4m6-6h4m-4 6h4',
};
export function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${['play', 'prev', 'next'].includes(name) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${name === 'pause' ? 4 : 1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
