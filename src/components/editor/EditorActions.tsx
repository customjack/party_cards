import { Download, Save, Upload } from "lucide-react";

export function EditorActions({
  locked,
  dirty,
  file,
  multiple = false,
  onImport,
  onExport,
  onSave,
}: {
  locked: boolean;
  dirty: boolean;
  file: React.RefObject<HTMLInputElement | null>;
  multiple?: boolean;
  onImport: (files: File[]) => void;
  onExport: () => void;
  onSave: () => void;
}) {
  return (
    <div className="button-row">
      <input
        ref={file}
        hidden
        type="file"
        accept="application/json,.json"
        multiple={multiple}
        onChange={(event) => {
          const selected = Array.from(event.target.files ?? []);
          if (selected.length) void onImport(selected);
          event.target.value = "";
        }}
      />
      <button
        className="button secondary"
        onClick={() => file.current?.click()}
      >
        <Upload /> Import
      </button>
      <button className="button secondary" onClick={onExport}>
        <Download /> Export
      </button>
      <button
        className="button primary"
        disabled={locked || !dirty}
        onClick={onSave}
      >
        <Save /> Save
      </button>
    </div>
  );
}
