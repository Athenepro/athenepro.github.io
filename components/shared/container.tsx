import type { ComponentPropsWithoutRef } from "react";
import classes from "./container.styles.module.css";

export function Container({
  className,
  ...props
}: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      {...props}
      className={[classes.frame, className].filter(Boolean).join(" ")}
    />
  );
}
