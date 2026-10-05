/** Pure helpers that turn raw EXIF values (as returned by exifr) into readable text. No DOM access. */

export type Tags = Record<string, unknown>;

const num = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (Array.isArray(v) && typeof v[0] === "number" && Number.isFinite(v[0])) return v[0];
  return null;
};
const text = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.replace(/\0+$/, "").trim() : null);

/** 0.004 -> "1/250 s", 0.5 -> "1/2 s", 2 -> "2 s", 1.3 -> "1.3 s". */
export function formatExposureTime(sec: number): string {
  if (!(sec > 0)) return "—";
  if (sec >= 1) return `${Math.round(sec * 10) / 10} s`;
  const denom = 1 / sec;
  // Values like 0.3 s read better as decimals than as "1/3.33".
  if (Math.abs(denom - Math.round(denom)) > 0.05 && denom < 4) return `${Math.round(sec * 10) / 10} s`;
  return `1/${Math.round(denom)} s`;
}

/** 2.8 -> "f/2.8", 4 -> "f/4". */
export function formatFNumber(f: number): string {
  if (!(f > 0)) return "—";
  return `f/${Math.round(f * 10) / 10}`;
}

/** 50 -> "50 mm", with the 35 mm equivalent when it differs. */
export function formatFocalLength(mm: number, eq35?: number | null): string {
  if (!(mm > 0)) return "—";
  const base = `${Math.round(mm * 10) / 10} mm`;
  if (eq35 && eq35 > 0 && Math.round(eq35) !== Math.round(mm)) return `${base} (${Math.round(eq35)} mm full-frame equivalent)`;
  return base;
}

/** Degrees, minutes, seconds [d, m, s] plus a hemisphere letter -> signed decimal degrees. */
export function dmsToDecimal(dms: unknown, ref?: unknown): number | null {
  let deg: number | null = null;
  if (Array.isArray(dms) && dms.length >= 1 && dms.every((x) => typeof x === "number" && Number.isFinite(x))) {
    const [d, m = 0, s = 0] = dms as number[];
    deg = d + m / 60 + s / 3600;
  } else if (typeof dms === "number" && Number.isFinite(dms)) {
    deg = dms;
  }
  if (deg === null) return null;
  const r = typeof ref === "string" ? ref.trim().toUpperCase() : "";
  return r === "S" || r === "W" ? -Math.abs(deg) : deg;
}

/** 37.7749, "lat" -> 37°46′29.6″ N. */
export function toDms(value: number, axis: "lat" | "lon"): string {
  const hemi = axis === "lat" ? (value >= 0 ? "N" : "S") : value >= 0 ? "E" : "W";
  const abs = Math.abs(value);
  let d = Math.floor(abs);
  let m = Math.floor((abs - d) * 60);
  let s = Math.round(((abs - d) * 60 - m) * 60 * 10) / 10;
  if (s >= 60) {
    s = 0;
    m += 1;
  }
  if (m >= 60) {
    m = 0;
    d += 1;
  }
  return `${d}°${m}′${s.toFixed(1)}″ ${hemi}`;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** EXIF date (Date object or "2023:08:14 17:03:22" string) -> "2023-08-14 17:03:22". */
export function formatExifDate(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())} ${pad(v.getHours())}:${pad(v.getMinutes())}:${pad(v.getSeconds())}`;
  }
  const s = text(v);
  if (!s) return null;
  const m = /^(\d{4})[:-](\d{2})[:-](\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
  if (!m) return s;
  return `${m[1]}-${m[2]}-${m[3]}${m[4] ? ` ${m[4]}:${m[5]}:${m[6] ?? "00"}` : ""}`;
}

/** "Canon" + "Canon EOS R5" -> "Canon EOS R5"; "NIKON CORPORATION" + "NIKON D750" -> "NIKON D750". */
export function cameraName(make: unknown, model: unknown): string | null {
  const mk = text(make);
  const md = text(model);
  if (!mk && !md) return null;
  if (!mk) return md;
  if (!md) return mk;
  const first = mk.split(/\s+/)[0].toLowerCase();
  return md.toLowerCase().startsWith(first) ? md : `${mk} ${md}`;
}

export interface GpsInfo {
  lat: number;
  lon: number;
  altitude: number | null;
}

/** Location from a GPS tag block (exifr adds latitude/longitude; falls back to the raw DMS tags). */
export function gpsFromTags(t: Tags): GpsInfo | null {
  const lat = typeof t.latitude === "number" && Number.isFinite(t.latitude) ? t.latitude : dmsToDecimal(t.GPSLatitude, t.GPSLatitudeRef);
  const lon = typeof t.longitude === "number" && Number.isFinite(t.longitude) ? t.longitude : dmsToDecimal(t.GPSLongitude, t.GPSLongitudeRef);
  if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  // 0,0 is what some apps write when location is unknown.
  if (lat === 0 && lon === 0) return null;
  let altitude = num(t.GPSAltitude);
  const ref = num(t.GPSAltitudeRef);
  if (altitude !== null && ref === 1) altitude = -altitude;
  return { lat, lon, altitude };
}

export function mapLinks(g: GpsInfo): { osm: string; google: string } {
  const lat = g.lat.toFixed(6);
  const lon = g.lon.toFixed(6);
  return {
    osm: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`,
    google: `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`,
  };
}

export interface PhotoSummary {
  camera: string | null;
  lens: string | null;
  exposure: string | null;
  aperture: string | null;
  iso: string | null;
  focalLength: string | null;
  taken: string | null;
  software: string | null;
  author: string | null;
  copyright: string | null;
  flash: string | null;
  orientation: string | null;
  colorSpace: string | null;
  /** ICC color profile description, e.g. "Display P3". */
  profile: string | null;
  dpi: string | null;
  gps: GpsInfo | null;
}

/** Key photo facts from merged EXIF/XMP tags (keys as translated by exifr). */
export function summarize(t: Tags): PhotoSummary {
  const exposure = num(t.ExposureTime);
  const fnum = num(t.FNumber);
  const iso = num(t.ISO) ?? num(t.ISOSpeedRatings) ?? num(t.PhotographicSensitivity);
  const focal = num(t.FocalLength);
  const lensModel = text(t.LensModel) ?? text(t.Lens);
  const lensMake = text(t.LensMake);
  const lens = lensModel ? (lensMake && !lensModel.toLowerCase().startsWith(lensMake.split(/\s+/)[0].toLowerCase()) ? `${lensMake} ${lensModel}` : lensModel) : null;
  const xr = num(t.XResolution);
  const yr = num(t.YResolution) ?? xr;
  const unitRaw = t.ResolutionUnit;
  const unit = typeof unitRaw === "string" ? unitRaw.toLowerCase() : num(unitRaw) === 3 ? "cm" : num(unitRaw) === 1 ? "none" : "inches";
  const perCm = /cm|centimet/.test(unit);
  const noUnit = /none/.test(unit);
  const dpi =
    xr === null || yr === null
      ? null
      : noUnit
        ? `${Math.round(xr)} × ${Math.round(yr)} (no unit)`
        : `${Math.round(perCm ? xr * 2.54 : xr)} × ${Math.round(perCm ? yr * 2.54 : yr)} dpi`;
  return {
    camera: cameraName(t.Make, t.Model),
    lens,
    exposure: exposure !== null ? formatExposureTime(exposure) : null,
    aperture: fnum !== null ? formatFNumber(fnum) : null,
    iso: iso !== null ? `ISO ${Math.round(iso)}` : null,
    focalLength: focal !== null ? formatFocalLength(focal, num(t.FocalLengthIn35mmFormat)) : null,
    taken: formatExifDate(t.DateTimeOriginal) ?? formatExifDate(t.CreateDate) ?? formatExifDate(t.DateCreated) ?? formatExifDate(t.ModifyDate),
    software: text(t.Software) ?? text(t.CreatorTool),
    author: text(t.Artist) ?? text(t.creator) ?? text(t.Creator) ?? text(t["By-line"]),
    copyright: text(t.Copyright) ?? text(t.rights) ?? text(t.CopyrightNotice),
    flash: text(t.Flash),
    orientation: typeof t.Orientation === "string" ? t.Orientation : null,
    colorSpace: typeof t.ColorSpace === "string" ? t.ColorSpace : num(t.ColorSpace) === 1 ? "sRGB" : num(t.ColorSpace) === 65535 ? "Uncalibrated" : null,
    profile: text(t.ProfileDescription) ?? text(t.ICCProfileName),
    dpi,
    gps: gpsFromTags(t),
  };
}

/** Readable text for any tag value: arrays, dates, binary blobs and nested objects. */
export function formatTagValue(v: unknown, max = 300): string {
  if (v === null || v === undefined) return "—";
  if (v instanceof Date) return formatExifDate(v) ?? String(v);
  if (v instanceof Uint8Array || v instanceof ArrayBuffer || v instanceof DataView) {
    const n = v instanceof Uint8Array ? v.length : v.byteLength;
    return `(binary data, ${n.toLocaleString("en-US")} bytes)`;
  }
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
  if (typeof v === "string") {
    const s = v.replace(/\0+$/, "");
    return s.length > max ? `${s.slice(0, max)}…` : s;
  }
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) {
    if (v.length > 16 && v.every((x) => typeof x === "number")) return `(${v.length} numbers)`;
    return v.map((x) => formatTagValue(x, max)).join(", ");
  }
  if (typeof v === "object") {
    const json = JSON.stringify(v, (_k, x: unknown) => (x instanceof Uint8Array ? `(${x.length} bytes)` : x));
    return json.length > max ? `${json.slice(0, max)}…` : json;
  }
  return String(v);
}

/** Flatten nested tag objects (XMP) into "parent.child" keys with primitive or array values. */
export function flattenTags(t: Tags, prefix = "", out: Tags = {}): Tags {
  for (const [k, v] of Object.entries(t)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof Uint8Array) && !(v instanceof ArrayBuffer) && !(v instanceof DataView)) {
      flattenTags(v as Tags, key, out);
    } else {
      out[key] = v;
    }
  }
  return out;
}
