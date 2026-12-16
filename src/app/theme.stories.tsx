import type { Meta, StoryObj } from "@storybook/nextjs-vite";

// The Retro Map theme tokens defined in globals.css (#787). Each swatch reads
// its CSS variable, so this story shows what the app actually renders.

const COLOR_TOKENS = [
  "backdrop",
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "warning",
  "warning-foreground",
  "border",
  "input",
  "ring",
  "ink",
  "ink-2",
  "ink-3",
  "ink-4",
  "hairline",
  "teal-2",
  "heat-1",
  "heat-2",
  "heat-3",
  "heat-4",
] as const;

const SURFACES = [
  { background: "background", foreground: "foreground", name: "Paper" },
  { background: "card", foreground: "card-foreground", name: "Card" },
  { background: "muted", foreground: "foreground", name: "Muted" },
  { background: "accent", foreground: "accent-foreground", name: "Accent" },
  {
    background: "primary",
    foreground: "primary-foreground",
    name: "Primary",
  },
  {
    background: "warning",
    foreground: "warning-foreground",
    name: "Warning",
  },
  {
    background: "destructive",
    foreground: "destructive-foreground",
    name: "Destructive",
  },
] as const;

function Swatches() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3 p-4">
      {COLOR_TOKENS.map((token) => (
        <div
          key={token}
          className="overflow-hidden rounded-md border border-border bg-card"
        >
          <div
            className="h-12 border-b border-border"
            style={{ background: `var(--${token})` }}
          />
          <p className="px-2 py-1 text-xs text-foreground">--{token}</p>
        </div>
      ))}
    </div>
  );
}

function SurfaceSamples() {
  return (
    <div className="flex flex-col gap-3 p-4">
      {SURFACES.map((surface) => (
        <div
          key={surface.name}
          className="rounded-md border border-border p-3"
          style={{
            background: `var(--${surface.background})`,
            color: `var(--${surface.foreground})`,
          }}
        >
          <p className="text-sm font-semibold">{surface.name} surface</p>
          <p className="text-sm">
            Body text on --{surface.background} with --{surface.foreground}.
          </p>
          <p className="text-xs text-muted-foreground">
            Meta text in --muted-foreground · May 22–24
          </p>
        </div>
      ))}
    </div>
  );
}

const meta: Meta = {
  title: "Theme/Retro Map",
};

export default meta;

type Story = StoryObj;

export const Colors: Story = {
  render: () => <Swatches />,
};

export const Surfaces: Story = {
  render: () => <SurfaceSamples />,
};
