import { useState } from "react";
import { Skeleton, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import classes from "./rating-preview.styles.module.css";

export function RatingPreview({
  src,
  alt,
  eager,
  onOrientation,
}: {
  src: string;
  alt: string;
  eager?: boolean;
  onOrientation?: (orientation: "portrait" | "landscape") => void;
}) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  if (status === "failed")
    return (
      <Text size="xs" className={classes.unavailable}>
        {t("ratings.export.imageUnavailable")}
      </Text>
    );
  return (
    <>
      {status === "loading" && (
        <Skeleton className={classes.skeleton} aria-hidden="true" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={status === "ready" ? classes.loaded : classes.loading}
        onLoad={({ currentTarget: image }) => {
          if (image.naturalWidth && image.naturalHeight)
            onOrientation?.(
              image.naturalWidth >= image.naturalHeight
                ? "landscape"
                : "portrait",
            );
          setStatus("ready");
        }}
        onError={() => setStatus("failed")}
      />
    </>
  );
}
