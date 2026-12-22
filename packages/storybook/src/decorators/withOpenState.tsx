import { createContext, useContext, useState, type ReactNode } from "react";
import type { Decorator } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";

/** The story's open state, and a setter that changes it at once and records it in the `open` arg. */
export type OpenState = readonly [open: boolean, setOpen: (open: boolean) => void];

const OpenStateContext = createContext<OpenState | null>(null);

/** The open state shown, the Storybook args it last followed, and the value the story last requested. */
interface Snapshot {
  /** Whether the overlay is shown. */
  open: boolean;
  /** The args object of the Storybook render this state last followed. */
  args: object;
  /** The value the story last set, until a Storybook render reads it back. */
  requested: boolean | undefined;
}

/**
 * Shows `children` with an open state that follows the story's `open` arg.
 *
 * Storybook re-renders a story after each args update, but queues that render while an
 * earlier one is still running its accessibility check. Keeping the state in React lets the
 * overlay open and close at once. While a requested value is unconfirmed, renders that read
 * args from before the request are ignored, so they can't briefly undo it.
 */
function OpenStateScope({
  open,
  args,
  onOpenChange,
  children,
}: {
  open: boolean;
  args: object;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const [snapshot, setSnapshot] = useState<Snapshot>({ open, args, requested: undefined });
  let current = snapshot;
  if (snapshot.args !== args) {
    const { requested } = snapshot;
    current =
      requested === undefined
        ? { open, args, requested }
        : { open: snapshot.open, args, requested: open === requested ? undefined : requested };
    setSnapshot(current);
  }
  const setOpen = (next: boolean) => {
    setSnapshot((previous) => ({ ...previous, open: next, requested: next }));
    onOpenChange(next);
  };
  return (
    <OpenStateContext.Provider value={[current.open, setOpen]}>
      {children}
    </OpenStateContext.Provider>
  );
}

/**
 * Keeps the story's `open` arg in React state, so its overlay opens and closes without
 * waiting for Storybook to re-render. Read the state with {@link useOpenState}.
 */
export const withOpenState: Decorator = (Story) => {
  const [args, updateArgs] = useArgs<{ open?: boolean }>();
  return (
    <OpenStateScope
      open={Boolean(args.open)}
      args={args}
      onOpenChange={(open) => updateArgs({ open })}
    >
      <Story />
    </OpenStateScope>
  );
};

/**
 * Returns the story's open state from {@link withOpenState}.
 *
 * Call it from a render function that uses no Storybook hooks, so the render can also use
 * React state.
 *
 * @throws `Error` if the story doesn't use the {@link withOpenState} decorator.
 */
export function useOpenState(): OpenState {
  const state = useContext(OpenStateContext);
  if (!state) throw new Error("useOpenState needs the withOpenState decorator.");
  return state;
}
