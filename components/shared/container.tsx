import type { ComponentPropsWithoutRef } from "react";
import classes from "./container.styles.module.css";

type FrameProps = Pick<
  ComponentPropsWithoutRef<"div">,
  "className" | "children" | "role" | "aria-live" | "aria-label" | "id"
> & { "data-testid"?: string };
export function Container({ className, children, ...props }: FrameProps) {
  return (
    <div
      id={props.id}
      role={props.role}
      aria-label={props["aria-label"]}
      aria-live={props["aria-live"]}
      data-testid={props["data-testid"]}
      className={[classes.frame, className].filter(Boolean).join(" ")}
    >
      {children}
    </div>
  );
}
