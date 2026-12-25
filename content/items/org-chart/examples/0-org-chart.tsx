"use client";

import { OrgChart, type OrgPerson } from "@/components/ui/some-uiux/org-chart/org-chart";

export const title = "Org Chart";
export const flush = true;

const face = (name: string) => `/demo/avatars/${name}.svg`;
const mail = (name: string) => `${name.toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "").replace(" ", ".")}@riverside.example`;
const p = (id: string, name: string, title: string, team: string, reports?: OrgPerson[], more?: Partial<OrgPerson>): OrgPerson => ({ id, name, title, team, email: mail(name), reports, ...more });
const post = (id: string, title: string, team: string): OrgPerson => ({ id, name: "Open post", title, team, vacant: true });

const SCHOOL = p("lena", "Lena Fischer", "Head teacher", "Leadership", [
  p("theo", "Theo Lindqvist", "Deputy, teaching", "Teaching", [
    p("priya", "Priya Nair", "Head of maths", "Teaching", [
      p("jonah", "Jonah Feld", "Maths, years 7 to 9", "Teaching", undefined, { avatar: face("jonah-feld") }),
      p("aiko", "Aiko Tanaka", "Maths and computing", "Teaching", undefined, { avatar: face("aiko-tanaka") }),
      post("maths-open", "Maths, from January", "Teaching"),
    ], { avatar: face("priya-nair"), location: "Room 14" }),
    p("rui", "Rui Almeida", "Head of languages", "Teaching", [
      p("ana", "Ana Costa", "Spanish and Portuguese", "Teaching", undefined, { avatar: face("ana-costa") }),
      p("marie", "Marie Lefèvre", "French", "Teaching"),
      p("noor", "Noor Haddad", "Language assistant", "Teaching"),
    ], { location: "Room 22" }),
    p("sana", "Sana Whitfield", "Head of science", "Teaching", [
      p("emeka", "Emeka Nwosu", "Physics", "Teaching"),
      p("ivo", "Ivo Brandt", "Lab technician", "Teaching", undefined, { avatar: face("ivo-brandt") }),
    ], { avatar: face("sana-whitfield"), location: "Lab 2" }),
  ], { avatar: face("theo-lindqvist"), phone: "+44 20 7946 0112" }),
  p("maya", "Maya Okafor", "Deputy, pupils", "Pupil care", [
    p("tomas", "Tomás Ortega", "School counsellor", "Pupil care", undefined, { avatar: face("tomas-ortega"), location: "Room 3, door is always open" }),
    p("linh", "Linh Tran", "School nurse", "Pupil care", undefined, { avatar: face("linh-tran"), phone: "+44 20 7946 0133" }),
    p("grace", "Grace Mbeki", "Learning support", "Pupil care"),
  ], { avatar: face("maya-okafor"), phone: "+44 20 7946 0118" }),
  p("jonas", "Jonas Berg", "Business manager", "Office and site", [
    p("carmen", "Carmen Ruiz", "Front office", "Office and site", undefined, { phone: "+44 20 7946 0100" }),
    p("dev", "Dev Patel", "Caretaker", "Office and site"),
    p("olga", "Olga Sokolova", "Kitchen", "Office and site", [p("sam", "Sam Whittle", "Kitchen assistant", "Office and site"), post("kitchen-open", "Kitchen assistant, mornings", "Office and site")]),
  ], { avatar: face("jonas-berg") }),
], { avatar: face("lena-fischer"), location: "Main office", phone: "+44 20 7946 0101" });

export default function OrgChartExample() {
  return (
    <div className="mx-auto w-full max-w-6xl p-3 sm:p-6">
      <OrgChart root={SCHOOL} label="Riverside School staff" />
    </div>
  );
}
