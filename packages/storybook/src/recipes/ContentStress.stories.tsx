import type { Meta, StoryObj } from "@storybook/react-vite";
import { useLayoutEffect, useState } from "react";
import { Button, Checkbox, FieldGroup, Input, PageHeader, Textarea } from "@wintermuted/ui-react";
import { DocumentFilters } from "../../../showcase/src/examples/recipes/DocumentFilters";
import { StressWorkspace } from "../../../showcase/src/examples/recipes/StressWorkspace";

function LongCopyExample({ enlarge = false }: { enlarge?: boolean }) {
  const [name, setName] = useState("Gemeinsame Dokumentation");
  const [saved, setSaved] = useState(false);
  useLayoutEffect(() => {
    if (!enlarge) return;
    const root = document.documentElement;
    const previous = root.style.getPropertyValue("font-size");
    const priority = root.style.getPropertyPriority("font-size");
    root.style.setProperty("font-size", "32px");
    return () => {
      if (previous) root.style.setProperty("font-size", previous, priority);
      else root.style.removeProperty("font-size");
    };
  }, [enlarge]);

  return (
    <section
      lang="de"
      aria-label="Illustrative deutsche Beispieltexte"
      className="wm-storybook-stack"
    >
      <PageHeader
        title="Gemeinsame Dokumentation und Referenzmaterialien fuer alle Arbeitsgruppen"
        description="Diese langen Beispieltexte dienen nur der Darstellung. Sie sind keine vollstaendige oder zugesicherte Produktuebersetzung."
        action={
          <Button type="button" onClick={() => setSaved(false)}>
            Gespeicherte Anzeigeeinstellungen erneut bearbeiten
          </Button>
        }
      />
      <form
        className="wm-storybook-stack"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(true);
        }}
      >
        <FieldGroup
          label="Ausfuehrlicher Name der gemeinsam genutzten Dokumentensammlung"
          hint="Dieser Name bleibt beim Bearbeiten und Speichern in diesem Beispiel erhalten. Es werden keine Daten an einen Server gesendet."
        >
          <Input
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setSaved(false);
            }}
          />
        </FieldGroup>
        <FieldGroup
          label="Zusaetzliche Hinweise fuer die beteiligten Arbeitsgruppen"
          hint="Mehrzeilige Inhalte sollen lesbar bleiben, auch wenn die Schrift vergroessert wird."
        >
          <Textarea
            rows={3}
            defaultValue="Bitte die Hinweise zur gemeinsamen Dokumentation vor dem naechsten Termin lesen."
          />
        </FieldGroup>
        <FieldGroup label="Benachrichtigungen zu neuen Dokumenten und aktualisierten Hinweisen erhalten">
          <Checkbox defaultChecked />
        </FieldGroup>
        <Button type="submit">Aenderungen an der Dokumentensammlung lokal speichern</Button>
        <p role="status">
          {saved
            ? "Die Beispielaenderungen wurden lokal gespeichert."
            : "Noch keine Beispielaenderungen gespeichert."}
        </p>
      </form>
    </section>
  );
}

const largeDocuments = Array.from({ length: 200 }, (_, index) => ({
  id: `stress-document-${index + 1}`,
  title: `Document ${String(index + 1).padStart(3, "0")} - Shared reference material with a deliberately long descriptive title for content wrapping`,
  category: index % 2 === 0 ? ("guide" as const) : ("reference" as const),
}));

const meta = {
  title: "Recipes/Content stress",
  id: "recipes-content-stress",
  parameters: {
    docs: {
      description: {
        component:
          "Bounded content stress fixtures using public components. Copy is illustrative, not a localization claim. See the Storybook content-stress guide for exact conditions, automated assertions and real-browser limits.",
      },
      story: { inline: false, height: "900px" },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const LongCopy: Story = {
  render: () => <LongCopyExample />,
  parameters: {
    docs: {
      description: {
        story:
          "Long illustrative German labels, hints, title and actions. Browser assertions use actual 320px and 1280px viewports; resize Canvas freely to explore other widths.",
      },
    },
  },
};

export const EnlargedRemText: Story = {
  render: () => <LongCopyExample enlarge />,
  parameters: {
    docs: {
      description: {
        story:
          "Isolated preview root font changes from the theme's 16px to 32px. Tests measure doubled header, label, input, hint and button text at 1280px. Rem-based spacing also grows: this is not text-only browser zoom, page zoom or a zoom certification. Remounting restores the previous document font.",
      },
    },
  },
};

export const LargeLibrary: Story = {
  render: () => <DocumentFilters documents={largeDocuments} />,
  parameters: {
    docs: {
      description: {
        story:
          "200 deterministic records (100 guides and 100 references), all rendered by the existing shared recipe. Search, category selection, zero results and clearing remain usable. This is a bounded DOM stress fixture, not virtualization, pagination or a performance benchmark. Empty data reuses Composition / EmptyList.",
      },
    },
  },
};

export const NarrowContainer: Story = {
  name: "Narrow container / long records and actions",
  render: () => <StressWorkspace narrow />,
  parameters: {
    docs: {
      description: {
        story:
          "A real 320px composition container inside a wide Canvas, capped by available width on smaller screens. This is container stress, not viewport media-query emulation. Search, reset, sorting and modal review stay usable; the named table region intentionally scrolls horizontally.",
      },
    },
  },
};

export const DenseLayout: Story = {
  name: "Dense layout / compact reconciliation",
  render: () => <StressWorkspace compact />,
  parameters: {
    docs: {
      description: {
        story:
          "12 long-name records, search/reset/review actions and separate sort controls inherit canonical compact density. No text reduction or small-size prop substitutes for density. Open the review dialog to inspect the inherited density in nested top-layer controls.",
      },
    },
  },
};

export const NestedOverlays: Story = {
  name: "Nested overlays / modal, note and checklist",
  render: () => <StressWorkspace narrow compact />,
  parameters: {
    docs: {
      description: {
        story:
          "Combined narrow/compact composition: Review workspace opens a native modal; Edit review note opens a non-modal popover; Review checklist opens its child popover. Edit drafts, check the review flag, dismiss each layer with native Escape, reopen and save. The browser gate checks top-layer bounds, dismissal order, retained state and focus return in both themes.",
      },
    },
  },
};
