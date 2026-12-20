"use client";
import { useRef, useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { useAttendance } from "@/lib/store";
import { normalizeSetup } from "@/lib/normalize";
import { Button } from "@/components/ui";

export function ShareBar() {
  const exportSetup = useAttendance((s) => s.exportSetup);
  const importSetup = useAttendance((s) => s.importSetup);
  const resetAll = useAttendance((s) => s.resetAll);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  const download = (full: boolean) => {
    const blob = new Blob([JSON.stringify(exportSetup(full), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = full ? "bunkwise-backup.json" : "bunkwise-setup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImport = async (f: File) => {
    try {
      const data = normalizeSetup(JSON.parse(await f.text()));
      const subjectCount = useAttendance.getState().subjects.length;
      if (subjectCount > 0 && !confirm("Replace all BunkWise data on this device?")) return;
      importSetup(data);
      setMsg("Imported every semester and saved the setup.");
    } catch {
      setMsg("That doesn't look like a BunkWise setup file.");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="ghost" onClick={() => download(false)}><Download className="size-4" /> Share with classmates</Button>
      <Button variant="ghost" onClick={() => download(true)}><Download className="size-4" /> Full backup</Button>
      <Button variant="ghost" onClick={() => fileRef.current?.click()}><Upload className="size-4" /> Import setup</Button>
      <input ref={fileRef} type="file" accept="application/json" hidden
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ""; }} />
      <Button variant="danger" onClick={() => confirm("Clear all BunkWise data on this device?") && resetAll()}>
        <RotateCcw className="size-4" /> Reset
      </Button>
      {msg && <p className="w-full text-xs text-neutral-400">{msg}</p>}
    </div>
  );
}