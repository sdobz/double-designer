// How an assembly is operated and read, whether it is simulated or real. Names carry their units, as in `motorCurrentA`.
export type Command = Readonly<Record<string, number>>;
export type Reading = Readonly<Record<string, number>>;

export interface Control<C extends Command = Command, R extends Reading = Reading> {
  start(): Promise<R>;
  // Holds a command for a while, then reads the assembly. A simulation computes that time; hardware waits.
  step(command: C, seconds: number): Promise<R>;
  stop(): Promise<void>; // safe to call at any time, and more than once
}
