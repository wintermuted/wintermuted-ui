import type { Meta, StoryObj } from "@storybook/react-vite";
import { LoadingContinuityRecipe } from "../../../showcase/src/examples/loading-continuity";

const meta = {
  title: "Recipes/Loading continuity",
  id: "recipes-loading-continuity",
  component: LoadingContinuityRecipe,
  parameters: {
    docs: {
      description: {
        component:
          "Application-owned request simulation using canonical Skeleton, LoadStatus and RefreshAction. Complete or fail requests manually. Refresh and retry retain the last successful snapshot and editable note; only LoadStatus announces request state.",
      },
    },
  },
} satisfies Meta<typeof LoadingContinuityRecipe>;
export default meta;
type Story = StoryObj<typeof meta>;
export const InitialLoad: Story = { args: { initialSnapshot: null } };
export const BackgroundRefresh: Story = { args: { initialSnapshot: 1 } };
