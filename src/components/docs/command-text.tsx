import { Fragment } from "react";

/**
 * A command that breaks between its words and after the slashes of an address, nowhere else: a file's name or a flag cut in
 * two reads as a typo. Only a piece wider than the whole line breaks inside. Copied text stays as it is.
 */
export function CommandText({ text }: { text: string }) {
  return text.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {word.split(/(?<=[^:/]\/)/).map((piece, k) => (
        <span key={k} className="inline-block max-w-full [overflow-wrap:anywhere]">
          {piece}
        </span>
      ))}
    </Fragment>
  ));
}
