import { NextLink } from "@/components/docs/next-link";
import { Icon } from "@/components/site/icons";
import { groundVars } from "@/components/site/thing";
import type { Landed as LandedData } from "../data";
import { LiveThing } from "./live-thing";

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** What lands in your repo, shown on one thing: it runs on the left, and is its files and two of its lines on the right. */
export function Landed({ data: { thing, box, folder, files, brings, excerpt } }: { data: LandedData }) {
  return (
    <div className="home-landed site-g site-live" style={groundVars(thing.ground)}>
      <LiveThing thing={thing} box={box} />
      <div className="home-files">
        <h2 id="how-h" className="site-h2">
          This present is {WORDS[files.length] ?? files.length} files in your repo
        </h2>
        <p className="site-lead">One command copies them in. There is no package to keep up with: open a file, change a line, and the present changes.</p>
        <p className="home-path">{folder}/</p>
        <ul>
          {files.map((f) => (
            <li key={f.name}>
              <span>{f.name}</span>
              <span>{f.lines} lines</span>
            </li>
          ))}
        </ul>
        {excerpt && (
          <figure>
            <pre tabIndex={0} aria-label={`Lines ${excerpt.lines.map((l) => l.n).join(" and ")} of ${excerpt.file}`}>
              {excerpt.lines.map((l) => (
                <code key={l.n} data-n={l.n}>
                  {l.text}
                  {"\n"}
                </code>
              ))}
            </pre>
            <figcaption>Its paper and its ribbon are mixed from your theme’s chart colours.</figcaption>
          </figure>
        )}
        {brings.length > 0 && (
          <p className="home-brings">
            {brings.length > 1 ? "The parts it is built with come" : "The part it is built with comes"} along:{" "}
            {brings.map((b, i) => (
              <span key={b}>
                {i > 0 && (i === brings.length - 1 ? " and " : ", ")}
                <NextLink href={`/docs/${b}`}>{b}</NextLink>
              </span>
            ))}
            .
          </p>
        )}
        <p className="flex flex-wrap gap-x-6">
          <NextLink href={`/docs/${thing.slug}`} className="site-link">
            {thing.title}
            <Icon name="right" />
          </NextLink>
          <NextLink href="/docs/installation" className="site-link">
            How to install
          </NextLink>
        </p>
      </div>
    </div>
  );
}
