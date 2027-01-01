import { CommandText } from "@/components/docs/command-text";
import { NextLink } from "@/components/docs/next-link";
import { installCommand } from "@/lib/handoff";
import type { LandingData } from "../data";
import { CopyButton } from "./copy-button";
import { SearchButton } from "./search-button";

/** How a part gets into a project, in three steps that can be done right here, on one real part. */
export function Steps({ example, skills }: { example: NonNullable<LandingData["example"]>; skills: number }) {
  const command = installCommand(example.name);
  const part = example.title.toLowerCase();
  return (
    <>
      <ol className="home-steps">
        <li>
          <h3>Find what you need</h3>
          <p>Search by name, or say what it should do. Every part runs on its own page, so you can try it first.</p>
          <SearchButton>Search the library</SearchButton>
        </li>
        <li>
          <h3>Copy its prompt or its command</h3>
          <p>The prompt is for your coding agent, the command for your own terminal. This one adds the {part}:</p>
          <code>
            <CommandText text={command} />
          </code>
          <CopyButton text={command} label="Copy command" said="Command copied. Run it in your project." />
        </li>
        <li>
          <h3>Change it: the code is yours</h3>
          <p>The files land in your project and follow your theme, light and dark. There is no package to update.</p>
          <code>
            {example.folder}/
            {example.files.map((f) => (
              <span key={f}>{f}</span>
            ))}
          </code>
          <NextLink href="/docs/installation" className="site-btn">
            How to install
          </NextLink>
        </li>
      </ol>
      {skills > 0 && (
        <div className="home-skills">
          <p>
            <b>Do you work with an agent every day?</b> Add the {skills} <NextLink href="/docs/skills">agent skills</NextLink>: they teach Claude Code, Codex and others how to build with the kit.
          </p>
          <CopyButton text={installCommand("some-uiux-skills")} label="Copy the skills command" said="Command copied. Run it in your project." />
        </div>
      )}
    </>
  );
}
