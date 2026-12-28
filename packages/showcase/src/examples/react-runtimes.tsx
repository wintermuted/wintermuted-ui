import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ReactRuntimeExamples } from "./react-runtime-examples";

/** Shows the React runtime examples, following the document's `data-theme` as it changes. */
function App() {
  const readTheme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  const [theme, setTheme] = useState<"light" | "dark">(readTheme);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readTheme()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);
  return <ReactRuntimeExamples theme={theme} />;
}

const root = document.getElementById("react-runtimes");
if (!root) throw new Error("Missing React runtime examples mount.");
createRoot(root).render(<App />);
