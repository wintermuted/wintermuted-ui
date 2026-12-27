import "@wintermuted/ui-theme/index.css";
import * as React from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  Card,
  CardBody,
  CardTitle,
  Dialog,
  FieldGroup,
  Input,
  Select,
  Switch,
  ThemeProvider,
  ThemeSelect,
} from "@wintermuted/ui-react";
import { MultiSelect } from "@wintermuted/ui-react-select";
import { initTheme } from "@wintermuted/ui-react/theme";

initTheme({ storageKey: "published-consumer:theme" });

function App() {
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState<string>();
  const [open, setOpen] = React.useState(false);
  const [enabled, setEnabled] = React.useState(true);
  const [saved, setSaved] = React.useState(false);
  return (
    <ThemeProvider storageKey="published-consumer:theme">
      <main style={{ maxWidth: "36rem", margin: "auto", padding: "1rem" }}>
        <h1>Published consumer</h1>
        <ThemeSelect />
        <Card>
          <CardBody>
            <CardTitle>Profile</CardTitle>
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                if (!name.trim()) {
                  setError("Enter a name.");
                  return;
                }
                setError(undefined);
                setOpen(true);
              }}
            >
              <FieldGroup label="Display name" hint="Shown on your profile." error={error}>
                <Input value={name} onChange={(event) => setName(event.currentTarget.value)} />
              </FieldGroup>
              <FieldGroup label="Region">
                <Select defaultValue="eu">
                  <option value="eu">Europe</option>
                  <option value="us">Americas</option>
                </Select>
              </FieldGroup>
              <MultiSelect
                aria-label="Departments"
                isMulti={false}
                options={[
                  { value: "engineering", label: "Engineering" },
                  { value: "design", label: "Design" },
                ]}
              />
              <Switch
                label="Email updates"
                checked={enabled}
                onChange={(event) => setEnabled(event.currentTarget.checked)}
              />
              <Button type="submit">Review changes</Button>
              <p role="status">{saved ? `Saved ${name}.` : ""}</p>
            </form>
          </CardBody>
        </Card>
        <Dialog
          title="Confirm profile"
          open={open}
          onClose={() => setOpen(false)}
          closeAction={<Button onClick={() => setOpen(false)}>Cancel changes</Button>}
        >
          <p>Save {name}?</p>
          <Button
            onClick={() => {
              setSaved(true);
              setOpen(false);
            }}
          >
            Confirm save
          </Button>
        </Dialog>
      </main>
    </ThemeProvider>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing consumer root.");
createRoot(root).render(<App />);
