/**
 * Land for the dotted map and the globe: Natural Earth 1:110m (public domain) rasterised to a 360 x 180 bitmap
 * (one cell per degree, north first, longitude -180 to 180), stored as run lengths. About 2.4 KB of text.
 * Plus the map projections both components share. No runtime fetch.
 */

const W = 360;
const H = 180;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
/** Alternating runs (sea first), each a base-32 varint of ALPHABET characters; bit 5 means "more digits follow". */
const RUNS =
  "9nCMtJCBVPZjJZEnBCJ0IHGNDzBjBCBDWEpBGnFVIvBeICEkCHzEDFFBDDEBNC1BgBHxCFoEDEBQBGKJyBhBEEBwCClEEICHDCFCKJxB2CEgBLjEHBDFDCCBGBFWnBtCGbYXIlDCWGBBZlBsCDbY-DIJCEEBFCDCCBDWjBrCDYgBBFEEND8CGBJBDDFBCEJDBWhBqCENEIwBKGjBB3BEBOFDBDDQBBRhBqCEMEBCB1BDBCCBNwBKlBLHEDUOdCBvBHkBGB2ClBYEPDODEBEFEFKNCBbqBPbEDGB-CCICBM1BGDHBDGCFGHQYsBWOCDKCFBtDMsCBGECCJKVvBbDCCZCuDBDGBCvCJMJSwBUCGDcBrDBHExCBBLGDCKNRJaKDKFsEGBIBDpCCEEDBIOLTHaKDLCtEKCJmCFCCBJHOKyBLC9EQpCICEBHDRHxBMD8EBBPoCQGXGwBMEoECDCJWRC0BQIYDwBNElEHJbICCKtBRJDClCNHCB5DCEFDoBDQtBPKBE6BCJDCGH1DSDoBCBDSpBQP4BEMBBFFBB0DRGlBCasBLP4BDLDBEF1DSHiBCduBIS2BEKCBDHzDTHhBBhBxBCXwBDCDKBGDB1DTFiCBDvBDXvBDDDHmEBBNEoCuBDXvBCDGCpEBBNCqCwBBWBBzBFDpEBBOBqCBBiCCCzBCEsEBC5CCB5BDCECBB0BuECC9C2BBDGGwBxECB9CBB5BJBBByBuEDB9C7BBBCB6BhBBDDMD1CEC8C_B8BOBQDCCLF0CjD4BCC_BNDOJJD2CGB9C2B-BDDJDECMMID0CGE7C1B-BMIDEKOGFuCJE8C1B-BLKEDJEFEIFsCqDyBhCKHCFDBFCBCVDkCBHLC-CyBhCJICGBDDDXEiCDBCDMC_CwBiCJVDDWFgCHDMBgDvBjCIOCGCEXEhCBCEDJDhDuBmCBGKLBGCBCC1CFDHFiDtBmCBDNZ0CHCEIjDrBmCRa0CGBEDBCpDnBnCTY2CJEtDlBnCYGCM2CJCvDCBhBnCaEHDBE3CIBxDBCgBnCdBlD8DBCRECGCnCqBBPCoC8DBBQNCmCtBBNDnC7DDBOODjCuBDNEkC-DBDMPCBBgCwBCOH_BgEBCMQBhCyBCNBBH8BhEBDKzCyBCODDK0BCBjEJyC0BDUJxBDBlEIOBBD_B0BDVKVBXFBmEISC8B2BCULRFQBCvEJHDKC7B1BDTOOGOhDByBJFEOD2B1BERPMJMDCxEJCFOGBByB2BDQQLKMDB1ENoC3BDNSKLNNCrELnC4BEKUJMOMCxEJjC5BDJWGSLLCyEJiC6BCGZGSLLC0EGjC7BBEcFSLNC1EEiC8BgBFSCCHPB1ECLB4B7BGCZETBDGNBCB0EDHEBFCBBBuB7BBGZESBFDMB8ECCBDEBKvBhCZDBBRBGBMBGB2EECSvB_BbBCBRCXBBB5EBCTuB_BeCRBWBBD8ETvB8BfCSCOCGB9EZrBKFsBzBDNDkFZsBBNqBwBCDCLFkFa9BlByBCCCKEkFc9BkB0BCCCHHjFd7BkB2BDBBFJKB3Ee7BiB4BEGJCEEB3Ef6BhB6BEFJOByEkB2BhB7BDGHCDJDxEkBBB1Bf8BFEHCDLBCEsEpByBd-BEICDBBBEBDBCKoErBxBcgCDQBNJmEuBvBbhCCQBLBDICBBC_DuBvBbjCDZBDKHB8DtBwBakCGZJLB6DsBwBarCBCCBBBBDBNDDClErBxBbvCBEBWCLC4DqBxBbuDBkEoBzBa8CBJBsEnBzBcIBxCGFBtElB0BcIBwCGGCsElBzBdHCsCCBHGDsEkBzBcHDqCMGDuEiBzBcEGqCODFVBLBtDgBzBaGFpCSBFgBBvDe0BYIFpCYwEe1BWJFoCavEe1BWJFlCfPB9Dd3BVIFjCiBQB8Dc4BWHFiCkBsEZ7BVJEiClBqEY-BUJDiCnBpEX_BSMBkCnBoEWgCSwCoBoEWgCSxCnBoEWhCQzCnBnEVjCO0CmBnEWjCO0CmBnEVlCM2ClBoETmCL3CKISoETnCJ4CJLCBNpEOBDpCC_CDQBBOoEQjGMXBxDQlGKYBvDRlGKZBvDOqGBBCcDtDLsHDtDMtHCtDJyGDYCBBuDLwGDXDxDIzGBXDxDJpHDyDIqHEyDIrHCzDJ-KJ_KIpEB3GGiLGID4KEkLGkLGlLBp6CCjLBlLBmGB9EDzDGsBEGEPG8EDxDMWgCyEDsDaKnCqECCF_CGCeHxCiEDBGkCECKCsBF4C8DHBGyBCCrCEjD6DGwB4F-BCCCSFDKEDFMtB5F3BKBDCHBBKmBvB2FwBxCuB3FyBsCqBgGmBzCrBkGgBDEvCdFIrGfDKoCaIN_F0BqCHGGIQ-FtB6CYqGuB-CE7GqBjKLFBHUlKCfBo3B";

let bits: Uint8Array | null = null;

function decode(): Uint8Array {
  const out = new Uint8Array(W * H);
  let at = 0;
  let value = 0;
  let shift = 0;
  let on = 0;
  for (let i = 0; i < RUNS.length; i++) {
    const v = ALPHABET.indexOf(RUNS[i]);
    value |= (v & 31) << shift;
    if (v & 32) {
      shift += 5;
      continue;
    }
    if (on) out.fill(1, at, at + value);
    at += value;
    value = 0;
    shift = 0;
    on ^= 1;
  }
  return out;
}

/** Is there land at this point? Latitude -90 to 90, longitude any (wrapped). One degree of resolution. */
export function isLand(lat: number, lng: number): boolean {
  bits ??= decode();
  const l = ((((lng + 180) % 360) + 360) % 360) / 360;
  const x = Math.min(W - 1, Math.floor(l * W));
  const y = Math.min(H - 1, Math.max(0, Math.floor(((90 - lat) / 180) * H)));
  return bits[y * W + x] === 1;
}

/* ── Projections ── */

export type MapProjection = "equal-earth" | "equirectangular";
/** [west, south, east, north] in degrees. West above east crosses the antimeridian. */
export type MapCrop = [number, number, number, number];
export const DEFAULT_CROP: MapCrop = [-180, -58, 180, 84];

const A1 = 1.340264;
const A2 = -0.081106;
const A3 = 0.000893;
const A4 = 0.003796;
const M = Math.sqrt(3) / 2;
const RAD = Math.PI / 180;

/** Equal Earth (Savric et al. 2018): x, y in radians-ish units for lat, lng in degrees. */
export function equalEarth(lat: number, lng: number): [number, number] {
  const th = Math.asin(M * Math.sin(lat * RAD));
  const t2 = th * th;
  const t6 = t2 * t2 * t2;
  return [(lng * RAD * Math.cos(th)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), th * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
}

export function equalEarthInvert(x: number, y: number): [number, number] {
  let th = y;
  for (let i = 0; i < 12; i++) {
    const t2 = th * th;
    const t6 = t2 * t2 * t2;
    const d = (th * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)) - y) / (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2));
    th -= d;
    if (Math.abs(d) < 1e-10) break;
  }
  const t2 = th * th;
  const t6 = t2 * t2 * t2;
  return [Math.asin(Math.sin(th) / M) / RAD, (M * x * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))) / Math.cos(th) / RAD];
}

export interface MapGeometry {
  /** Always 1000. */
  width: number;
  height: number;
  crop: MapCrop;
  /** Degrees of longitude shown. */
  span: number;
  /** [lat, lng] in degrees to [x, y] in the 0..width by 0..height box (outside it when the point is outside the crop). */
  project: (lat: number, lng: number) => [number, number];
  /** [x, y] in the box back to [lat, lng], or null when it is off the map. */
  invert: (x: number, y: number) => [number, number] | null;
}

const WIDTH = 1000;
const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** The map box for a projection and a crop: a 1000 wide box, as tall as the crop needs. */
export function mapGeometry(projection: MapProjection = "equal-earth", crop: MapCrop = DEFAULT_CROP): MapGeometry {
  const [west, south, east, north] = crop;
  const span = east > west ? east - west : east - west + 360;
  const mid = west + span / 2;
  /** Longitude relative to the middle of the crop, in -180..180. */
  const rel = (lng: number) => wrap180(lng - mid);
  if (projection === "equirectangular") {
    const k = WIDTH / span;
    const height = Math.round((north - south) * k);
    return {
      width: WIDTH,
      height,
      crop,
      span,
      project: (lat, lng) => [(rel(lng) + span / 2) * k, (north - lat) * k],
      invert: (x, y) => {
        const lat = north - y / k;
        const lng = mid - span / 2 + x / k;
        return lat > north || lat < south || x < 0 || x > WIDTH ? null : [lat, wrap180(lng)];
      },
    };
  }
  const nearEquator = south <= 0 && north >= 0 ? 0 : Math.abs(south) < Math.abs(north) ? south : north;
  const half = equalEarth(nearEquator, span / 2)[0];
  const k = WIDTH / (2 * half);
  const yTop = equalEarth(north, 0)[1];
  const yBottom = equalEarth(south, 0)[1];
  const height = Math.round((yTop - yBottom) * k);
  return {
    width: WIDTH,
    height,
    crop,
    span,
    project: (lat, lng) => {
      const [x, y] = equalEarth(lat, rel(lng));
      return [(x + half) * k, (yTop - y) * k];
    },
    invert: (px, py) => {
      const y = yTop - py / k;
      if (Math.abs(y) > 1.4) return null;
      const [lat, dl] = equalEarthInvert(px / k - half, y);
      if (!Number.isFinite(lat) || !Number.isFinite(dl) || lat > north || lat < south || Math.abs(dl) > span / 2) return null;
      return [lat, wrap180(dl + mid)];
    },
  };
}

/** The dot grid: cell centres, columns across, kept where there is land. Coordinates in the map box. */
export function landDots(geo: MapGeometry, columns: number): [number, number][] {
  const pitch = geo.width / columns;
  const out: [number, number][] = [];
  for (let j = 0; (j + 0.5) * pitch < geo.height; j++) {
    for (let i = 0; i < columns; i++) {
      const x = (i + 0.5) * pitch;
      const y = (j + 0.5) * pitch;
      const p = geo.invert(x, y);
      if (p && isLand(p[0], p[1])) out.push([x, y]);
    }
  }
  return out;
}

/** Great-circle helpers for the globe: unit vector for a point, and the rotation that brings a view centre to the front. */
export type Vec3 = [number, number, number];
export function toVec(lat: number, lng: number): Vec3 {
  const la = lat * RAD;
  const lo = lng * RAD;
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
}
