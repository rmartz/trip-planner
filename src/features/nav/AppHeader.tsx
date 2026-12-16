"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, MenuIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AppHeaderView } from "./AppHeaderView";
import { AppDrawerView, type AppDrawerViewProps } from "./AppDrawerView";
import { APP_HEADER_COPY } from "./AppHeader.copy";
import { NotificationBell } from "./NotificationBell";

interface AppHeaderHomeProps {
  variant: "home";
  title: string;
  subtitle?: string;
  unreadCount?: number;
  drawerProps: AppDrawerViewProps;
}

interface AppHeaderDrilledProps {
  variant: "drilled";
  title: React.ReactNode;
  subtitle?: string;
  /** The parent route the back arrow links to, one level up in the app. */
  backHref: string;
  /** The parent's name, read out as "Back to {backLabel}". */
  backLabel: string;
  rightSlot?: React.ReactNode;
}

export type AppHeaderProps = AppHeaderHomeProps | AppHeaderDrilledProps;

export function AppHeader(props: AppHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const router = useRouter();

  return props.variant === "drilled" ? (
    <AppHeaderView
      title={props.title}
      subtitle={props.subtitle}
      leftSlot={
        <Link
          href={props.backHref}
          className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
          aria-label={APP_HEADER_COPY.ariaLabelBackTo(props.backLabel)}
          title={APP_HEADER_COPY.ariaLabelBackTo(props.backLabel)}
        >
          <ArrowLeftIcon />
        </Link>
      }
      rightSlot={props.rightSlot}
    />
  ) : (
    <>
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="bg-background"
        >
          <SheetTitle className="sr-only">
            {APP_HEADER_COPY.navigationSheetTitle}
          </SheetTitle>
          <AppDrawerView
            {...props.drawerProps}
            onNavigate={() => {
              setDrawerOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>
      <AppHeaderView
        title={props.title}
        subtitle={props.subtitle}
        leftSlot={
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => {
              setDrawerOpen(true);
            }}
            aria-label={APP_HEADER_COPY.ariaLabelOpenMenu}
          >
            <MenuIcon />
          </Button>
        }
        rightSlot={
          <NotificationBell
            unreadCount={props.unreadCount ?? 0}
            onClick={() => {
              router.push("/notifications");
            }}
          />
        }
      />
    </>
  );
}
