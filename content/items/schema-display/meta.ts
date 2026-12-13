import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "schema-display",
  title: "Schema Display",
  description: "An API endpoint an agent calls or builds: the method and path with its parameters marked, path, query and header parameters, and the request body and each response as a field tree with types, required marks, enums, defaults and examples.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show the endpoint an agent is about to call", "Document an endpoint the agent built", "Compare success and error responses", "Copy an endpoint URL"],
  examples: [
    { title: "Schema Display", controls: [], registry: ["schema-display"] },
    { title: "A simple GET", controls: [], registry: ["schema-display"] },
  ],
  registry: ["schema-display"],
  props: [
    {
      rows: [
        { name: "method / path", type: "HttpMethod / string", description: "The method as a coloured word, and the path with {name} or :name parameters highlighted." },
        { name: "baseUrl", type: "string", description: "Prefix for the copied URL. Without it the copy button copies the path." },
        { name: "summary / description / deprecated", type: "string / ReactNode / boolean", description: "A line under the path, longer prose, and a Deprecated badge with the path struck through." },
        { name: "parameters", type: "SchemaParameter[]", description: "{ name, in: \"path\" | \"query\" | \"header\" | \"cookie\", type, required?, format?, enum?, default?, example?, description? }." },
        { name: "body", type: "{ contentType?, required?, fields }", description: "The request body as a field tree." },
        { name: "responses", type: "SchemaResponse[]", description: "{ status, description?, contentType?, fields? }. Several responses get status tabs coloured by class (2xx green, 4xx amber, 5xx red)." },
        { name: "SchemaField", type: "{ name, type, required?, format?, enum?, default?, example?, deprecated?, nullable?, properties?, items? }", description: "Objects nest through properties, arrays through items (shown as Line[]); both fold." },
        { name: "expandDepth", type: "number", default: "1", description: "Fields deeper than this start folded." },
      ],
    },
  ],
  handles: [
    "Highlights path parameters in the path and copies the full URL with a status announcement.",
    "Lists parameters with their location (path, query, header, cookie), type, required mark, enum values, default and example.",
    "Draws the request body and responses as field trees with guides; objects and arrays of objects fold, and arrays read as Item[].",
    "Writes types the way docs do: string<email>, integer, Line[], string | null.",
    "Switches between responses with status tabs (a real tablist and tabpanel), and folds each section.",
  ],
  states: [{ state: "Section or field opens", moves: "Folds by height, chevron turns", timing: "base; instant with reduced motion" }],
  worksWith: [
    { slug: "json-inspector", title: "JSON Inspector", note: "A real response body next to its schema." },
    { slug: "tool-call-card", title: "Tool Call Card", note: "The call the agent made to this endpoint." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each section and each foldable field is a button with aria-expanded. Required and deprecated are words, not colours. Several responses become a tablist with arrow keys, and the response below is its tabpanel.",
      ],
    },
  ],
  whenToUse: ["An endpoint an agent will call or has built, where the reader checks its inputs and outputs."],
  whenNotToUse: ["A real payload to explore: use [JSON Inspector](/docs/json-inspector).", "A whole API reference with navigation: use a docs generator."],
};

export default meta;
