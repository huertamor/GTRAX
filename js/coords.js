// GTRAX — Pure ESM Unclassified Coordinate Conversion Helper (WGS84 DD / DMS / MGRS)
// Zero external dependencies.

const LAT_BANDS = 'CDEFGHJKLMNPQRSTUVWX';
const SET_ORIGIN_COLUMN = [1, 10, 19]; // A, J, S (1-indexed letters skipping I, O)
const SET_ORIGIN_ROW = [1, 6]; // A, F (repeating 20 letters A..V skipping I, O)
const COL_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // 24 letters (no I, O)
const ROW_LETTERS = 'ABCDEFGHJKLMNPQRSTUV'; // 20 letters (no I, O)

function degToDms(val, posHem, negHem) {
  const hem = val >= 0 ? posHem : negHem;
  const abs = Math.abs(val);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = (minFloat - min) * 60;
  return `${deg}°${String(min).padStart(2, '0')}'${sec.toFixed(1).padStart(4, '0')}"${hem}`;
}

export function toDMS(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '—';
  return `${degToDms(lat, 'N', 'S')}, ${degToDms(lon, 'E', 'W')}`;
}

export function toMGRS(lat, lon, precision = 4) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -80 || lat > 84) return 'OUT OF UPS/UTM';
  const a = 6378137.0;
  const eccSq = 0.00669437999014;
  const k0 = 0.9996;
  const latRad = (lat * Math.PI) / 180;
  const lonRad = (lon * Math.PI) / 180;

  let zone = Math.floor((lon + 180) / 6) + 1;
  // Special zones for Norway / Svalbard
  if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) zone = 32;
  if (lat >= 72 && lat < 84) {
    if (lon >= 0 && lon < 9) zone = 31;
    else if (lon >= 9 && lon < 21) zone = 33;
    else if (lon >= 21 && lon < 33) zone = 35;
    else if (lon >= 33 && lon < 42) zone = 37;
  }

  const lonOrigin = ((zone - 1) * 6 - 180 + 3) * (Math.PI / 180);
  const eccPrimeSq = eccSq / (1 - eccSq);
  const N = a / Math.sqrt(1 - eccSq * Math.sin(latRad) * Math.sin(latRad));
  const T = Math.tan(latRad) * Math.tan(latRad);
  const C = eccPrimeSq * Math.cos(latRad) * Math.cos(latRad);
  const A = Math.cos(latRad) * (lonRad - lonOrigin);

  const M = a * (
    (1 - eccSq / 4 - (3 * eccSq * eccSq) / 64 - (5 * Math.pow(eccSq, 3)) / 256) * latRad -
    ((3 * eccSq) / 8 + (3 * eccSq * eccSq) / 32 + (45 * Math.pow(eccSq, 3)) / 1024) * Math.sin(2 * latRad) +
    ((15 * eccSq * eccSq) / 256 + (45 * Math.pow(eccSq, 3)) / 1024) * Math.sin(4 * latRad) -
    ((35 * Math.pow(eccSq, 3)) / 3072) * Math.sin(6 * latRad)
  );

  let easting = k0 * N * (
    A +
    ((1 - T + C) * Math.pow(A, 3)) / 6 +
    ((5 - 18 * T + T * T + 72 * C - 58 * eccPrimeSq) * Math.pow(A, 5)) / 120
  ) + 500000.0;

  let northing = k0 * (
    M + N * Math.tan(latRad) * (
      (A * A) / 2 +
      ((5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4)) / 24 +
      ((61 - 58 * T + T * T + 600 * C - 330 * eccPrimeSq) * Math.pow(A, 6)) / 720
    )
  );
  if (lat < 0) northing += 10000000.0;

  const bandIdx = Math.min(LAT_BANDS.length - 1, Math.max(0, Math.floor((lat + 80) / 8)));
  const band = LAT_BANDS[bandIdx];

  const setNum = ((zone - 1) % 6) + 1;
  const colIdx100k = Math.floor(easting / 100000);
  const colOffset = (setNum - 1) % 3;
  const colLetterIdx = (SET_ORIGIN_COLUMN[colOffset] - 1 + colIdx100k - 1 + 24) % 24;
  const colLetter = COL_LETTERS[colLetterIdx];

  const rowOffset = (setNum - 1) % 2;
  const rowIdx100k = Math.floor(northing / 100000) % 20;
  const rowLetterIdx = (SET_ORIGIN_ROW[rowOffset] - 1 + rowIdx100k) % 20;
  const rowLetter = ROW_LETTERS[rowLetterIdx];

  const p = Math.max(1, Math.min(5, precision));
  const scale = Math.pow(10, 5 - p);
  const eStr = String(Math.floor((easting % 100000) / scale)).padStart(p, '0');
  const nStr = String(Math.floor((northing % 100000) / scale)).padStart(p, '0');
  return `${zone}${band} ${colLetter}${rowLetter} ${eStr} ${nStr}`;
}

export function formatCoordBlock(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { dd: '—', dms: '—', mgrs: '—' };
  }
  return {
    dd: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
    dms: toDMS(lat, lon),
    mgrs: toMGRS(lat, lon, 4),
  };
}
