import { text } from "../../shared/text";

export function downloadJson(filename: string, value: unknown) {
  const link = document.createElement("a"),
    blob = new Blob([JSON.stringify(value, null, 2)], {
      type: "application/json",
    });
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function readJson(file: File) {
  return JSON.parse(await file.text()) as unknown;
}
