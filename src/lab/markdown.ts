// The lab's files: YAML frontmatter with the values, then text with the reasons.
import { parse } from "yaml";

export type Fields = Readonly<Record<string, unknown>>;

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function frontmatter(text: string): Fields {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  if (match === null) throw new Error("the file must start with frontmatter between two --- lines");
  const fields: unknown = parse(match[1]);
  if (!isFields(fields)) throw new Error("the frontmatter must be a list of names and values");
  return fields;
}

export function numberField(fields: Fields, name: string): number {
  const value = fields[name];
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${name} must be a number`);
  return value;
}

export function textField(fields: Fields, name: string): string {
  const value = fields[name];
  if (typeof value !== "string" || value === "") throw new Error(`${name} must be text`);
  return value;
}

export function groupField(fields: Fields, name: string): Fields {
  const value = fields[name];
  if (!isFields(value)) throw new Error(`${name} must be a group of values`);
  return value;
}
