import { Blob as NodeBlob } from "node:buffer";
import { afterEach, vi } from "vitest";
import { Timestamp } from "firebase/firestore";
import type { UserDocument } from "@/lib/firebase/schemas";

export const clientProfile: UserDocument = {
  uid: "profile-1",
  fullName: "Ana Pérez",
  age: 34,
  phoneNumber: "3001234567",
  email: "ana@example.com",
  gender: "female",
  emergencyContactName: "Luis Pérez",
  emergencyContactPhone: "3007654321",
  status: "active",
  createdAt: Timestamp.fromMillis(1700000000000),
  updatedAt: Timestamp.fromMillis(1700000000000),
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// Keep the real pagination, currency formatting, PDF and ZIP writers. Replace
// only the browser's drawing, image decoding and file delivery boundaries.
export function reportBrowser(characterWidth = 12) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.stubGlobal("Blob", NodeBlob);
  const text: string[] = [];
  const pages: string[][] = [];
  const files: Blob[] = [];
  const names: string[] = [];
  const drawImage = vi.fn();
  const pixels = new Uint8ClampedArray([255, 0, 0, 255]);
  const revoke = vi.fn();
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL(blob: Blob) {
        files.push(blob);
        return "blob:test-report";
      }
      static revokeObjectURL = revoke;
    },
  );
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = 600;
      naturalHeight = 800;
      onload?: () => void;
      onerror?: () => void;
      set src(value: string) {
        if (value.includes("broken")) this.onerror?.();
        else this.onload?.();
      }
    },
  );
  const noop = () => undefined;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    function (this: HTMLCanvasElement) {
      return {
        canvas: this,
        measureText: (value: string) => ({
          width: Array.from(value).length * characterWidth,
        }),
        fillText: (value: string) => text.push(value),
        getImageData: () => ({ data: pixels }),
        putImageData: noop,
        drawImage,
        fillRect: noop,
        save: noop,
        restore: noop,
        beginPath: noop,
        closePath: noop,
        moveTo: noop,
        lineTo: noop,
        arcTo: noop,
        arc: noop,
        clip: noop,
        fill: noop,
        stroke: noop,
        roundRect: noop,
        setLineDash: noop,
      } as unknown as CanvasRenderingContext2D;
    },
  );
  let offset = 0;
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    (done, type) => {
      pages.push(text.slice(offset));
      offset = text.length;
      done(new Blob([new Uint8Array([255, 216, 255, 217])], { type }));
    },
  );
  return { text, pages, files, names, pixels, drawImage, revoke };
}
