"use client";
import {
  Controller,
  useForm,
  useWatch,
  type UseFormReturn,
} from "react-hook-form";
import { useDebouncedCallback } from "@mantine/hooks";
import { useContext, useState, useRef, type ReactNode } from "react";
import { SettingsActions } from "@/components/shared/settings-actions";
import { LoginCover } from "@/components/shared/login-cover";
import {
  Tabs,
  TextInput,
  Button,
  FileButton,
  Modal,
  NativeSelect,
  Title,
} from "@mantine/core";
import { PalettePicker } from "./palette-picker";
import {
  Palette,
  Fingerprint,
  Bell,
  ImagePlus,
  Images,
  Pencil,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { LoadingState } from "@/components/shared/loading-state";
import { uiTokens } from "@/styles/theme";
import { useEditor, BannerQueryContext } from "../use-banners";
import {
  defaultArtwork,
  library,
  dialogs,
  pages,
  positions,
  devices,
  type LoginDevice,
  focusPositions,
  type Visual,
  type Identity,
  type Banners,
  type Slot,
  marks,
  sports,
  type Location,
} from "@/lib/banners";
import { prepareImage, UploadError, uploadTypes } from "../banners";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
import { BrandLogo } from "@/components/shared/brand-logo";
import { BannerImage } from "@/components/shared/banner";
import c from "./settings-page.styles.module.css";

const size = uiTokens.icons.action;
function BannerGallery({ area }: { area: string | null }) {
  const { t } = useTranslation();
  const query = useContext(BannerQueryContext)!;
  const [id, setId] = useState<Slot | null>(null);
  const [saved, setSaved] = useState<Slot | null>(null);
  const label = (value: Slot) => t(`customization.${value}`);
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
    location !== "login" &&
    Boolean(query.data?.[location] || defaultArtwork(location));
  const groups = [
    ["pages", pages.filter(active)],
    ["dialogs", dialogs.filter(active)],
  ] as const;

  return (
    <>
      {saved && area === "cover" && (
        <p role="status">{t("customization.saved")}</p>
      )}
      <ProjectSettings data={query.data}>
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
                      <BannerImage
                        location={value}
                        banner={query.data?.[value]}
                      />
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
                          setSaved(null);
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
      </ProjectSettings>
      {id && (
        <ImageEditor
          id={id}
          current={query.data[id]}
          onClose={(success) => {
            setId(null);
            if (success) setSaved(id);
          }}
        />
      )}
    </>
  );
}
function ProjectSettings({
  children,
  data,
}: {
  children: ReactNode;
  data: Banners;
}) {
  const { t } = useTranslation();
  const defaults = { name: t("app.brandName"), tagline: t("auth.tagline") };
  const texts = useForm<Identity>({
    resetOptions: { keepDirtyValues: true },
    values: {
      name: data.identity?.name || defaults.name,
      tagline: data.identity?.tagline || defaults.tagline,
    },
  });
  const [name, tagline] = useWatch({
    control: texts.control,
    name: ["name", "tagline"],
  });
  return (
    <>
      <Tabs.Panel value="identity">
        <ImageEditor
          id="logo"
          current={data.logo}
          texts={texts}
          defaults={defaults}
        />
      </Tabs.Panel>
      <Tabs.Panel value="cover">
        <div className={c.gallery}>
          <section className={c.login}>
            <div>
              <Title order={2}>
                <Images size={size} aria-hidden />
                {t("customization.coverTitle")}
              </Title>
              <p>
                {t("customization.coverHint")} {t("customization.loginHint")}
              </p>
            </div>
            <ImageEditor
              id="login"
              current={data.login}
              identity={{
                name,
                tagline,
              }}
            />
          </section>
          {children}
        </div>
      </Tabs.Panel>
    </>
  );
}
function CoverPreview({
  identity,
  banner,
  device,
  onDevice,
}: {
  identity?: Identity;
  banner?: Visual | null;
  device: LoginDevice;
  onDevice: (device: LoginDevice) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className={c.devices}>
      <div
        className={c.switcher}
        role="group"
        aria-label={t("customization.preview")}
      >
        {devices.map((kind) => (
          <Button
            key={kind}
            variant={device === kind ? "light" : "subtle"}
            aria-pressed={device === kind}
            onClick={() => onDevice(kind)}
          >
            {t(`customization.${kind}`)}
          </Button>
        ))}
      </div>
      <div className={c.frame} data-view={device}>
        <LoginCover identity={identity} device={device} image={banner} />
      </div>
    </div>
  );
}
function ImageEditor({
  texts,
  defaults,
  identity,
  id,
  current,
  onClose,
}: {
  id: Slot;
  texts?: UseFormReturn<Identity>;
  defaults?: Identity;
  identity?: Identity;
  current?: Visual;
  onClose?: (saved: boolean) => void;
}) {
  const { t } = useTranslation();
  const mutation = useEditor(id);
  const [device, setDevice] = useState<LoginDevice>("mobile");
  const cover = id === "login";
  const [typing, setTyping] = useState(false);
  const resetFile = useRef<(() => void) | null>(null);
  const [reading, setReading] = useState(false);
  const [invalid, setInvalid] = useState<
    UploadError["reason"] | "invalid" | null
  >(null);
  const logo = id === "logo";
  const original = logo ? "pulse" : defaultArtwork(id);
  const choices = logo ? marks : id === "login" ? sports : library;

  // Preserve unsaved changes to the other half of the identity when a write overlaps or fails.
  const pending =
    mutation.isPending || mutation.isError ? mutation.variables : undefined;
  const draft = pending?.banner;
  const banner = draft === undefined ? current : draft;
  const upload = banner && "image" in banner ? banner : null;
  const selected = upload
    ? null
    : banner && "art" in banner
      ? banner.art
      : original;
  const busy = reading || mutation.isPending;
  const canRestore =
    !!banner ||
    !!invalid ||
    (texts && defaults
      ? texts.getValues("name") !== defaults.name ||
        texts.getValues("tagline") !== defaults.tagline
      : false);
  const saveText = useDebouncedCallback(
    (identity: Identity) => {
      setTyping(false);
      persist({ identity });
    },
    { delay: 500, flushOnUnmount: true },
  );
  function persist(changes: { banner?: Visual | null; identity?: Identity }) {
    mutation.mutate(
      { id, ...pending, ...changes },
      {
        onSuccess: (_, saved) => {
          // Acknowledged fields must accept the next edit from another account.
          if (texts && saved.identity && !saveText.isPending()) {
            texts.reset(texts.getValues(), { keepDirtyValues: false });
          }
          onClose?.(true);
        },
      },
    );
  }

  function restore() {
    saveText.cancel();
    setTyping(false);
    setInvalid(null);
    if (texts && defaults) {
      texts.setValue("name", defaults.name, { shouldDirty: true });
      texts.setValue("tagline", defaults.tagline, { shouldDirty: true });
      persist({ banner: null, identity: { name: "", tagline: "" } });
    } else persist({ banner: null });
  }

  function update(value: Visual | null) {
    setInvalid(null);
    persist({ banner: value });
  }
  async function choose(file: File | null) {
    if (!file) return;
    resetFile.current?.();
    setReading(true);
    setInvalid(null);
    try {
      update(await prepareImage(file, logo));
    } catch (error) {
      setInvalid(error instanceof UploadError ? error.reason : "invalid");
    } finally {
      setReading(false);
    }
  }
  const content = (
    <form
      className={c.login}
      onSubmit={(event) => {
        event.preventDefault();
        saveText.flush();
      }}
    >
      {logo && (
        <div className={c.identity}>
          <BrandLogo preview={banner ?? null} />
          <div>
            <Title order={2}>{t("customization.identity")}</Title>
            <p>{t("customization.logoHint")}</p>
          </div>
        </div>
      )}
      <div className={c.editor} data-inline={cover || logo}>
        {texts && defaults && (
          <div className={c.texts}>
            {(["name", "tagline"] as const).map((key) => (
              <Controller
                key={key}
                control={texts.control}
                name={key}
                render={({ field }) => (
                  <TextInput
                    ref={field.ref}
                    name={field.name}
                    value={field.value}
                    onChange={(event) => {
                      field.onChange(event);
                      const values = texts.getValues();
                      const name = values.name.trim(),
                        tagline = values.tagline.trim();
                      setTyping(true);
                      saveText({
                        name: name === defaults.name ? "" : name,
                        tagline: tagline === defaults.tagline ? "" : tagline,
                      });
                    }}
                    onBlur={() => {
                      field.onBlur();
                      saveText.flush();
                      texts.setValue(key, field.value.trim() || defaults[key]);
                    }}
                    label={t(`customization.${key}`)}
                    maxLength={key === "name" ? 28 : 64}
                    placeholder={defaults[key]}
                  />
                )}
              />
            ))}
          </div>
        )}
        {cover ? (
          <CoverPreview
            identity={identity}
            banner={banner}
            device={device}
            onDevice={setDevice}
          />
        ) : !logo ? (
          <div className={c.preview}>
            <BannerImage location={id} banner={banner} />
            <strong>{t(`customization.${id}`)}</strong>
          </div>
        ) : null}
        <div className={c.controls}>
          <strong id={`banner-library-${id}`}>
            {t(logo ? "customization.logoLibrary" : "customization.library")}
          </strong>
          <div
            className={c.library}
            data-library={id}
            role="group"
            aria-labelledby={`banner-library-${id}`}
          >
            {choices.map((art) => (
              <button
                type="button"
                key={art}
                className={c.choice}
                aria-pressed={selected === art}
                disabled={reading}
                onClick={() => {
                  if (art !== selected)
                    update(art === original ? null : { art });
                }}
              >
                {logo ? (
                  <span className={c.logoSample}>
                    <BrandLogo preview={{ art }} />
                  </span>
                ) : (
                  <span className={c.sample}>
                    <BannerImage location={id} banner={{ art }} />
                  </span>
                )}
                <span>{t(`customization.art.${art}`)}</span>
              </button>
            ))}
          </div>
          {upload && !logo && (
            <NativeSelect
              label={
                cover
                  ? t("customization.framing", {
                      device: t(`customization.${device}`),
                    })
                  : t("customization.position")
              }
              disabled={reading}
              value={
                cover
                  ? (upload.framing?.[device] ?? upload.position)
                  : upload.position
              }
              data={(cover ? focusPositions : positions).map((value) => ({
                value,
                label: t(`customization.${value}`),
              }))}
              onChange={(e) => {
                if (cover) {
                  const value = focusPositions.find(
                    (item) => item === e.currentTarget.value,
                  );
                  if (value)
                    update({
                      ...upload,
                      framing: { ...upload.framing, [device]: value },
                    });
                  return;
                }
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
                aria-describedby={`banner-rules-${id}`}
                loading={reading}
                disabled={reading}
                leftSection={<ImagePlus size={size} aria-hidden />}
              >
                {t(logo ? "customization.uploadLogo" : "customization.upload")}
              </Button>
            )}
          </FileButton>
          <p id={`banner-rules-${id}`}>
            {t(logo ? "customization.logoFormat" : "customization.format")}
          </p>
        </div>
      </div>
      {invalid && (
        <p role="alert" className={c.error}>
          {t(`customization.${invalid}`)}
        </p>
      )}
      <SettingsActions
        busy={busy || typing}
        saved={mutation.isSuccess && !invalid}
        canRestore={canRestore && !reading}
        retry={
          mutation.isError && !typing
            ? () => persist(mutation.variables)
            : undefined
        }
        onRestore={restore}
      />
    </form>
  );
  if (cover || logo) return content;
  return (
    <Modal
      classNames={dialogClasses}
      opened
      onClose={() => {
        if (!busy) onClose?.(false);
      }}
      centered
      size="lg"
      title={t(`customization.${id}`)}
      closeButtonProps={{ "aria-label": t("customization.close") }}
    >
      {content}
    </Modal>
  );
}
export function SettingsPage({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const [area, setArea] = useState<string | null>("identity");
  return (
    <div className={c.page}>
      <Title order={1}>{t("nav.settings")}</Title>
      <Tabs value={area} onChange={setArea} keepMounted>
        <Tabs.List className={c.tabs} aria-label={t("nav.settings")}>
          <Tabs.Tab
            value="identity"
            leftSection={<Fingerprint size={size} aria-hidden />}
          >
            {t("customization.tabIdentity")}
          </Tabs.Tab>
          <Tabs.Tab
            value="cover"
            leftSection={<Images size={size} aria-hidden />}
          >
            {t("customization.tabCover")}
          </Tabs.Tab>
          <Tabs.Tab
            value="alerts"
            leftSection={<Bell size={size} aria-hidden />}
          >
            {t("customization.tabAlerts")}
          </Tabs.Tab>
          <Tabs.Tab
            value="palette"
            leftSection={<Palette size={size} aria-hidden />}
          >
            {t("customization.tabPalette")}
          </Tabs.Tab>
        </Tabs.List>
        <div hidden={area === "alerts" || area === "palette"}>
          <div className={c.gallery}>
            <BannerGallery area={area} />
          </div>
        </div>
        <Tabs.Panel value="alerts">
          <div className={c.gallery}>{children}</div>
        </Tabs.Panel>
        <Tabs.Panel value="palette">
          <PalettePicker />
        </Tabs.Panel>
      </Tabs>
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
