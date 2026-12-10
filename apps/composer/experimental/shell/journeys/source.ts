/**
 * V6b (V6.0 section 4): what a journey's step card says about where its screen came from. A step showing one of the
 * design system's examples says so, as "Example · shadcn/ui"; one an outline filled with a suggestion says "Suggested
 * example · shadcn/ui" for the session (session.ts). A kept screen says nothing here: it is the project's own.
 *
 * Build's workspace provides it for the journey on the stage; the strip, Overview and the Inspector's step card read it.
 */
import { createContext } from "react";
import type { Screen } from "./screens";

export const StepSource = createContext<(stepId: string, screen: Screen | null) => string | null>(() => null);
