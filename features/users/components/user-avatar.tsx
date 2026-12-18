import { Avatar } from "@mantine/core";

export function userInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return initials || "U";
}

export function UserAvatar({
  fullName,
  size = 40,
  color = "accent",
}: {
  fullName: string;
  size?: number | string;
  color?: string;
}) {
  return (
    <Avatar color={color} variant="light" radius="xl" size={size}>
      {userInitials(fullName)}
    </Avatar>
  );
}
