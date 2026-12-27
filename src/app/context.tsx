import { createContext } from "preact";
import { useContext } from "preact/hooks";
import type { ComponentChildren, JSX } from "preact";
import { mount } from "./needs.ts";
import type { Available, Key, Mountable } from "./needs.ts";

const Ctx = createContext<Available>({});

export function Provide(props: { values: Available; children: ComponentChildren }): JSX.Element {
  const inherited = useContext(Ctx);
  return (
    <Ctx.Provider value={{ ...inherited, ...props.values }}>
      {props.children}
    </Ctx.Provider>
  );
}

export function Mount<N extends Key, W extends Key = never>(props: { item: Mountable<N, W> }): ComponentChildren {
  return mount(props.item, useContext(Ctx));
}
