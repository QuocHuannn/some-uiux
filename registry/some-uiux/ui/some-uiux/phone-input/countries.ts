/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/phone-input.tsx @9e4685e
 * (its COUNTRY_DATA, which credits mukeshsoni/country-telephone-data).
 *
 * Calling codes for 240 regions, plus a display pattern and the trunk prefix for the common ones. `#` in a pattern is
 * one digit of the national number; anything else is a separator. Numbers longer than the pattern keep their extra
 * digits at the end. Regions without a pattern group digits in threes. This is a formatting aid, not a validator:
 * use a full numbering-plan library on the server when a number must be proven real.
 */

export interface PhoneCountry {
  /** ISO 3166-1 alpha-2, upper case. */
  code: string;
  /** Calling code without "+", e.g. "44". North American regions other than the US and Canada carry their area code ("1242"). */
  dial: string;
  /** How the national number is written, e.g. "(###) ###-####". */
  pattern?: string;
  /** The prefix people dial inside the country ("0" in the UK, "1" in the US), dropped from the stored number. */
  trunk?: string;
  /** Patterns for national numbers starting with a given digit, where they differ from `pattern` (London "20 7946 0958"). */
  byPrefix?: Record<string, string>;
}

/** Number ranges written differently from the country's main pattern. */
const BY_PREFIX: Record<string, Record<string, string>> = {
  GB: { "1": "#### ######", "2": "## #### ####", "3": "### ### ####", "8": "### ### ####" },
  AU: { "2": "# #### ####", "3": "# #### ####", "7": "# #### ####", "8": "# #### ####" },
  DE: { "1": "### ########" },
};

const CODES =
  "af93 ax358 al355 dz213 as1684 ad376 ao244 ai1264 ag1268 ar54 am374 aw297 au61 at43 az994 bs1242 bh973 bd880 bb1246 by375 be32 bz501 bj229 bm1441 bt975 bo591 ba387 bw267 br55 io246 vg1284 bn673 bg359 bf226 bi257 kh855 cm237 ca1 cv238 bq599 ky1345 cf236 td235 cl56 cn86 co57 km269 cd243 cg242 ck682 cr506 ci225 hr385 cu53 cw599 cy357 cz420 dk45 dj253 dm1767 do1 ec593 eg20 sv503 gq240 er291 ee372 et251 fk500 fo298 fj679 fi358 fr33 gf594 pf689 ga241 gm220 ge995 de49 gh233 gi350 gr30 gl299 gd1473 gp590 gu1671 gt502 gg44 gn224 gw245 gy592 ht509 hn504 hk852 hu36 is354 in91 id62 ir98 iq964 ie353 im44 il972 it39 jm1876 jp81 je44 jo962 kz7 ke254 ki686 xk383 kw965 kg996 la856 lv371 lb961 ls266 lr231 ly218 li423 lt370 lu352 mo853 mk389 mg261 mw265 my60 mv960 ml223 mt356 mh692 mq596 mr222 mu230 mx52 fm691 md373 mc377 mn976 me382 ms1664 ma212 mz258 mm95 na264 nr674 np977 nl31 nc687 nz64 ni505 ne227 ng234 nu683 nf672 kp850 mp1670 no47 om968 pk92 pw680 ps970 pa507 pg675 py595 pe51 ph63 pl48 pt351 pr1 qa974 re262 ro40 ru7 rw250 bl590 sh290 kn1869 lc1758 mf590 pm508 vc1784 ws685 sm378 st239 sa966 sn221 rs381 sc248 sl232 sg65 sx1721 sk421 si386 sb677 so252 za27 kr82 ss211 es34 lk94 sd249 sr597 sz268 se46 ch41 sy963 tw886 tj992 tz255 th66 tl670 tg228 tk690 to676 tt1868 tn216 tr90 tm993 tc1649 tv688 vi1340 ug256 ua380 ae971 gb44 us1 uy598 uz998 vu678 va39 ve58 vn84 wf681 eh212 ye967 zm260 zw263";

/** Display pattern and trunk prefix, "PATTERN|TRUNK". */
const FORMATS: Record<string, string> = {
  US: "(###) ###-####|1",
  CA: "(###) ###-####|1",
  GB: "#### ######|0",
  IE: "## ### ####|0",
  FR: "# ## ## ## ##|0",
  DE: "### #######|0",
  ES: "### ## ## ##",
  IT: "### ### ####",
  PT: "### ### ###",
  NL: "# ########|0",
  BE: "### ## ## ##|0",
  CH: "## ### ## ##|0",
  AT: "### #######|0",
  DK: "## ## ## ##",
  NO: "### ## ###",
  SE: "##-### ## ##|0",
  FI: "## ### ####|0",
  PL: "### ### ###",
  CZ: "### ### ###",
  GR: "### ### ####",
  HU: "## ### ####|06",
  RO: "### ### ###|0",
  UA: "## ### ## ##|0",
  RU: "### ###-##-##|8",
  KZ: "### ###-##-##|8",
  TR: "### ### ## ##|0",
  IL: "##-###-####|0",
  AE: "## ### ####|0",
  SA: "## ### ####|0",
  EG: "### ### ####|0",
  ZA: "## ### ####|0",
  NG: "### ### ####|0",
  KE: "### ######|0",
  IN: "##### #####|0",
  PK: "### #######|0",
  BD: "####-######|0",
  CN: "### #### ####|0",
  HK: "#### ####",
  TW: "### ### ###|0",
  JP: "##-####-####|0",
  KR: "##-####-####|0",
  SG: "#### ####",
  MY: "##-### ####|0",
  TH: "## ### ####|0",
  VN: "### ### ###|0",
  PH: "### ### ####|0",
  ID: "###-####-####|0",
  AU: "### ### ###|0",
  NZ: "## ### ####|0",
  MX: "## #### ####",
  BR: "(##) #####-####|0",
  AR: "## ####-####|0",
  CO: "### #######",
  CL: "# #### ####",
  PE: "### ### ###",
};

export const PHONE_COUNTRIES: PhoneCountry[] = CODES.split(" ").map((entry) => {
  const code = entry.slice(0, 2).toUpperCase();
  const [pattern, trunk] = (FORMATS[code] ?? "").split("|");
  const alt = BY_PREFIX[code];
  return { code, dial: entry.slice(2), ...(pattern ? { pattern } : {}), ...(trunk ? { trunk } : {}), ...(alt && Object.keys(alt).length ? { byPrefix: alt } : {}) };
});

/** Which region a calling code shared by several means when nothing else decides. */
export const MAIN_FOR_DIAL: Record<string, string> = { "1": "US", "7": "RU", "39": "IT", "44": "GB", "47": "NO", "61": "AU", "212": "MA", "262": "RE", "358": "FI", "590": "GP", "599": "CW" };
