/** Drawings for the examples a visitor can choose (sports, movies, music, games). Same 80 x 80 box as course.art. */
JB.module('course.artLikes', (JB) => {
  const art = JB.require('course.art');
  const awning = (c) => [0, 1, 2, 3, 4].map((i) => '<path class="' + (i % 2 ? 'paper' : c) + '" d="M' + (8 + i * 12.8) + ' 30h12.8v9a6.4 5 0 0 1-12.8 0z"/>').join('');
  const shop = (c, sign) => '<rect class="paper" x="12" y="36" width="56" height="40" rx="3"/><rect class="deep" x="48" y="52" width="13" height="24" rx="2"/><rect class="deep" x="18" y="51" width="24" height="16" rx="2"/>' + awning(c) + sign;
  const disc = (x, y, r) => '<circle class="hair" cx="' + x + '" cy="' + y + '" r="' + r + '"/><circle class="gold" cx="' + x + '" cy="' + y + '" r="' + r * 0.36 + '"/>';
  const tv = (x, y, w, h, c) => '<rect class="paper" x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/><path class="' + c + '" d="M' + (x - 4) + ' ' + (y + h / 2 - 5) + 'l9 5-9 5z"/><path class="line" d="M' + (x - 6) + ' 76h12M' + x + ' ' + (y + h) + 'V76"/>';
  const amp = (x, y, w) => '<rect class="blue" x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + (76 - y) + '" rx="3"/><circle class="paper" cx="' + x + '" cy="' + (y + 9) + '" r="4"/><circle class="paper" cx="' + x + '" cy="' + (76 - w * 0.55) + '" r="' + w * 0.36 + '"/>';
  art.add({
    friend: art.person(40, 'pink', 0.95),
    doctor: art.person(40, 'paper', 0.98) + '<path class="pink" d="M37 53h6v5h5v6h-5v5h-6v-5h-5v-6h5z"/>',
    board: '<rect class="blue" x="15" y="16" width="50" height="60" rx="6"/><rect class="paper" x="21" y="26" width="38" height="44" rx="2"/><rect class="gold" x="29" y="10" width="22" height="13" rx="4"/><path class="line" d="M28 38h24M28 48h24M28 58h15"/>',
    stadium: '<path class="line" d="M13 40V14M67 40V14"/><rect class="gold" x="6" y="8" width="14" height="9" rx="2"/><rect class="gold" x="60" y="8" width="14" height="9" rx="2"/><path class="paper" d="M4 40c0-14 72-14 72 0l-6 36H10z"/><ellipse class="blue" cx="40" cy="41" rx="28" ry="7"/><path class="line" d="M22 54v16M40 56v18M58 54v16"/>',
    pitch: '<path class="blue" d="M16 40h48l12 36H4z"/><path class="line" d="M40 40v36M10 58h60"/><path class="line" d="M28 40V20h24v20M28 28h24M36 20v20M44 20v20"/>',
    cinema: '<rect class="paper" x="10" y="26" width="60" height="50" rx="3"/><path class="pink" d="M5 30h70v13H5z"/><path class="line" d="M13 36.500h54"/><rect class="deep" x="31" y="52" width="18" height="24" rx="2"/><path class="line" d="M40 52v24"/><path class="gold" d="M40 4l3.500 7 7.500 1-5.500 5.300 1.300 7.500L40 21.200l-6.800 3.600 1.300-7.500L29 12l7.500-1z"/>',
    hall: '<rect class="deep" x="8" y="14" width="64" height="62" rx="4"/><path class="pink" d="M8 18a4 4 0 0 1 4-4h56a4 4 0 0 1 4 4v7c-10 7-22 2-32 2s-22 5-32-2z"/><path class="pink" d="M8 24h10c2 18-2 32-10 40zM72 24H62c-2 18 2 32 10 40z"/><path class="paper" d="M8 64h64v12H8z"/><circle class="gold" cx="40" cy="38" r="5"/><path class="line" d="M40 43v21M34 64h12"/>',
    arcade: shop('blue', '<rect class="gold" x="22" y="10" width="36" height="17" rx="8.500"/><path class="line" d="M32 14.500v8M28 18.500h8"/><circle class="pink" cx="49" cy="18.500" r="2.500"/>'),
    records: shop('pink', disc(40, 17, 12)),
    sportshop: shop('blue', '<path class="gold" d="M28 10l7-4c2 4 8 4 10 0l7 4 4 8-7 3v7H31v-7l-7-3z"/>'),
    screen: '<path class="line" d="M28 76h24M40 62v14"/><rect class="paper" x="7" y="16" width="66" height="46" rx="5"/><rect class="blue" x="14" y="23" width="52" height="32" rx="2"/><path class="gold" d="M34 30l15 9-15 9z"/>',
    screens: tv(15, 44, 24, 20, 'pink') + tv(65, 44, 24, 20, 'pink') + tv(40, 26, 30, 26, 'blue'),
    amps: amp(14, 42, 22) + amp(66, 42, 22) + amp(40, 24, 26),
    crate: disc(29, 36, 17) + disc(50, 33, 17) + '<rect class="gold" x="9" y="42" width="62" height="34" rx="3"/><path class="line" d="M9 53h62M9 65h62M32 47h16"/>',
    backpack: '<path class="line" d="M29 18c0-14 22-14 22 0"/><path class="pink" d="M15 38c0-32 50-32 50 0v33a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5z"/><rect class="paper" x="23" y="46" width="34" height="23" rx="4"/><path class="line" d="M23 55h34M40 52v7"/><path class="line" d="M26 32h28"/>',
    chest: '<path class="gold" d="M10 44c0-26 60-26 60 0z"/><rect class="gold" x="10" y="44" width="60" height="32" rx="3"/><path class="line" d="M10 44h60M22 27v49M58 27v49"/><rect class="paper" x="33" y="39" width="14" height="14" rx="3"/><path class="line" d="M40 45v3"/>',
    village: '<rect class="paper" x="5" y="50" width="28" height="26" rx="2"/><path class="pink" d="M19 32l18 18H1z"/><rect class="deep" x="15" y="60" width="9" height="16"/><rect class="paper" x="47" y="50" width="28" height="26" rx="2"/><path class="pink" d="M61 32l18 18H43z"/><rect class="deep" x="57" y="60" width="9" height="16"/><rect class="paper" x="31" y="28" width="18" height="48" rx="2"/><path class="blue" d="M40 6l13 22H27z"/><rect class="gold" x="37" y="37" width="6" height="8"/>',
    disk: '<path class="blue" d="M12 18a5 5 0 0 1 5-5h38l13 13v45a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5z"/><rect class="paper" x="24" y="13" width="26" height="19" rx="2"/><rect class="deep" x="40" y="16" width="6" height="12"/><rect class="paper" x="21" y="44" width="38" height="32" rx="2"/><path class="line" d="M28 54h24M28 63h16"/>',
  });
  return art;
});
