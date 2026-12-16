import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";

const meta: Meta<typeof Card> = {
  component: Card,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof Card>;

export const Default: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Austin, TX</CardTitle>
        <CardDescription>May 22–24 · in 15 days</CardDescription>
      </CardHeader>
      <CardContent>Five people are in. Lodging still has one gap.</CardContent>
    </Card>
  ),
};

export const WithFooter: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Barton Springs swim</CardTitle>
        <CardDescription>Saturday · 3 yes · 1 maybe</CardDescription>
      </CardHeader>
      <CardContent>Bring a towel; the water is cold year-round.</CardContent>
      <CardFooter>
        <Button variant="outline" size="sm">
          Not now
        </Button>
        <Button size="sm">Add to plan</Button>
      </CardFooter>
    </Card>
  ),
};

export const Small: Story = {
  render: () => (
    <Card size="sm" className="max-w-sm">
      <CardContent>A compact card with tighter padding.</CardContent>
    </Card>
  ),
};
