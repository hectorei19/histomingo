/* Histomingo image credits: the licence link and credit line for the Wikimedia Commons images
   (Monuments photos, Portraits, Impostor faces). Used by those games and by credits/index.html. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // Address of the licence text for the licence names used in the data files (lic), or '' when none is needed.
  function licenceUrl(lic) {
    const l = String(lic || '').replace(/\s*\(.*\)\s*$/, '').trim();
    let m = l.match(/^CC (BY(?:-SA)?) (\d\.\d)(?: ([a-z]{2}))?$/i);
    if (m) return 'https://creativecommons.org/licenses/' + m[1].toLowerCase() + '/' + m[2] + '/' + (m[3] ? m[3].toLowerCase() + '/' : '') + 'deed.en';
    if (/^CC0\b/i.test(l)) return 'https://creativecommons.org/publicdomain/zero/1.0/deed.en';
    m = l.match(/^GFDL (1\.\d)$/i); if (m) return 'https://www.gnu.org/licenses/old-licenses/fdl-' + m[1] + '.html';
    if (/^FAL\b/i.test(l)) return 'https://artlibre.org/licence/lal/en/';
    if (/^OGL v1/i.test(l)) return 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/1/';
    if (/^KOGL Type 1/i.test(l)) return 'https://www.kogl.or.kr/info/licenseType1.do';
    if (/^GODL-India/i.test(l)) return 'https://www.data.gov.in/Godl';
    return '';
  }
  const link = (href, text) => href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);
  // Author · licence (linked) · Wikimedia Commons (linked) · what was changed.
  function creditParts(m, changes) {
    return (m.by ? esc(m.by) + ' · ' : '') + link(licenceUrl(m.lic), m.lic) + ' · ' + link(m.src, 'Wikimedia Commons') + (changes ? ' · ' + esc(changes) : '');
  }
  window.HistoCredits = { esc, licenceUrl, creditParts,
    CHANGES: { photo: 'cropped, black and white until named', portrait: 'cropped, black and white until named', face: 'cropped to the face' } };
})();
