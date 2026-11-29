import { createRoot } from "react-dom/client";
import { LoadingContinuityRecipe } from "./loading-continuity";

const target = document.getElementById("loading-continuity-root");
if (!target) throw new Error("Loading continuity mount is missing");
createRoot(target).render(<LoadingContinuityRecipe />);
