import type { SelectProps } from "@mantine/core";
// Exercise the nullable Select callback independently of dropdown interactions.
export function clearableSelect(core: typeof import("@mantine/core")) {
  const Select = Object.assign(
    ({ value, onChange }: SelectProps) => (
      <button
        type="button"
        aria-label={"Clear " + (value || "empty")}
        onClick={() => onChange?.(null, null)}
      >
        {value || "empty"}
      </button>
    ),
    { extend: core.Select.extend },
  );
  return { ...core, Select };
}
