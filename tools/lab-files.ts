// Reads the lab's files. Paths inside a file are relative to that file.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { frontmatter, textField, type Fields } from "../src/lab/markdown.ts";

export interface LabFile { readonly path: string; readonly fields: Fields; readonly text: string }

export function readLab(path: string): LabFile {
  const text = readFileSync(path, "utf8");
  try {
    return { path, fields: frontmatter(text), text };
  } catch (error) {
    throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export function follow(from: LabFile, name: string): LabFile {
  return readLab(resolve(dirname(from.path), textField(from.fields, name)));
}
