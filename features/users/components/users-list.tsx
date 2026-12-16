import {
  Box,
  Button,
  Group,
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
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import type { UserDocument } from "@/lib/firebase/schemas";
import type { UserStatusFilter } from "../types";
import { UserAvatar } from "./user-avatar";
import { UserStatusBadge } from "./user-status-badge";
import classes from "./users-list.styles.module.css";
import { uiTokens } from "@/styles/theme";

type UsersListProps = {
  users: UserDocument[];
  total: number;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: UserStatusFilter;
  onStatusFilterChange: (value: UserStatusFilter) => void;
  onSelect: (user: UserDocument) => void;
  onCreate: () => void;
  searchInputRef?: Ref<HTMLInputElement>;
};

export function UsersList({
  users,
  total,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onSelect,
  onCreate,
  searchInputRef,
}: UsersListProps) {
  const { t } = useTranslation();

  return (
    <Box className={classes.listPane}>
      <div className={classes.listHeader}>
        <div className={classes.listControls}>
          <TextInput
            ref={searchInputRef}
            value={search}
            onChange={(event) => onSearchChange(event.currentTarget.value)}
            placeholder={t("users.search")}
            aria-label={t("users.search")}
            leftSection={
              <Search size={uiTokens.icons.control} aria-hidden="true" />
            }
            radius="md"
            className={classes.searchInput}
          />
          <SegmentedControl
            fullWidth
            size="xs"
            value={statusFilter}
            onChange={(value) =>
              onStatusFilterChange(value as UserStatusFilter)
            }
            aria-label={t("users.filterLabel")}
            className={classes.statusFilter}
            data={[
              { value: "all", label: t("users.filters.all") },
              { value: "active", label: t("users.filters.active") },
              { value: "inactive", label: t("users.filters.inactive") },
            ]}
          />
        </div>
        <Text size="xs" c="dimmed">
          {t("users.count", { count: total })}
        </Text>
      </div>

      <ScrollArea className={classes.listScroll} type="auto">
        <Stack component="ul" className={classes.list} gap="xxs">
          {users.map((user) => (
            <Box component="li" key={user.uid}>
              <UnstyledButton
                className={classes.listItem}
                onClick={() => onSelect(user)}
              >
                <Group gap="sm" wrap="nowrap" align="center">
                  <UserAvatar fullName={user.fullName} size="md" />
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
          ))}
        </Stack>

        {total === 0 ? (
          <Stack
            align="center"
            justify="center"
            gap="sm"
            p="xl"
            className={classes.emptyState}
          >
            <ThemeIcon
              size={uiTokens.iconTiles.empty}
              radius="xl"
              variant="light"
              color="accent"
            >
              <Users size={uiTokens.icons.empty} aria-hidden="true" />
            </ThemeIcon>
            <Title order={2} size="h3" ta="center">
              {t("users.empty.title")}
            </Title>
            <Text
              c="dimmed"
              size="sm"
              ta="center"
              maw={uiTokens.layout.emptyStateMaxWidth}
            >
              {t("users.empty.description")}
            </Text>
            <Button
              leftSection={
                <Plus size={uiTokens.icons.control} aria-hidden="true" />
              }
              onClick={onCreate}
            >
              {t("users.empty.action")}
            </Button>
          </Stack>
        ) : users.length === 0 ? (
          <Text c="dimmed" size="sm" ta="center" p="md">
            {t("users.noMatches")}
          </Text>
        ) : null}
      </ScrollArea>
    </Box>
  );
}
