import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cameraName,
  dmsToDecimal,
  flattenTags,
  formatExifDate,
  formatExposureTime,
  formatFNumber,
  formatFocalLength,
  formatTagValue,
  gpsFromTags,
  mapLinks,
  summarize,
  toDms,
} from "./exif";

test("exposure times read like a camera display", () => {
  assert.equal(formatExposureTime(0.004), "1/250 s");
  assert.equal(formatExposureTime(1 / 8000), "1/8000 s");
  assert.equal(formatExposureTime(0.5), "1/2 s");
  assert.equal(formatExposureTime(0.3), "0.3 s");
  assert.equal(formatExposureTime(2), "2 s");
  assert.equal(formatExposureTime(0), "—");
});

test("aperture and focal length", () => {
  assert.equal(formatFNumber(2.8), "f/2.8");
  assert.equal(formatFNumber(4), "f/4");
  assert.equal(formatFocalLength(50), "50 mm");
  assert.equal(formatFocalLength(4.25, 26), "4.3 mm (26 mm full-frame equivalent)");
  assert.equal(formatFocalLength(50, 50), "50 mm");
});

test("GPS degrees, minutes and seconds", () => {
  assert.ok(Math.abs((dmsToDecimal([37, 46, 29.64], "N") ?? 0) - 37.7749) < 1e-4);
  assert.ok(Math.abs((dmsToDecimal([122, 25, 9.84], "W") ?? 0) + 122.4194) < 1e-4);
  assert.equal(dmsToDecimal("x"), null);
  assert.equal(toDms(37.7749, "lat"), "37°46′29.6″ N");
  assert.equal(toDms(-122.4194, "lon"), "122°25′9.8″ W");
  assert.equal(toDms(-33.999999, "lat"), "34°0′0.0″ S");
});

test("GPS block uses exifr's decimal values or the raw tags", () => {
  assert.deepEqual(gpsFromTags({ latitude: 48.8584, longitude: 2.2945, GPSAltitude: 35, GPSAltitudeRef: 0 }), { lat: 48.8584, lon: 2.2945, altitude: 35 });
  const raw = gpsFromTags({ GPSLatitude: [10, 30, 0], GPSLatitudeRef: "S", GPSLongitude: [20, 0, 0], GPSLongitudeRef: "E", GPSAltitude: 12, GPSAltitudeRef: 1 });
  assert.deepEqual(raw, { lat: -10.5, lon: 20, altitude: -12 });
  assert.equal(gpsFromTags({ latitude: 0, longitude: 0 }), null);
  assert.equal(gpsFromTags({}), null);
  assert.match(mapLinks({ lat: 48.8584, lon: 2.2945, altitude: null }).osm, /mlat=48\.858400&mlon=2\.294500/);
});

test("dates come out as yyyy-mm-dd hh:mm:ss", () => {
  assert.equal(formatExifDate(new Date(2023, 7, 14, 17, 3, 22)), "2023-08-14 17:03:22");
  assert.equal(formatExifDate("2023:08:14 17:03:22"), "2023-08-14 17:03:22");
  assert.equal(formatExifDate("2023:08:14"), "2023-08-14");
  assert.equal(formatExifDate(42), null);
});

test("camera names drop a repeated maker", () => {
  assert.equal(cameraName("Canon", "Canon EOS R5"), "Canon EOS R5");
  assert.equal(cameraName("NIKON CORPORATION", "NIKON D750"), "NIKON D750");
  assert.equal(cameraName("Apple", "iPhone 15 Pro"), "Apple iPhone 15 Pro");
  assert.equal(cameraName(undefined, "X100V"), "X100V");
  assert.equal(cameraName(undefined, undefined), null);
});

test("summary pulls the key photo facts", () => {
  const s = summarize({
    Make: "FUJIFILM",
    Model: "X-T4",
    ExposureTime: 0.002,
    FNumber: 5.6,
    ISO: 160,
    FocalLength: 23,
    FocalLengthIn35mmFormat: 35,
    LensModel: "XF23mmF1.4 R",
    DateTimeOriginal: new Date(2024, 0, 2, 9, 5, 0),
    XResolution: 72,
    YResolution: 72,
    ResolutionUnit: "inches",
    ColorSpace: 1,
    latitude: 51.5,
    longitude: -0.12,
  });
  assert.equal(s.camera, "FUJIFILM X-T4");
  assert.equal(s.exposure, "1/500 s");
  assert.equal(s.aperture, "f/5.6");
  assert.equal(s.iso, "ISO 160");
  assert.equal(s.focalLength, "23 mm (35 mm full-frame equivalent)");
  assert.equal(s.lens, "XF23mmF1.4 R");
  assert.equal(s.taken, "2024-01-02 09:05:00");
  assert.equal(s.dpi, "72 × 72 dpi");
  assert.equal(s.colorSpace, "sRGB");
  assert.deepEqual(s.gps, { lat: 51.5, lon: -0.12, altitude: null });
  assert.equal(summarize({ XResolution: 118, YResolution: 118, ResolutionUnit: "cm" }).dpi, "300 × 300 dpi");
});

test("tag values of every shape become readable text", () => {
  assert.equal(formatTagValue(new Uint8Array(12)), "(binary data, 12 bytes)");
  assert.equal(formatTagValue([1, 2, 3]), "1, 2, 3");
  assert.equal(formatTagValue(1 / 3), "0.333333");
  assert.equal(formatTagValue("abc\0\0"), "abc");
  assert.equal(formatTagValue(true), "Yes");
  assert.equal(formatTagValue("x".repeat(10), 4), "xxxx…");
  assert.deepEqual(flattenTags({ a: 1, b: { c: "x", d: { e: [1] } } }), { a: 1, "b.c": "x", "b.d.e": [1] });
});
