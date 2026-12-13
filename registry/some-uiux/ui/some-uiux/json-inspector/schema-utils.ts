/** A small JSON Schema reader for the hints: types, enums, required keys, properties and items. No React. */
import { isContainer, pathId, typeOf, type PathPart } from "@/components/ui/some-uiux/json-inspector/json-inspector-utils";

export interface JsonSchema {
  type?: string | string[];
  title?: string;
  description?: string;
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  format?: string;
}

export interface SchemaIssue {
  path: PathPart[];
  id: string;
  message: string;
  kind: "type" | "enum" | "required";
}

/** The JSON Schema type name of a value; whole numbers are also "integer". */
export function schemaTypeOf(v: unknown): string {
  const t = typeOf(v);
  return t === "number" ? (Number.isInteger(v) ? "integer" : "number") : t;
}

const accepts = (types: string[], v: unknown) => {
  const t = schemaTypeOf(v);
  return types.includes(t) || (t === "integer" && types.includes("number"));
};

export const typesOf = (s?: JsonSchema): string[] => (s?.type === undefined ? [] : Array.isArray(s.type) ? s.type : [s.type]);

/** The schema that describes the value at `path`, if the schema says anything about it. */
export function schemaAt(schema: JsonSchema | undefined, path: readonly PathPart[]): JsonSchema | undefined {
  let s = schema;
  for (const p of path) {
    if (!s) return undefined;
    s = typeof p === "number" ? s.items : s.properties?.[p];
  }
  return s;
}

/** Every value that does not fit the schema, and every required key that is missing (reported on its parent). */
export function validate(value: unknown, schema: JsonSchema | undefined): SchemaIssue[] {
  const issues: SchemaIssue[] = [];
  const walk = (v: unknown, s: JsonSchema | undefined, path: PathPart[]) => {
    if (!s) return;
    const types = typesOf(s);
    if (types.length && !accepts(types, v)) {
      issues.push({ path, id: pathId(path), kind: "type", message: `Expected ${types.join(" or ")}, got ${typeOf(v)}` });
      return;
    }
    if (s.enum && !s.enum.some((e) => e === v)) issues.push({ path, id: pathId(path), kind: "enum", message: `Expected one of ${s.enum.map((e) => JSON.stringify(e)).join(", ")}` });
    if (isContainer(typeOf(v))) {
      if (Array.isArray(v)) v.forEach((item, i) => walk(item, s.items, [...path, i]));
      else {
        const missing = (s.required ?? []).filter((k) => !(k in (v as Record<string, unknown>)));
        if (missing.length) issues.push({ path, id: pathId(path), kind: "required", message: `Missing required ${missing.length === 1 ? "key" : "keys"}: ${missing.join(", ")}` });
        for (const [k, c] of Object.entries(v as Record<string, unknown>)) walk(c, s.properties?.[k], [...path, k]);
      }
    }
  };
  walk(value, schema, []);
  return issues;
}

/** "updated_by" for a path of ["updated_by"]; "items[1].qty" deeper; "(root)" for the root. */
export function pathLabel(path: readonly PathPart[]): string {
  if (!path.length) return "(root)";
  return path.map((p, i) => (typeof p === "number" ? `[${p}]` : i ? `.${p}` : p)).join("");
}
