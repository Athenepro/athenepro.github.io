import type { ComponentPropsWithoutRef, CSSProperties } from "react";

const frameStyles: CSSProperties = {
  boxSizing: "border-box",
  width: "100%",
  maxWidth: "80rem",
  marginInline: "auto",
  paddingInline: "clamp(1rem, 4vw, 2rem)",
  paddingBlock: "1.5rem",
};

export function Container({
  style,
  ...props
}: ComponentPropsWithoutRef<"div">) {
  return <div {...props} style={{ ...frameStyles, ...style }} />;
}
