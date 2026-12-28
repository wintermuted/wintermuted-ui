import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReactRuntimeExamples } from "../../../showcase/src/examples/react-runtime-examples";

const meta = {
  title: "Integrations/Optional React runtimes",
  id: "integrations-react-runtimes",
  component: ReactRuntimeExamples,
  parameters: {
    docs: {
      description: {
        component:
          "Separate ui-react-lucide, ui-react-prism, and ui-react-mermaid packages. This live example uses external peers. Each package also exposes /bundled ESM with vendor code included and React external; see the showcase and package README install contracts.",
      },
    },
  },
  render: (_args, context) => (
    <ReactRuntimeExamples theme={context.globals.theme === "dark" ? "dark" : "light"} />
  ),
} satisfies Meta<typeof ReactRuntimeExamples>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Editable: Story = {};
