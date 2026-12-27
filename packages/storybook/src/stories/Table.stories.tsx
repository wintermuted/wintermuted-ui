import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId, useState } from "react";
import { fn } from "storybook/test";
import { Button, Input, Menu, Select, Table, ToggleGroup } from "@wintermuted/ui-react";

function DensityExample({ density }: { density: "default" | "compact" | "comfortable" }) {
  const id = useId();
  const [view, setView] = useState("list");
  return (
    <section
      data-density={density}
      aria-label={`${density} workspace`}
      style={{
        display: "grid",
        gap: "var(--wm-density-gap, var(--wm-space-2))",
        maxWidth: "40rem",
        paddingBottom: "10rem",
      }}
    >
      <div className="wm-field">
        <label htmlFor={`${id}-name`}>Project name</label>
        <Input id={`${id}-name`} defaultValue="Component library" />
        <span className="wm-field-hint">Value and focus are retained when density changes.</span>
      </div>
      <div className="wm-field">
        <label htmlFor={`${id}-status`}>Status</label>
        <Select id={`${id}-status`} defaultValue="review">
          <option value="review">In review</option>
          <option value="published">Published</option>
        </Select>
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "var(--wm-density-gap, var(--wm-space-2))",
          alignItems: "start",
        }}
      >
        <Button onClick={fn()}>Save project</Button>
        <Button disabled>Unavailable</Button>
        <Button size="sm">Explicit small size</Button>
      </div>
      <ToggleGroup
        label="Project view"
        value={view}
        onChange={setView}
        options={[
          { value: "list", label: "List" },
          { value: "board", label: "Board" },
        ]}
      />
      <Table aria-label="Project status">
        <caption>Example projects</caption>
        <thead>
          <tr>
            <th scope="col">Project</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Component library</th>
            <td>In review</td>
          </tr>
          <tr>
            <th scope="row">Documentation with a longer descriptive name</th>
            <td>Published</td>
          </tr>
        </tbody>
      </Table>
      <Menu
        label="Project actions"
        items={[
          { id: "duplicate", label: "Duplicate project", onSelect: fn() },
          { id: "archive", label: "Archive (unavailable)", disabled: true },
          { id: "export", label: "Export project", onSelect: fn() },
        ]}
      />
      <div data-density="comfortable">
        <Button>Always comfortable</Button>
      </div>
      <div data-density="default">
        <Button>Always original spacing</Button>
      </div>
    </section>
  );
}

const meta = {
  title: "Components/Data display/Table",
  id: "components-table",
  component: Table,
  args: { responsive: true, "aria-label": "Example project status" },
  argTypes: {
    responsive: { control: "boolean" },
    regionLabel: { control: "text" },
    children: { control: false },
  },
  render: (args) => (
    <Table {...args}>
      <caption>Example projects</caption>
      <thead>
        <tr>
          <th scope="col">Project</th>
          <th scope="col">Owner</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Component library</th>
          <td>Design systems</td>
          <td>Published</td>
        </tr>
        <tr>
          <th scope="row">Documentation</th>
          <td>Developer experience</td>
          <td>In review</td>
        </tr>
      </tbody>
    </Table>
  ),
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Empty: Story = {
  render: (args) => (
    <Table {...args}>
      <caption>Example projects</caption>
      <thead>
        <tr>
          <th scope="col">Project</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td colSpan={2}>No projects match your filters.</td>
        </tr>
      </tbody>
    </Table>
  ),
};

export const DefaultDensity: Story = {
  render: () => <DensityExample density="default" />,
  parameters: {
    docs: {
      description: {
        story:
          "Original component spacing with nested comfortable and default scopes. Density is CSS-only and independent of the theme toolbar.",
      },
    },
  },
};
export const CompactDensity: Story = {
  render: () => <DensityExample density="compact" />,
  parameters: {
    docs: {
      description: {
        story:
          "Scoped compact control heights, table cells, menus and spacing for desktop pointer use. Fonts and focus indicators are unchanged.",
      },
    },
  },
};
export const ComfortableDensity: Story = {
  render: () => <DensityExample density="comfortable" />,
  parameters: {
    docs: {
      description: {
        story:
          "Scoped comfortable spacing for touch-oriented use. Explicit small variants retain their sizes; target widths, neighboring targets and real-device accessibility still need review.",
      },
    },
  },
};
