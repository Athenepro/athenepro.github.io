"use client";
import { useState, useRef } from "react";
import { Button, FileButton, Modal, NativeSelect, Title } from "@mantine/core";
import { ImagePlus, Images, Pencil, RotateCcw, Save } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LoadingState } from "@/components/shared/loading-state";
import { uiTokens } from "@/styles/theme";
import { useEditor } from "../use-banners";
import {
  defaultArtwork,
  library,
  dialogs,
  pages,
  positions,
  type Banner,
  type Location,
} from "@/lib/banners";
import { prepareImage, UploadError, uploadTypes } from "../banners";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
import { BannerImage } from "@/components/shared/banner";
import c from "./settings-page.styles.module.css";

const size = uiTokens.icons.action;
function BannerGallery() {
  const { t } = useTranslation();
  const { query, mutation } = useEditor();
  const [id, setId] = useState<Location | null>(null);
  const [draft, setDraft] = useState<Banner | null | undefined>();
  const resetFile = useRef<(() => void) | null>(null);
  const [reading, setReading] = useState(false);
  const [invalid, setInvalid] = useState<
    UploadError["reason"] | "invalid" | null
  >(null);
  const current = id ? query.data?.[id] : undefined;
  const banner = draft === undefined ? current : draft;
  const upload = banner && "image" in banner ? banner : null;
  const selected =
    upload || !id
      ? null
      : banner && "art" in banner
        ? banner.art
        : defaultArtwork(id);
  const busy = reading || mutation.isPending;
  const dirty = draft !== undefined;
  const label = (value: Location) => t(`customization.${value}`);
  function update(value: Banner | null | undefined) {
    mutation.reset();
    setInvalid(null);
    setDraft(value);
  }
  async function choose(file: File | null) {
    if (!file) return;
    resetFile.current?.();
    setReading(true);
    mutation.reset();
    try {
      update(await prepareImage(file));
    } catch (error) {
      setInvalid(error instanceof UploadError ? error.reason : "invalid");
    } finally {
      setReading(false);
    }
  }
  if (!query.data) {
    if (query.isError)
      return (
        <div role="alert">
          <p>{t("customization.loadError")}</p>
          <Button onClick={() => void query.refetch()}>
            {t("common.retry")}
          </Button>
        </div>
      );
    return <LoadingState scope="module" label={t("customization.loading")} />;
  }
  const active = (location: Location) =>
    Boolean(query.data?.[location] || defaultArtwork(location));
  const groups = [
    ["pages", pages.filter(active)],
    ["dialogs", dialogs.filter(active)],
  ] as const;

  function close() {
    if (busy) return;
    setDraft(undefined);
    setInvalid(null);
    setId(null);
  }
  return (
    <>
      {mutation.isSuccess && !id && (
        <p role="status">{t("customization.saved")}</p>
      )}
      {groups
        .filter(([, items]) => items.length > 0)
        .map(([group, items]) => (
          <section key={group} className={c.group}>
            <Title order={3}>{t(`customization.${group}`)}</Title>
            <div className={c.grid}>
              {items.map((value) => (
                <section
                  className={c.card}
                  key={value}
                  aria-label={label(value)}
                >
                  <div className={c.thumbnail}>
                    <BannerImage location={value} banner={query.data[value]} />
                    <Title order={4}>{label(value)}</Title>
                  </div>
                  <div className={c.actions}>
                    <Placement location={value} />
                    <Button
                      variant="subtle"
                      aria-label={
                        t("customization.change") + " · " + label(value)
                      }
                      leftSection={<Pencil aria-hidden size={size} />}
                      onClick={() => {
                        update(undefined);
                        setId(value);
                      }}
                    >
                      {t("customization.change")}
                    </Button>
                  </div>
                </section>
              ))}
            </div>
          </section>
        ))}
      <Modal
        classNames={dialogClasses}
        opened={!!id}
        onClose={close}
        centered
        size="lg"
        title={id ? label(id) : ""}
        closeButtonProps={{ "aria-label": t("customization.close") }}
      >
        {id && (
          <div className={c.editor}>
            <div className={c.preview}>
              <BannerImage location={id} banner={banner} />
              <strong>{label(id)}</strong>
            </div>
            <div className={c.controls}>
              {id === "login" && <p>{t("customization.loginHint")}</p>}
              <strong id="banner-library">{t("customization.library")}</strong>
              <div
                className={c.library}
                role="group"
                aria-labelledby="banner-library"
              >
                {library.map((art) => (
                  <button
                    type="button"
                    key={art}
                    className={c.choice}
                    aria-pressed={selected === art}
                    disabled={busy}
                    onClick={() => {
                      if (art === defaultArtwork(id))
                        update(current ? null : undefined);
                      else
                        update(
                          current && "art" in current && current.art === art
                            ? undefined
                            : { art },
                        );
                    }}
                  >
                    <span className={c.sample}>
                      <BannerImage location={id} banner={{ art }} />
                    </span>
                    <span>{t(`customization.art.${art}`)}</span>
                  </button>
                ))}
              </div>
              {upload && (
                <NativeSelect
                  label={t("customization.position")}
                  disabled={busy}
                  value={upload.position}
                  data={positions.map((value) => ({
                    value,
                    label: t(`customization.${value}`),
                  }))}
                  onChange={(e) => {
                    const position = positions.find(
                      (value) => value === e.currentTarget.value,
                    );
                    if (position) update({ ...upload, position });
                  }}
                />
              )}
              <FileButton
                resetRef={resetFile}
                accept={uploadTypes.join(",")}
                onChange={choose}
              >
                {(props) => (
                  <Button
                    onClick={props.onClick}
                    variant="default"
                    aria-describedby="banner-rules"
                    loading={reading}
                    disabled={busy}
                    leftSection={<ImagePlus size={size} aria-hidden />}
                  >
                    {t("customization.upload")}
                  </Button>
                )}
              </FileButton>
              <p id="banner-rules">{t("customization.format")}</p>
            </div>
            {invalid || mutation.isError ? (
              <p role="alert" className={c.error}>
                {t(
                  invalid ? `customization.${invalid}` : "customization.error",
                )}
              </p>
            ) : null}
            <div className={c.footer}>
              <Button
                variant="subtle"
                disabled={!banner || busy}
                onClick={() => update(current ? null : undefined)}
                leftSection={<RotateCcw size={size} aria-hidden />}
              >
                {t("customization.reset")}
              </Button>
              <div className={c.buttons}>
                {(dirty || invalid) && (
                  <Button
                    variant="default"
                    disabled={busy}
                    onClick={() => update(undefined)}
                  >
                    {t("customization.cancel")}
                  </Button>
                )}
                <Button
                  disabled={!dirty || busy || !!invalid}
                  loading={mutation.isPending}
                  leftSection={<Save size={size} aria-hidden />}
                  onClick={() => {
                    if (draft !== undefined)
                      mutation.mutate(
                        { id, banner: draft },
                        {
                          onSuccess: () => {
                            setDraft(undefined);
                            setId(null);
                          },
                        },
                      );
                  }}
                >
                  {t("customization.save")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  return (
    <div className={c.page}>
      <Title order={1}>{t("nav.settings")}</Title>
      <section className={c.gallery}>
        <div>
          <Title order={2}>
            <Images size={size} aria-hidden />
            {t("customization.banners")}
          </Title>
          <p>{t("customization.intro")}</p>
        </div>
        <BannerGallery />
      </section>
    </div>
  );
}

function Placement({ location }: { location: Location }) {
  const { t } = useTranslation();
  const target =
    location === "login" || location === "sidebar" || location === "summary"
      ? location
      : pages.some((id) => id === location)
        ? "page"
        : "modal";
  return (
    <span
      className={c.map}
      data-placement={target}
      role="img"
      aria-label={t(`customization.map.${target}`)}
    />
  );
}
