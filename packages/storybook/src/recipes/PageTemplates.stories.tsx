import type { Meta, StoryObj } from "@storybook/react-vite";
import { LandingPage } from "../../../showcase/src/examples/page-templates/LandingPage";
import "../../../showcase/src/examples/page-templates/landing.css";

const meta = {
  title: "Templates/Landing page",
  id: "templates-landing-page",
  component: LandingPage,
  args: { showHeader: true, stickyFooter: false, longContent: false },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Application-owned React template shared with the showcase. The matching HTML version uses the same CSS and layout contract. See docs/page-templates.md for both sources and integration instructions. Replace sample documentation links with your own routes.",
      },
      story: { inline: false, height: "800px" },
    },
  },
} satisfies Meta<typeof LandingPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BottomAligned: Story = {};
export const StickyFooter: Story = { args: { stickyFooter: true, longContent: true } };
export const WithoutHeader: Story = { args: { showHeader: false } };
