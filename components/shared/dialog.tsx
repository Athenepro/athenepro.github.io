import { Banner } from "@/components/shared/banner";
import type { ReactNode } from "react";
import {
  Activity,
  ChartNoAxesCombined,
  ClipboardList,
  GitCompareArrows,
  ReceiptText,
  SlidersHorizontal,
  Trash2,
  UserRound,
  UserRoundPen,
  UserRoundPlus,
  Wallet,
} from "lucide-react";
import { uiTokens } from "@/styles/theme";
const icons = {
  profile: UserRound,
  create: UserRoundPlus,
  edit: UserRoundPen,
  payment: Wallet,
  receipt: ReceiptText,
  rating: Activity,
  evaluation: ClipboardList,
  compare: GitCompareArrows,
  overview: ChartNoAxesCombined,
  settings: SlidersHorizontal,
  removeUser: Trash2,
  removePayment: Trash2,
  removeRating: Trash2,
};

export function DialogTitle({
  kind,
  children,
}: {
  kind: keyof typeof icons;
  children: ReactNode;
}) {
  const Icon = icons[kind];
  return (
    <>
      <Banner location={kind} />
      <span
        aria-hidden="true"
        data-dialog-icon={kind}
        data-danger={kind.startsWith("remove") || undefined}
      >
        <Icon size={uiTokens.icons.feature} />
      </span>
      <span>{children}</span>
    </>
  );
}
