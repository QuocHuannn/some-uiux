import { encodeLegacy } from "./encoding";
import type { Member, Rec } from "./types";

/**
 * import-core / samples: two spreadsheets and a small team to try an import with, all generated the same way every
 * time: a trade show list in English (156 rows) and a customer list in Vietnamese (64 rows). The messy rows (a bad
 * email, the same person three times, a name that exists in your contacts) sit at fixed row numbers.
 */

export const DEMO_MEMBERS: Member[] = [
  { id: "noor", name: "Noor Haddad", email: "noor@fieldnotes.example", active: true },
  { id: "ivo", name: "Ivo Brandt", email: "ivo@fieldnotes.example", active: true },
  { id: "sam-okoro", name: "Sam Okoro", email: "sam.okoro@fieldnotes.example", active: true },
  { id: "sam-reyes", name: "Sam Reyes", email: "sam.reyes@fieldnotes.example", active: true },
  { id: "mira", name: "Mira Chen", email: "mira@fieldnotes.example", active: false },
];

/** Contacts that are already there: the ones some rows of the samples match. */
export const DEMO_RECORDS: Rec[] = [
  { id: "rec-jonas-1", values: { name: "Jonas Berg", email: "jonas.berg@hollowpine.example", company: "Hollowpine Textiles", title: "Buyer" } },
  { id: "rec-jonas-2", values: { name: "Jonas Berg", email: "jonas.berg@hollowpine.example", company: "Hollowpine Group" } },
  { id: "rec-maya", values: { name: "Maya Okafor", email: "maya.okafor@tidewater.example", company: "Tidewater Co", title: "Operations Lead" } },
  { id: "rec-theo", values: { name: "Theo Lindqvist", email: "theo.lindqvist@northgate.example", phone: "+1 415 555 0199", company: "Northgate Laboratories", title: "Director" } },
  { id: "rec-lena", restricted: true, values: { name: "Lena Fischer", email: "lena.fischer@pinecrest.example", company: "Pinecrest Dental" } },
  { id: "rec-vn-phuc", values: { code: "KH-00928", name: "Lê Hoàng Phúc", company: "Ánh Dương" } },
  { id: "rec-vn-thu", values: { code: "KH-00943", name: "Phạm Minh Thư", phone: "0933 111 222", company: "Thư Phạm Atelier" } },
];

const pad = (n: number, width = 2) => String(n).padStart(width, "0");
const quote = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const csv = (rows: string[][]) => rows.map((r) => r.map(quote).join(",")).join("\n") + "\n";
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/* ── Trade show leads ── */

const FIRST = ["Femi", "Gita", "Hana", "Idris", "Jin", "Karim", "Leila", "Mateo", "Nia", "Oskar", "Priya", "Quentin", "Rosa", "Soren", "Tamsin", "Uma", "Viktor", "Wren", "Xavi", "Yara", "Zane", "Amara", "Bastian", "Cleo"];
const LAST = ["Novak", "Okonkwo", "Petrov", "Quist", "Rahman", "Silva", "Tanaka", "Underhill", "Varga", "Whitfield", "Xu", "Yilmaz", "Zielinski", "Adeyemi", "Bergstrom", "Castellanos", "Dubois", "Eriksen", "Fontaine", "Grewal", "Hartmann", "Ishikawa", "Jovanovic"];
// The first rows are the ones the docs show; the rest are short, so the file stays near 19 KB.
const HEAD = [
  { company: "Quill & Ladder", domain: "quillladder", title: "Head of Operations", note: "Met at booth 14" },
  { company: "Saltmarsh Outfitters", domain: "saltmarsh", title: "Founder", note: "Wants a demo in December" },
  { company: "Bluefin Analytics", domain: "bluefin", title: "Office Manager", note: "Asked about the team plan" },
  { company: "Copperleaf Foods", domain: "copperleaf", title: "Buyer", note: "Call back" },
  { company: "Fernway Clinics", domain: "fernway", title: "Director", note: "Sent deck" },
];
const COMPANIES = ["Alder Co", "Brook Ltd", "Cedar Labs", "Dune Foods", "Elm Works", "Fjord Gear", "Glen Mills", "Hive Tech", "Isle Print", "Juno Bakery", "Kite Air", "Loom Co", "Moss Farm", "Nook Cafe", "Oak Legal", "Pier Bikes", "Quay Tours", "Reed Clinic", "Sage Spa", "Tern Aero"];
const TITLES = ["Owner", "Lead", "Partner", "Analyst", "Manager", "Buyer", "Director", "Chef"];
const NOTES = ["Call back next week", "Sent the deck", "Has budget for Q1", "Needs a quote", "Intro by a partner", "Wants a demo soon"];
const SOURCES = ["Trade show", "Referral", "Website"];

/** Rows whose lead source is spelled "Tradeshow", which is not one of the choices. */
const TRADESHOW_LINES = new Set([6, 16, 26, 37, 47, 57, 67, 77, 87, 97, 107, 119, 129, 139, 149, 153, 157]);

/** A small seeded random, so the shuffle is the same every time. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Owner values by row: fixed ones for the first rows and the four that match nobody, the rest in a fixed shuffle. */
function tradeShowOwners(): Map<number, string> {
  const fixed = new Map<number, string>([
    [2, "Noor Haddad"], [3, "Ivo Brandt"], [4, "ivo@fieldnotes.example"],
    [20, "Sam"], [71, "Sam"], [83, "r.patel@old.example"], [99, "Mira Chen"],
    [117, "Ivo Brandt"], [126, "Noor Haddad"], [144, "Ivo Brandt"],
  ]);
  const pool = [...Array(38).fill("Noor Haddad"), ...Array(53).fill("Ivo Brandt"), ...Array(18).fill("Sam Okoro"), ...Array(17).fill("Sam Reyes"), ...Array(20).fill("")];
  const next = seeded(20261125);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const out = new Map(fixed);
  for (let line = 2; line <= 157; line++) if (!out.has(line)) out.set(line, pool.pop()!);
  return out;
}

/** The trade show list: 156 rows, 10 columns. */
export function tradeShowCsv(): string {
  const owners = tradeShowOwners();
  const head = ["Full Name", "E-mail Address", "Reach at", "Company Name", "Title", "Lead source", "Contact owner", "Date added", "Notes", "Booth"];
  const rows: string[][] = [head];
  const five = ["Ada Abara", "Bruno Holm", "Chiara Osei", "Dev Bianchi", "Elif Ito"];
  for (let i = 0; i < 156; i++) {
    const line = i + 2;
    const company = i < 5 ? HEAD[i].company : COMPANIES[(i * 7) % COMPANIES.length];
    const name = i < 5 ? five[i] : `${FIRST[i % FIRST.length]} ${LAST[i % LAST.length]}`;
    const row = [
      name,
      `${name.toLowerCase().replace(" ", ".")}@${i < 5 ? HEAD[i].domain : slug(company.split(" ")[0])}.example`,
      `+1 415 555 ${2000 + i}`,
      company,
      i < 5 ? HEAD[i].title : TITLES[i % TITLES.length],
      TRADESHOW_LINES.has(line) ? "Tradeshow" : SOURCES[i % SOURCES.length],
      owners.get(line) ?? "",
      `2026-11-${pad((i % 28) + 1)}`,
      i < 5 ? HEAD[i].note : NOTES[i % NOTES.length],
      `${"ABCDEF"[i % 6]}${pad(((7 * i) % 49) + 1)}`,
    ];
    rows.push(row);
  }
  const set = (line: number, values: Partial<Record<number, string>>) => {
    for (const [col, v] of Object.entries(values)) rows[line - 1][+col] = v as string;
  };
  // The same person three times (the second spelled badly, with the phone and title missing).
  for (const line of [9, 18, 27]) set(line, { 0: line === 18 ? "kenji arai" : "Kenji Arai", 1: "kenji.arai@lanternbot.example", 2: line === 18 ? "" : "+1 415 555 3001", 3: "Lanternbot", 4: line === 18 ? "" : "CTO", 5: "Trade show", 7: "2026-11-09" });
  // The same name, nothing else in common.
  set(108, { 0: "Ada Abara", 1: "ada@fernway.example", 2: "+1 415 555 3110", 3: "Fernway Clinics" });
  // Already in the contacts.
  set(36, { 0: "Jonas Berg", 1: "jonas.berg@hollowpine.example", 3: "Hollowpine Textiles", 4: "Buyer" });
  set(45, { 0: "Maya Okafor", 1: "maya.okafor@tidewater.example", 3: "Tidewater Co", 4: "Head of Operations" });
  set(54, { 0: "Theo Lindqvist", 1: "theo.lindqvist@northgate.example", 3: "Northgate Labs", 4: "Sales Director" });
  set(63, { 0: "Lena Fischer", 1: "lena.fischer@pinecrest.example", 3: "Pinecrest Dental" });
  // Rows with problems.
  set(117, { 0: "Pia Gill", 1: "pia.gill at bluefin", 3: "Bluefin Analytics" });
  set(126, { 0: "", 1: "", 3: "Harbor Print" });
  set(144, { 7: "2026-13-40" });
  return csv(rows);
}

/* ── Vietnamese customers ── */

const HO = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương"];
const DEM = ["Văn", "Thị", "Minh", "Hoàng", "Ngọc", "Quốc", "Thanh", "Anh", "Đức", "Thu"];
const TEN = ["An", "Linh", "Vy", "Phúc", "Thư", "Khoa", "Hà", "Nam", "Lan", "Tuấn", "Mai", "Dũng", "Hương", "Bảo", "Châu", "Giang", "Hạnh"];
const VN_COMPANIES = [
  "Cà Phê Đồi Mây", "Gỗ Lá Phong Studio", "Nhựa Tân Lộc", "Vải Sợi Phương Nam", "Gốm Bát Tràng Xưa", "Điện Máy Sao Việt", "Trà Shan Tuyết", "Mây Tre Đan Làng",
  "Bánh Mì Hội An", "In Ấn Minh Khai", "Nông Sản Cao Nguyên", "Cơ Khí Hưng Thịnh", "Thời Trang Sen Hồng", "Nội Thất Tre Việt", "Thủy Sản Biển Xanh", "Dược Phẩm An Khang",
];
const OWNERS = ["Noor Haddad", "Ivo Brandt", "Sam Okoro", "Sam Reyes"];
/** A nine digit mobile number in the format of its row: 0913 572 468, +84 913 572 468, 84-913-572-468 or 0913572468. */
function phoneFormat(n: string, i: number): string {
  const [a, b, c] = [n.slice(0, 3), n.slice(3, 6), n.slice(6)];
  return [`0${a} ${b} ${c}`, `+84 ${a} ${b} ${c}`, `84-${a}-${b}-${c}`, `0${n}`][i % 4];
}

/**
 * The Vietnamese customer list: 64 rows, 7 columns, phones in the formats a spreadsheet collects (0913..., +84 913...,
 * 84-913-... and no spaces). `tidy` leaves out the messy rows (bad phone, same person three times, same name,
 * contacts that exist already) that the review shows.
 */
export function vietnameseCsv(opts: { tidy?: boolean } = {}): string {
  const rows: string[][] = [["Mã KH", "Họ và tên", "Số điện thoại", "Email", "Công ty", "Ngày tạo", "Phụ trách"]];
  const first = ["Nguyễn Văn An", "Trần Hoàng Linh", "Lê Ngọc Vy"];
  for (let i = 0; i < 64; i++) {
    const n = String(913572468 + 7919 * i);
    // The first three are the ones the Column Mapper shows, in the formats a spreadsheet collects.
    rows.push([
      `KH-${pad(900 + i, 5)}`,
      first[i] ?? `${HO[i % HO.length]} ${DEM[i % DEM.length]} ${TEN[i % TEN.length]}`,
      phoneFormat(n, i),
      i % 3 === 0 ? `kh${900 + i}@doimay.example` : "",
      VN_COMPANIES[i % VN_COMPANIES.length],
      `${pad((5 * i) % 12 + 1)}/${pad((i % 12) + 1)}/2026`,
      OWNERS[i % OWNERS.length],
    ]);
  }
  // One number from before the prefixes changed.
  rows[41][2] = "0162 345 6789";
  if (!opts.tidy) {
    const set = (line: number, v: Partial<Record<number, string>>) => {
      for (const [col, value] of Object.entries(v)) rows[line - 1][+col] = value as string;
    };
    // The same person three times: one phone, three spellings, the email and owner in different rows.
    set(5, { 1: "Tran Thi Bich Ngoc", 2: "0912 345 678", 3: "", 4: "", 5: "05/01/2026", 6: "Noor Haddad" });
    set(10, { 1: "TRẦN THỊ BÍCH NGỌC", 2: "+84 912 345 678", 3: "ngoc.tran@laphong.example", 4: "", 5: "05/01/2026", 6: "" });
    set(15, { 1: "Trần Thị Bích Ngọc", 2: "84-912-345-678", 3: "", 4: "", 5: "05/01/2026", 6: "" });
    // The same name, nothing else in common.
    set(20, { 1: "Nguyen Van An", 2: "0912 345 690", 3: "", 4: "Gỗ Lá Phong Studio" });
    set(25, { 1: "Nguyễn Văn An", 2: "0903 112 450", 3: "an.nguyen@hoacau.example", 4: "Hoa Cau Studio" });
    // Already in the contacts, by customer code.
    set(30, { 0: "KH-00928", 1: "Lê Hoàng Phúc", 2: "0914 000 111", 3: "", 4: "Ánh Dương Lighting" });
    set(45, { 0: "KH-00943", 1: "Phạm Minh Thư", 2: "0914 222 333", 3: "", 4: "Phạm Thư Studio" });
    // A number that is not one.
    set(50, { 2: "12" });
  }
  return csv(rows);
}

/* ── Files ── */

export type SampleKind = "tradeShow" | "vietnamese" | "vietnameseTidy" | "vietnameseOldFont";

/** The sample as a File, as if it was dropped. `vietnameseOldFont` is the tidy list saved in TCVN3, which shows as "NguyÔn V¨n An". */
export function sampleFile(kind: SampleKind): File {
  switch (kind) {
    case "tradeShow":
      return new File([tradeShowCsv()], "trade-show-leads-nov.csv", { type: "text/csv" });
    case "vietnamese":
      return new File([vietnameseCsv()], "danh-sach-khach-hang.csv", { type: "text/csv" });
    case "vietnameseTidy":
      return new File([vietnameseCsv({ tidy: true })], "danh-sach-khach-hang.csv", { type: "text/csv" });
    case "vietnameseOldFont":
      return new File([encodeLegacy(vietnameseCsv({ tidy: true }), "tcvn3") as BlobPart], "khach-hang-excel-cu.csv", { type: "text/csv" });
  }
}
