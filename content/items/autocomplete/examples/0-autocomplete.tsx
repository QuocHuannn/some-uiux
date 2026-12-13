"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Autocomplete, type AutocompleteOption } from "@/components/ui/some-uiux/autocomplete/autocomplete";

export const title = "Autocomplete";

const SearchIcon = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
    <circle cx="7" cy="7" r="4.5" />
    <path d="M10.5 10.5 13.5 13.5" />
  </svg>
);
const DocIcon = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
    <path d="M4 1.75h5.5L12.25 4.5v9.75H4z" />
    <path d="M9.25 1.75V4.75h3" />
  </svg>
);
const CodeIcon = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" />
  </svg>
);

const guide = (value: string, description: string): AutocompleteOption => ({ value, description, group: "Guides", icon: DocIcon });
const api = (value: string, description: string): AutocompleteOption => ({ value, description, group: "API reference", icon: CodeIcon });
const docs: AutocompleteOption[] = [
  guide("Streaming responses", "Send tokens to the client as they arrive."),
  guide("Tool calling", "Let the model call your functions with typed arguments."),
  guide("Structured output", "Get JSON that matches a schema every time."),
  guide("Prompt caching", "Reuse long prefixes for lower cost and latency."),
  guide("Rate limits", "Requests and tokens per minute, by tier."),
  guide("Evaluating a prompt", "Run a dataset through two prompts and compare."),
  guide("Retries and timeouts", "Back off on 429 and 5xx, cap the total wait."),
  api("POST /v1/responses", "Create a model response."),
  api("GET /v1/responses/{id}", "Read a stored response."),
  api("POST /v1/embeddings", "Turn text into vectors."),
  api("POST /v1/batches", "Queue many requests at half price."),
  api("GET /v1/models", "List the models your key can use."),
];

const models = ["atlas-2", "atlas-2-mini", "atlas-2-reasoning", "orion-1.5", "orion-1.5-flash", "nova-embed-3", "nova-embed-3-small", "lyra-voice-1"];

interface Person {
  handle: string;
  name: string;
  team: string;
}
const PEOPLE: Person[] = [
  { handle: "lena", name: "Lena Fischer", team: "Platform" },
  { handle: "omar", name: "Omar Haddad", team: "Evals" },
  { handle: "mai", name: "Mai Tran", team: "Applied AI" },
  { handle: "jonas", name: "Jonas Berg", team: "Platform" },
  { handle: "priya", name: "Priya Raman", team: "Support" },
  { handle: "diego", name: "Diego Alvarez", team: "Growth" },
  { handle: "aiko", name: "Aiko Sato", team: "Applied AI" },
  { handle: "sam", name: "Sam Okafor", team: "Security" },
];

/** A pretend people search: 450ms away, and "timeout" fails. */
function usePeopleSearch(query: string) {
  const [state, setState] = useState<{ q: string; results: AutocompleteOption[]; error: string | null }>({ q: "", results: [], error: null });
  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (!q) return;
    const t = setTimeout(() => {
      if (q.includes("timeout")) return setState({ q: query, results: [], error: "The directory did not answer. Try again." });
      const results = PEOPLE.filter((p) => `${p.name} ${p.handle} ${p.team}`.toLowerCase().includes(q)).map((p) => ({ value: `@${p.handle}`, label: p.name, description: `@${p.handle} · ${p.team}` }));
      setState({ q: query, results, error: null });
    }, 450);
    return () => clearTimeout(t);
  }, [query]);
  const settled = state.q === query;
  return { results: query.trim() && settled ? state.results : [], error: query.trim() && settled ? state.error : null, loading: !!query.trim() && !settled };
}

function Field({ label, hint, children }: { label: string; hint: ReactNode; children: (id: string, hintId: string) => ReactNode }) {
  const id = useId();
  const hintId = useId();
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children(id, hintId)}
      <p id={hintId} className="text-[12px] text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}

export default function AutocompleteExample() {
  const [model, setModel] = useState("");
  const [who, setWho] = useState("");
  const search = usePeopleSearch(who);
  return (
    <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
      <Field label="Search the docs" hint="Grouped, matches in bold, six at a time.">
        {(id, hint) => <Autocomplete id={id} aria-describedby={hint} options={docs} icon={SearchIcon} limit={6} clearable placeholder="e.g. streaming" />}
      </Field>
      <Field
        label="Model"
        hint={
          <>
            Fills in the rest as you type; Tab keeps it. Value: <span className="font-mono text-foreground">{model || "none"}</span>
          </>
        }
      >
        {(id, hint) => <Autocomplete id={id} aria-describedby={hint} options={models} mode="both" filter="startsWith" value={model} onValueChange={setModel} placeholder="atlas-2" className="font-mono" />}
      </Field>
      <Field label="Assign to" hint="A remote search with loading and errors. Type “timeout” to see one.">
        {(id, hint) => (
          <Autocomplete
            id={id}
            aria-describedby={hint}
            options={search.results}
            filter={false}
            loading={search.loading}
            error={search.error}
            emptyText="Nobody by that name"
            autoHighlight
            value={who}
            onValueChange={setWho}
            placeholder="Name, handle or team"
          />
        )}
      </Field>
      <div className="grid grid-cols-1 gap-x-4 gap-y-6 min-[420px]:grid-cols-2">
        <Field label="Small" hint="Opens on focus.">
          {(id, hint) => <Autocomplete id={id} aria-describedby={hint} size="sm" openOnFocus options={["us-east", "us-west", "eu-central", "ap-southeast"]} placeholder="Region" />}
        </Field>
        <Field label="Locked" hint="Disabled.">
          {(id, hint) => <Autocomplete id={id} aria-describedby={hint} size="sm" disabled defaultValue="eu-central" options={[]} />}
        </Field>
      </div>
    </div>
  );
}
