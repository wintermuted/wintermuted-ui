import React, { useState } from "react";
import {
  FacetFilter,
  FieldGroup,
  FilterPanel,
  Input,
  LanguageSelector,
  ToggleGroup,
} from "@wintermuted/ui-react";

/**
 * Shows the selection components: a toggle group, a language selector, and a filter panel with a
 * facet filter.
 */
export default function SelectionExample() {
  const [view, setView] = useState("list");
  const [selected, setSelected] = useState<string[]>([]);
  const [language, setLanguage] = useState("en");
  return (
    <>
      <ToggleGroup
        label="Project layout"
        value={view}
        onChange={setView}
        options={[
          { value: "list", label: "List" },
          { value: "grid", label: "Grid" },
        ]}
      />
      <LanguageSelector
        label="Example language"
        value={language}
        onChange={setLanguage}
        options={[
          { value: "en", label: "English" },
          { value: "fr", label: "French" },
        ]}
      />
      <FilterPanel
        search={
          <FieldGroup label="Find projects">
            <Input type="search" />
          </FieldGroup>
        }
        labels={{
          toggle: "Filters",
          panel: "Project filters",
          title: "Project filters",
          dismiss: "Dismiss filters",
          close: "Close filters",
        }}
      >
        <FacetFilter
          label="Departments"
          available
          emptyLabel="No departments"
          selected={selected}
          onChange={setSelected}
          options={[
            { value: "engineering", label: "Engineering", count: 4 },
            { value: "design", label: "Design", count: 2 },
          ]}
          reset={{
            label: "All departments",
            count: 6,
            selected: selected.length === 0,
            onSelect: () => setSelected([]),
          }}
          moreLabel="More departments"
          fewerLabel="Fewer departments"
        />
      </FilterPanel>
      <p>
        Selected departments: {selected.length}. Layout: {view}. Language: {language}.
      </p>
    </>
  );
}
