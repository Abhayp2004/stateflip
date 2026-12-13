import { useContext, type ReactElement } from 'react';
import {
  DEFAULT_MODIFIERS,
  FORCED_STATES,
  type ForcedState,
  type Modifiers,
} from '../core/types';
import { ActiveProvider } from '../react/ActiveProvider';
import { StoreContext, useIsomorphicLayoutEffect } from '../react/context';

/** Shape of `parameters.stateflip` on a story. */
export interface StateFlipStoryParameters {
  /** Component id (from useUIState or StateBoundary) to forced state. */
  overrides?: Record<string, ForcedState>;
  /** Only the modifiers you want to change; the rest use defaults. */
  modifiers?: Partial<Modifiers>;
  /** Show the StateFlip panel in the story canvas. Default false. */
  overlay?: boolean;
}

function Apply({ params }: { params: StateFlipStoryParameters }) {
  const store = useContext(StoreContext);
  const key = JSON.stringify([params.overrides, params.modifiers]);
  useIsomorphicLayoutEffect(() => {
    store?.hydrate({
      overrides: params.overrides ?? {},
      modifiers: { ...DEFAULT_MODIFIERS, ...params.modifiers },
    });
    // `key` is the content of `params`, so a new object with the same data does not re-apply.
  }, [store, key]);
  return null;
}

/**
 * Storybook decorator: forces the states in `parameters.stateflip`. Works in static
 * Storybook builds (NODE_ENV=production) because it is opt-in and never reads persistence.
 */
export function withStateFlip(
  Story: () => ReactElement,
  context: { parameters: Record<string, unknown> },
): ReactElement {
  const params = (context.parameters.stateflip ?? {}) as StateFlipStoryParameters;
  return (
    <ActiveProvider persist={false} overlay={params.overlay === true}>
      <Apply params={params} />
      <Story />
    </ActiveProvider>
  );
}

/** `export const Empty = stateStory('user-list', 'empty')` */
export function stateStory(
  id: string,
  state: ForcedState,
  extra: StateFlipStoryParameters = {},
) {
  return {
    name: state[0]!.toUpperCase() + state.slice(1),
    parameters: {
      stateflip: { ...extra, overrides: { ...extra.overrides, [id]: state } },
    },
  };
}

/** One story per state: `const { Loading, Empty, Error } = stateStories('user-list')` */
export function stateStories(id: string, states: readonly ForcedState[] = FORCED_STATES) {
  const out: Record<string, ReturnType<typeof stateStory>> = {};
  for (const state of states)
    out[state[0]!.toUpperCase() + state.slice(1)] = stateStory(id, state);
  return out;
}

/** A story for any saved combination, e.g. `scenarioStory('RTL + empty', { ... })`. */
export function scenarioStory(name: string, params: StateFlipStoryParameters) {
  return { name, parameters: { stateflip: params } };
}
