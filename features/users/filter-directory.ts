import type { UserDocument } from "@/lib/firebase/schemas";
import type { UserStatusFilter } from "./types";
import { localPhone } from "./phone";

function searchKey(value: string) {
  return value
    .trim()
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function filterDirectory(
  users: UserDocument[],
  search: string,
  statusFilter: UserStatusFilter,
) {
  const term = searchKey(search);

  const phoneTerm = localPhone(term);
  return users.filter((user) => {
    if (statusFilter !== "all" && user.status !== statusFilter) return false;
    if (!term) return true;

    if (phoneTerm && localPhone(user.phoneNumber).includes(phoneTerm))
      return true;
    return [user.fullName, user.email, user.phoneNumber].some((value) =>
      searchKey(value).includes(term),
    );
  });
}
