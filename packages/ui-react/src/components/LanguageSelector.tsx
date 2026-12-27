import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactElement } from "react";

import type { LanguageSelectorProps } from "../interfaces.js";

// A decorative glyph, not text: it is hidden from screen readers.
const openGlyph = "\u25B4";

/**
 * Lets the user pick a language, either from a native dropdown or from a menu that opens upward.
 *
 * The `dropup` menu supports the arrow keys, Home, End, Escape and Tab, skips disabled options, and
 * closes on a click outside it.
 */
export function LanguageSelector({
  options,
  value,
  onChange,
  label,
  variant = "native",
  formatTriggerLabel = (name, selected) => `${name}: ${selected}`,
  className = "",
}: LanguageSelectorProps): ReactElement {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listId = useId();
  const nameId = useId();
  const valueId = useId();
  useEffect(() => {
    if (!open) return;
    function outside(event: MouseEvent): void {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    if (
      !optionRefs.current.some(
        (option) => option && option === document.activeElement && !option.disabled,
      )
    ) {
      const selectedIndex = options.findIndex(
        (option) => option.value === value && !option.disabled,
      );
      const index =
        selectedIndex >= 0 ? selectedIndex : options.findIndex((option) => !option.disabled);
      optionRefs.current[index]?.focus();
    }
    return () => document.removeEventListener("mousedown", outside);
  }, [open, options, value]);

  function close(): void {
    setOpen(false);
    trigger.current?.focus();
  }
  function navigate(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      trigger.current?.focus();
      setOpen(false);
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const enabled = options
        .map((option, index) => (option.disabled ? -1 : index))
        .filter((index) => index >= 0);
      const current = enabled.findIndex(
        (index) => optionRefs.current[index] === document.activeElement,
      );
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? enabled.length - 1
            : (current + (event.key === "ArrowDown" ? 1 : -1) + enabled.length) % enabled.length;
      optionRefs.current[enabled[next]]?.focus();
    }
  }

  if (variant === "native") {
    return (
      <select
        className={`wm-select ${className}`}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            lang={option.lang}
            translate={option.lang ? "no" : undefined}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>
    );
  }
  const selected = options.find((option) => option.value === value);
  const selectedLabel = selected?.label;
  return (
    <div
      ref={wrapper}
      className={`wm-language ${className}`}
      onKeyDown={navigate}
      onBlur={(event) => {
        if (
          event.relatedTarget instanceof Node &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          setOpen(false);
      }}
    >
      <button
        ref={trigger}
        className="wm-language-trigger"
        type="button"
        aria-label={
          selected?.lang
            ? undefined
            : selectedLabel
              ? formatTriggerLabel(label, selectedLabel)
              : label
        }
        aria-labelledby={selected?.lang ? `${nameId} ${valueId}` : undefined}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-expanded={open}
        disabled={options.every((option) => option.disabled)}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (!open && ["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {selected?.lang && (
          <span id={nameId} hidden>
            {label}
          </span>
        )}
        <span id={valueId} lang={selected?.lang} translate={selected?.lang ? "no" : undefined}>
          {selectedLabel}
        </span>
        <span aria-hidden="true">{openGlyph}</span>
      </button>
      {open && (
        <div id={listId} className="wm-language-menu" role="listbox" aria-label={label}>
          {options.map((option, index) => (
            <button
              key={option.value}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              type="button"
              role="option"
              lang={option.lang}
              translate={option.lang ? "no" : undefined}
              aria-selected={value === option.value}
              disabled={option.disabled}
              className={`wm-language-option${value === option.value ? " is-active" : ""}`}
              onClick={() => {
                onChange(option.value);
                close();
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
