import type { MouseEvent as ReactMouseEvent } from "react";
import type { Box } from "./place";

/** The box of a control a pointer pressed; null for a keyboard's or an assistive technology's click (`detail` 0). */
export const pressedBox = (e: ReactMouseEvent<HTMLElement>): Box | null => (e.detail > 0 ? e.currentTarget.getBoundingClientRect() : null);
