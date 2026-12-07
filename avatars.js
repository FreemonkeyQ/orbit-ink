// 100 deterministic pilot avatars: 10 space glyphs x 10 palettes. Index 0..99 always maps to
// the same image, so a stored index is enough to render it anywhere. Colours come from the
// game's own tokens (style.css :root and solar-bodies.js); no binary assets are involved.
(function () {
  'use strict';

  const PALETTES = [
    { bg: '#0A0E16', fg: '#F3F5F8', ac: '#FFA369' },
    { bg: '#101722', fg: '#C4E0FA', ac: '#80DFB1' },
    { bg: '#16202D', fg: '#FFDBAD', ac: '#FFA369' },
    { bg: '#182431', fg: '#F3F5F8', ac: '#91DBCE' },
    { bg: '#0D121C', fg: '#D5A1CA', ac: '#FFB17A' },
    { bg: '#131A25', fg: '#A1ADBC', ac: '#FFA369' },
    { bg: '#1B2634', fg: '#F3F5F8', ac: '#D5A1CA' },
    { bg: '#0A0E16', fg: '#80DFB1', ac: '#F3F5F8' },
    { bg: '#101722', fg: '#FFA369', ac: '#C4E0FA' },
    { bg: '#1E2A39', fg: '#FFDBAD', ac: '#80DFB1' },
  ];

  const GLYPHS = [
    // planet with ring
    p => `<circle cx="50" cy="50" r="19" fill="${p.fg}"/><ellipse cx="50" cy="50" rx="35" ry="9" fill="none" stroke="${p.ac}" stroke-width="3.5" transform="rotate(-18 50 50)"/>`,
    // four-point star
    p => `<path d="M50 13 L57 43 L87 50 L57 57 L50 87 L43 57 L13 50 L43 43 Z" fill="${p.fg}"/><circle cx="50" cy="50" r="6" fill="${p.ac}"/>`,
    // spiral galaxy
    p => `<path d="M50 50 m0 -25 a25 25 0 0 1 25 25" fill="none" stroke="${p.fg}" stroke-width="5.5" stroke-linecap="round"/><path d="M50 50 m0 25 a25 25 0 0 1 -25 -25" fill="none" stroke="${p.fg}" stroke-width="5.5" stroke-linecap="round"/><path d="M50 50 m-14 0 a14 14 0 0 1 14 -14" fill="none" stroke="${p.ac}" stroke-width="4.5" stroke-linecap="round"/><path d="M50 50 m14 0 a14 14 0 0 1 -14 14" fill="none" stroke="${p.ac}" stroke-width="4.5" stroke-linecap="round"/><circle cx="50" cy="50" r="6.5" fill="${p.fg}"/>`,
    // comet
    p => `<path d="M34 68 L80 20 L48 78 Z" fill="${p.ac}" opacity=".62"/><circle cx="36" cy="64" r="14" fill="${p.fg}"/>`,
    // crescent moon
    p => `<circle cx="45" cy="50" r="25" fill="${p.fg}"/><circle cx="58" cy="43" r="21" fill="${p.bg}"/>`,
    // ship, nose to the right
    p => `<path d="M18 50 L72 25 L61 50 L72 75 Z" fill="${p.fg}"/><path d="M61 50 L72 25 L72 75 Z" fill="${p.ac}" opacity=".72"/>`,
    // orbit
    p => `<circle cx="50" cy="50" r="31" fill="none" stroke="${p.fg}" stroke-width="3" opacity=".5"/><circle cx="50" cy="50" r="11" fill="${p.fg}"/><circle cx="71.9" cy="28.1" r="6.5" fill="${p.ac}"/>`,
    // nebula
    p => `<circle cx="39" cy="43" r="20" fill="${p.fg}" opacity=".34"/><circle cx="61" cy="52" r="22" fill="${p.ac}" opacity=".42"/><circle cx="47" cy="63" r="16" fill="${p.fg}" opacity=".3"/>`,
    // constellation
    p => `<path d="M26 34 L46 44 L58 27 L75 46 L62 69 L40 67 Z" fill="none" stroke="${p.fg}" stroke-width="2.5" opacity=".55"/><circle cx="26" cy="34" r="5" fill="${p.fg}"/><circle cx="46" cy="44" r="4" fill="${p.fg}"/><circle cx="58" cy="27" r="5.5" fill="${p.ac}"/><circle cx="75" cy="46" r="4" fill="${p.fg}"/><circle cx="62" cy="69" r="5" fill="${p.fg}"/><circle cx="40" cy="67" r="4" fill="${p.fg}"/>`,
    // asteroid
    p => `<path d="M50 21 L73 31 L81 54 L67 77 L42 79 L21 62 L25 37 Z" fill="${p.fg}"/><circle cx="43" cy="45" r="5.5" fill="${p.bg}" opacity=".5"/><circle cx="61" cy="61" r="4.5" fill="${p.bg}" opacity=".5"/>`,
  ];

  const COUNT = PALETTES.length * GLYPHS.length;

  function svg(index) {
    const i = ((Math.floor(Number(index) || 0) % COUNT) + COUNT) % COUNT;
    const p = PALETTES[Math.floor(i / GLYPHS.length) % PALETTES.length];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-hidden="true">' +
      `<circle cx="50" cy="50" r="50" fill="${p.bg}"/>` + GLYPHS[i % GLYPHS.length](p) + '</svg>';
  }

  window.OrbitAvatars = { count: COUNT, svg };
}());
