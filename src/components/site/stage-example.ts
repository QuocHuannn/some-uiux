import { createContext } from "react";

/** The number of the example on stage, for what stands beside it (TakeIt); undefined where there is no stage. */
export const StageExample = createContext<number | undefined>(undefined);
