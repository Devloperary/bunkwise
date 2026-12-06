"use client";
import { useRef, useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { useAttendance, type SetupFile } from "@/lib/store";
import { normalizeAcademic } from "@/lib/normalize";
import { Button } from "@/components/ui";

export function ShareBar() {
  const exportSetup = useAttendance((s) => s.exportSetup);
  const importSetup = useAttendance((s) => s.importSetup);
  const resetAll = useAttendance((s) => s.resetAll);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  const download = () => {
    const blob = new Blob([JSON.stringify(exportSetup(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bunkwise-setup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImport = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as SetupFile;
      if (data?.version !== 2 || !Array.isArray(data.subjects) || !Array.isArray(data.slots)) throw new Error();
      importSetup({ ...data, calendar: normalizeAcademic(data.calendar) });
      setMsg("Imported every semester. Now enter your own attended / conducted numbers.");
    } catch {
      setMsg("That doesn't look like a BunkWise setup file.");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="ghost" onClick={download}><Download className="size-4" /> Export for classmates</Button>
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