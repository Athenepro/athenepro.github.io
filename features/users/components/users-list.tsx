import {
  Box,
  Button,
  Group,
  Paper,
  ScrollArea,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { Plus, Search, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { UserDocument } from "@/lib/firebase/schemas";
import type { UserStatusFilter } from "../types";
import { UserAvatar } from "./user-avatar";
import { UserStatusBadge } from "./user-status-badge";
import classes from "./users-page.module.css";

type UsersListProps = {
  users: UserDocument[];
  total: number;
  selectedUid: string | null;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: UserStatusFilter;
  onStatusFilterChange: (value: UserStatusFilter) => void;
  onSelect: (user: UserDocument) => void;
  onCreate: () => void;
  showEmptyState?: boolean;
  className?: string;
};

export function UsersList({
  users,
  total,
  selectedUid,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onSelect,
  onCreate,
  showEmptyState = true,
  className,
}: UsersListProps) {
  const { t } = useTranslation();

  return (
    <Paper
      withBorder
      radius="lg"
      className={[classes.listPane, className].filter(Boolean).join(" ")}
    >
      <div className={classes.listHeader}>
        <TextInput
          value={search}
          onChange={(event) => onSearchChange(event.currentTarget.value)}
          placeholder={t("users.search")}
          aria-label={t("users.search")}
          leftSection={<Search size={16} aria-hidden="true" />}
          radius="md"
        />
        <SegmentedControl
          fullWidth
          size="xs"
          value={statusFilter}
          onChange={(value) => onStatusFilterChange(value as UserStatusFilter)}
          aria-label={t("users.filterLabel")}
          data={[
            { value: "all", label: t("users.filters.all") },
            { value: "active", label: t("users.filters.active") },
            { value: "inactive", label: t("users.filters.inactive") },
          ]}
        />
        <Text size="xs" c="dimmed">
          {t("users.count", { count: total })}
        </Text>
      </div>

      <ScrollArea className={classes.listScroll} type="auto">
        <Stack component="ul" className={classes.list} gap={4}>
          {users.map((user) => {
            const selected = user.uid === selectedUid;

            return (
              <Box component="li" key={user.uid}>
                <UnstyledButton
                  className={[
                    classes.listItem,
                    selected ? classes.listItemActive : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => onSelect(user)}
                  aria-pressed={selected}
                >
                  <Group gap="sm" wrap="nowrap" align="center">
                    <UserAvatar fullName={user.fullName} size={38} />
                    <div className={classes.listItemBody}>
                      <Group
                        justify="space-between"
                        gap="xs"
                        wrap="nowrap"
                        className={classes.listItemTop}
                      >
                        <Text fw={600} size="sm" truncate>
                          {user.fullName}
                        </Text>
                        <UserStatusBadge status={user.status} />
                      </Group>
                      <Text size="xs" c="dimmed" truncate>
                        {user.email}
                      </Text>
                      <Text size="xs" c="dimmed" truncate>
                        {user.phoneNumber}
                      </Text>
                    </div>
                  </Group>
                </UnstyledButton>
              </Box>
            );
          })}
        </Stack>

        {total === 0 ? (
          showEmptyState ? (
            <Stack
              align="center"
              justify="center"
              gap="sm"
              p="xl"
              mih={360}
              className={classes.emptyState}
            >
              <ThemeIcon size={56} radius="xl" variant="light" color="accent">
                <Users size={28} aria-hidden="true" />
              </ThemeIcon>
              <Title order={2} size="h3" ta="center">
                {t("users.empty.title")}
              </Title>
              <Text c="dimmed" size="sm" ta="center" maw={420}>
                {t("users.empty.description")}
              </Text>
              <Button
                leftSection={<Plus size={16} aria-hidden="true" />}
                onClick={onCreate}
              >
                {t("users.empty.action")}
              </Button>
            </Stack>
          ) : null
        ) : users.length === 0 ? (
          <Text c="dimmed" size="sm" ta="center" p="md">
            {t("users.noMatches")}
          </Text>
        ) : null}
      </ScrollArea>
    </Paper>
  );
}
