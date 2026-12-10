"use client";

/**
 * V6e (V6.0 section 10, criterion 21): Move to step N. One field and Move take a step to any position in one move; it
 * is the step Inspector's Position section, and Overview's Move to… where a drag is not offered (touch).
 *
 * - The field is text with a numeric keyboard, not a number input: nothing changes the number by scrolling or by the
 *   arrow keys, and anything typed is read once, when Move is pressed or Enter is.
 * - A number outside the journey is refused with the range, in words tied to the field, and focus goes to the field to
 *   put it right. The step's own number says so instead, and moves nothing.
 * - After a move, focus stays on the control used: Move, or the field after Enter. What happened is said by the caller's
 *   status region, which outlives this form.
 * - No keyboard shortcut is added: Alt+← and Alt+→ belong to the browser's history.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { movedWords, positionFrom } from "./model";

export function MoveTo({
  at,
  total,
  onMoveTo,
  say,
  testIds,
  focusFirst,
  label = "Move to step",
  children,
}: {
  /** The step's zero-based position now. */
  at: number;
  total: number;
  /** Resolves true once the move is saved. */
  onMoveTo: (to: number) => Promise<boolean>;
  /** Say something in the caller's status region. */
  say: (words: string) => void;
  testIds: { field: string; move: string; error: string };
  /** Put focus in the field when the form appears (Overview's Move to…). */
  focusFirst?: boolean;
  label?: string;
  /** More buttons beside Move (Overview's Cancel). */
  children?: ReactNode;
}) {
  const ids = useId();
  const field = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (focusFirst) field.current?.focus();
  }, [focusFirst]);
  const submit = async () => {
    const read = positionFrom(typed, total, at);
    if (!read.ok) {
      if (read.same) {
        setError(null);
        say(read.message);
      } else {
        setError(read.message);
        field.current?.focus();
      }
      return;
    }
    setError(null);
    const saved = await onMoveTo(read.to);
    if (saved) {
      setTyped("");
      say(movedWords(read.to, total));
    } else say("The move wasn’t saved. The step is where it was.");
  };
  return (
    <form
      className="bw-moveto"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label className="bw-moveto__label" htmlFor={`${ids}-field`}>
        {label}
      </label>
      <span className="bw-moveto__row">
        <input
          ref={field}
          id={`${ids}-field`}
          className="bw-input bw-moveto__field"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          enterKeyHint="go"
          value={typed}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${ids}-of ${ids}-error` : `${ids}-of`}
          onChange={(e) => {
            setTyped(e.target.value);
            if (error) setError(null);
          }}
          data-testid={testIds.field}
        />
        <span className="bw-moveto__of" id={`${ids}-of`}>
          of {total}
        </span>
        <button type="submit" className="sh-btn" data-testid={testIds.move}>
          Move
        </button>
        {children}
      </span>
      {error && (
        <span className="bw-error bw-moveto__error" id={`${ids}-error`} data-testid={testIds.error}>
          {error}
        </span>
      )}
    </form>
  );
}
