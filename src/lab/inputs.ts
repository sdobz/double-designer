// Everything that goes into a trial: a procedure, with the contents of every file it names.
import { frontmatter, groupField, textField, type Fields } from "./markdown.ts";

export interface Configuration { readonly name: string; readonly fields: Fields }
export interface Inputs {
  readonly experiment: Configuration;
  readonly parts: Readonly<Record<string, Configuration>>;
  readonly control: Configuration;
  readonly values: Fields; // the experiment's parameters
}

function sameNames(what: string, actual: readonly string[], expected: readonly string[]): void {
  for (const name of expected) if (!actual.includes(name)) throw new Error(`${what} must name a ${name}`);
  for (const name of actual) if (!expected.includes(name)) throw new Error(`${what} names a ${name}, which the assembly doesn't have`);
}

// Every other variant of a control is hardware.
export function isSimulated(control: Configuration): boolean {
  return textField(control.fields, "variant") === "simulated";
}

// `read` gives the text of a file, by its path inside the assembly's folder.
export function readInputs(procedureName: string, read: (path: string) => string): Inputs {
  const fieldsOf = (path: string): Fields => {
    const text = read(path);
    try {
      return frontmatter(text);
    } catch (error) {
      throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  const load = (folder: string, name: string): Configuration => ({ name, fields: fieldsOf(`${folder}/${name}.md`) });

  const procedure = fieldsOf(`procedures/${procedureName}.md`);
  const partNames = fieldsOf("assembly.md").parts;
  if (!Array.isArray(partNames)) throw new Error("assembly.md: parts must be a list of names");
  const chosen = groupField(procedure, "parts");
  sameNames("parts", Object.keys(chosen), partNames.map(String));
  const control = load("control", textField(procedure, "control"));

  // Hardware can't become what a procedure asks for, so it says what is fitted.
  if (!isSimulated(control)) {
    const fitted = groupField(control.fields, "fitted");
    sameNames("fitted", Object.keys(fitted), partNames.map(String));
    for (const part of Object.keys(chosen)) {
      if (chosen[part] !== fitted[part]) {
        throw new Error(`${control.name} has the ${part} ${String(fitted[part])} fitted, not ${String(chosen[part])}`);
      }
    }
  }
  return {
    experiment: load("experiments", textField(procedure, "experiment")),
    parts: Object.fromEntries(Object.keys(chosen).map((part) => [part, load(`parts/${part}`, textField(chosen, part))])),
    control,
    values: groupField(procedure, "values"),
  };
}
