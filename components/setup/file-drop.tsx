"use client";
import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { field } from "@/components/ui";

export function FileDrop({ kind, onParsed }: { kind: "calendar" | "timetable"; onParsed: (data: unknown) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [over, setOver] = useState(false);

  async function upload(file: File) {
    setState("loading");
    setMsg(file.name);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", kind);
    fd.append("note", note);
    try {
      const res = await fetch("/api/parse", { method: "POST", body: fd });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json) {
        const error = json && typeof json.error === "string" ? json.error : "Upload failed";
        throw new Error(error);
      }
      onParsed(json.data);
      setState("done");
      setMsg(`Read ${file.name}. Check the details below.`);
    } catch (e) {
      setState("error");
      setMsg(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  const Icon = state === "loading" ? Loader2 : state === "done" ? CheckCircle2 : state === "error" ? AlertCircle : FileUp;

  return (
    <div className="space-y-2">
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className={cn(field, "w-full")}
        placeholder={kind === "calendar" ? "Optional: e.g. B.Tech 3rd year, odd semester" : "Optional: e.g. Section A, batch B2"}
      />
      <div
        role="button" tabIndex={0}
        aria-disabled={state === "loading"}
        onClick={() => state !== "loading" && inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer.files[0];
          if (f && state !== "loading") upload(f);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-center transition-colors",
          over ? "border-violet-400 bg-violet-500/10" : "border-white/15 hover:border-white/30",
        )}
      >
        <Icon className={cn("size-6 text-violet-400", state === "loading" && "animate-spin")} />
        <p className="text-sm">
          {state === "loading" ? `Reading ${msg}…` : `Drop your ${kind} here or click to upload`}
        </p>
        <p className="text-xs text-neutral-500">PDF, PNG, JPG or WebP · up to 4 MB</p>
        <input
          ref={inputRef} type="file" hidden
          accept="application/pdf,image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
      </div>
      {(state === "done" || state === "error") && (
        <p className={cn("text-xs", state === "error" ? "text-red-400" : "text-emerald-400")}>{msg}</p>
      )}
    </div>
  );
}