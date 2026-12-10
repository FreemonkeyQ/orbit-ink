(() => {
 const paths={
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zm0 10 9-5m-9 5L3 7m9 5v10"/>',
 undo:'<path d="m8 4-5 5 5 5M4 9h9a7 7 0 0 1 0 14" transform="translate(0 -2)"/>',
 trash:'<path d="M3.5 6.5h17M9 6V3h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6"/>',
 nib:'<path d="m4 20 3-9L17 3l4 4-8 10zm0 0 6-6"/><circle cx="11.5" cy="12.5" r="1.3"/>',
 chevron:'<path d="m8 10 4 4 4-4"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',collapse:'<path d="M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3"/>',
 deck:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18m-12 0v10"/>',
 orbit:'<circle cx="12" cy="12" r="6"/><ellipse cx="12" cy="12" rx="11" ry="3.5" transform="rotate(-38 12 12)"/>',
 history:'<path d="M3 11a9 9 0 1 1 2 7m-2-14v7h7m2-4v6l4 2"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0 5 6m0-6-5 6"/>',
 volume:'<path d="M3 9h4l5-4v14l-5-4H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4.2 2.2c-1 .7-1.7 1.1-1.7 2.8m0 2h.02"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>', play:'<path d="m8 5 11 7-11 7z"/>',
 locator:'<circle cx="12" cy="12" r="6"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5"/>',
 rocket:'<path d="M9 15c0-5 5-11 12-12 0 8-6 13-11 13l-2-2m1-5H5l-3 4h6m7 2v4l-4 3v-6M6 17l-3 4"/><circle cx="16" cy="8" r="1.4"/>',
 speed:'<path d="M3 18a9 9 0 1 1 18 0zM12 15l5-6M6.5 12l1.5 1M11 7v2"/>',
 timer:'<circle cx="12" cy="14" r="8"/><path d="M12 10v5l3 1M9 2h6m-3 0v4m5 1 2-2"/>',
 flag:'<path d="M5 21V4c5-4 8 4 14 0v10c-6 4-9-4-14 0"/>',
 rank:'<path d="M3 20v-8h6v8zm6 0V5h6v15zm6 0v-9h6v9z"/>',
 ship:'<path d="m12 2 7 17-7-4-7 4zm0 3v10m-2 4-1 3m5-3 1 3"/>',
 pencil:'<path d="m3 21 2-7L16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L10 19zM14 5l5 5M5 14l5 5"/>',
 arrowUp:'<path d="m6 18 12-12M6 6h12v12"/>',arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
 route:'<circle cx="5" cy="17" r="2.5"/><circle cx="19" cy="5" r="2.5"/><path d="M5 14V9q0-4 4-4h7m3 3v7q0 3-3 3h-4"/>',
 drive:'<path d="M4 15 6 6h12l2 9v4H4zM4 15h16m-4 2h1"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>', bolt:'<path d="m14 2-11 12h8l-1 8 11-13h-8z"/>',
 star:'<path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3z"/>',check:'<path d="m4 12 5 5L20 6"/>',
 book:'<path d="M4 3h13q3 0 3 3v14H6q-2 0-2-2zm0 14q1-2 3-2h13"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>'
 };window.inkIcon=(name)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||'')+'</svg>';
 document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=window.inkIcon(el.dataset.i));
})();
