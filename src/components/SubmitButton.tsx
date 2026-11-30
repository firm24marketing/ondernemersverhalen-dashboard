"use client";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { IconCheck } from "./icons";

/** Opslaan-knop met "Bezig…" en daarna kort "Opgeslagen". */
export function SubmitButton({ children = "Opslaan", className = "btn", pendingText = "Bezig…" }: {
  children?: React.ReactNode; className?: string; pendingText?: string;
}) {
  const { pending } = useFormStatus();
  const was = useRef(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (was.current && !pending) {
      setSaved(true);
      const t = setTimeout(() => setSaved(false), 2000);
      return () => clearTimeout(t);
    }
    was.current = pending;
  }, [pending]);
  return (
    <button className={className} disabled={pending}>
      {pending ? pendingText : saved ? <><IconCheck className="h-4 w-4" /> Opgeslagen</> : children}
    </button>
  );
}

/** Knop die eerst om bevestiging vraagt (tweede klik), zonder browser-pop-up. */
export function ConfirmButton({ children, confirmText = "Zeker weten?", className = "" }: {
  children: React.ReactNode; confirmText?: string; className?: string;
}) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  return (
    <button
      className={`${className} ${armed ? "font-semibold text-rose-700" : ""}`}
      disabled={pending}
      onClick={(e) => { if (!armed) { e.preventDefault(); setArmed(true); } }}
    >
      {pending ? "Bezig…" : armed ? confirmText : children}
    </button>
  );
}
