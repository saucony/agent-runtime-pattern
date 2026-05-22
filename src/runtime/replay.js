import { applyEvent, createInitialState } from "./state-machine.js";

export function replayEvents(events) {
  return events.reduce((state, event) => applyEvent(state, event), createInitialState());
}
