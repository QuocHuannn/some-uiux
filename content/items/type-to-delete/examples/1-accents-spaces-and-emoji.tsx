"use client";

import { TypeToDelete } from "@/components/ui/some-uiux/type-to-delete/type-to-delete";

export const title = "Accents, spaces and emoji";
export const flush = true;

export default function AccentsSpacesAndEmojiExample() {
  return (
    <div className="mx-auto grid w-full max-w-4xl items-start gap-4 px-3 py-8 md:grid-cols-2">
      <TypeToDelete
        name="Trường Hải 🌊"
        defaultValue="Trường"
        headingLevel={3}
        title="Delete this album?"
        description="86 photos leave every phone it is shared with."
        labels={{ field: "Type the album’s name", submit: "Delete album" }}
        onCancel={() => {}}
        onUndo={() => {}}
      />
      <TypeToDelete
        name="Café Müller – summer menu, second draft"
        headingLevel={3}
        title="Delete this document?"
        description="A long name wraps, and may be pasted in one go. Straight and long dashes count as the same."
        labels={{ field: "Type or paste its name", submit: "Delete document" }}
        onCancel={() => {}}
        onUndo={() => {}}
      />
    </div>
  );
}
