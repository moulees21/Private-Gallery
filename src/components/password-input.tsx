"use client";

import { useId, useLayoutEffect, useState } from "react";

/** Password box with an eye button to show or hide what was typed. */
export function PasswordInput({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  // Hide again when the page is left.
  useLayoutEffect(() => () => setVisible(false), []);

  return (
    <div className="label">
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <input {...props} id={id} type={visible ? "text" : "password"} className="field pr-12" autoCapitalize="none" spellCheck={false} />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute top-0 right-0 flex h-full w-12 cursor-pointer items-center justify-center rounded-2xl text-ink/70 hover:text-ink"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M4 4l16 16" />}
          </svg>
        </button>
      </div>
    </div>
  );
}
