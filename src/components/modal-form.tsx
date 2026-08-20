"use client";

import { useState } from "react";
import { GhostButton } from "./ui";

export function ModalForm({
  title,
  trigger,
  children,
}: {
  title: string;
  trigger: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <GhostButton type="button" onClick={() => setOpen(true)}>
        {trigger}
      </GhostButton>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-stone-900/40 p-4 pt-20">
          <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-[#f4efe6] p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-xl">{title}</h2>
              <button
                type="button"
                className="text-sm text-stone-500"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
            </div>
            {children}
          </div>
        </div>
      ) : null}
    </>
  );
}
