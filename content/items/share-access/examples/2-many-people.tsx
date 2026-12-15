"use client";

import { ShareAccess, type ShareAccessMember } from "@/components/ui/some-uiux/share-access/share-access";

export const title = "Many people and long names";

const FIRST = ["Abena", "Bruno", "Chiara", "Dmitri", "Elif", "Farid", "Greta", "Hamid", "Ingrid", "Jonas", "Kaveh", "Leila", "Mateus"];
const ROLES = ["editor", "commenter", "viewer"] as const;

const MEMBERS: ShareAccessMember[] = [
  { id: "o", name: "Wilhelmina Alexandra Montgomery-Achterberg", email: "wilhelmina.montgomery-achterberg@research-operations.longdomain.example", role: "owner" },
  ...FIRST.map((name, i) => ({
    id: `m${i}`,
    name: `${name} ${["Adeyemi", "Bianchi", "Castellanos", "Dimitrov", "Eriksen"][i % 5]}`,
    email: `${name.toLowerCase()}@research-operations.example`,
    role: ROLES[i % 3]!,
    pending: i % 6 === 5,
  })),
];

/** Fourteen people: the list scrolls after six rows, names and addresses truncate with the full value on hover. */
export default function ManyPeopleExample() {
  return (
    <div className="mx-auto flex w-full max-w-[440px] justify-center p-4 sm:p-6">
      <ShareAccess
        title="Survey of retrieval quality across the multilingual evaluation suite, second draft"
        defaultMembers={MEMBERS}
        selfId="m1"
        visibleRows={6}
        directory={[{ name: "Zainab Oyelaran-Whitfield", email: "zainab.oyelaran-whitfield@research-operations.example" }]}
        link="https://docs.research-operations.example/d/retrieval-survey-draft-2"
      />
    </div>
  );
}
