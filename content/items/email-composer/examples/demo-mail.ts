import type { MailContact } from "@/components/ui/some-uiux/email-composer/email-composer";
import { simulateUpload } from "@/components/ui/some-uiux/uploader/uploader";
import type { UploadFn } from "@/components/ui/some-uiux/upload-queue/use-upload-queue";

const face = (name: string) => `/demo/avatars/${name}.svg`;

export const NEIGHBOURS: MailContact[] = [
  { name: "Ana Costa", email: "ana@costa.example", avatar: face("ana-costa"), note: "Number 12" },
  { name: "Jonas Berg", email: "jonas.berg@post.example", avatar: face("jonas-berg"), note: "Number 7, has the long tables" },
  { name: "Linh Tran", email: "linh@tran.example", avatar: face("linh-tran"), note: "Number 15" },
  { name: "Theo Lindqvist", email: "theo@lindqvist.example", avatar: face("theo-lindqvist"), note: "Number 3, plays the accordion" },
  { name: "Tomás Ortega", email: "tomas.ortega@mail.example", avatar: face("tomas-ortega"), note: "Number 20" },
  { name: "Town hall, street permits", email: "permits@townhall.example", note: "Answers within ten days" },
];

export const FAMILY: MailContact[] = [
  { name: "Aiko Tanaka", email: "aiko@tanaka.example", avatar: face("aiko-tanaka"), note: "Sister", timeZone: "Asia/Tokyo" },
  { name: "Leo Duarte", email: "leo@duarte.example", avatar: face("leo-duarte"), note: "Cousin", timeZone: "America/Sao_Paulo" },
  { name: "Maya Okafor", email: "maya@okafor.example", avatar: face("maya-okafor"), note: "Aunt", timeZone: "Europe/London" },
];

/** Stands in for your server: takes a second or so and answers with an id. `works` false breaks it halfway. */
export const demoUpload = (works = true): UploadFn<File, unknown> => async (file, onProgress, signal) => {
  await simulateUpload(file, (percent) => onProgress(percent / 100), signal, { fail: works ? undefined : "The connection dropped" });
  return { id: file.name };
};
