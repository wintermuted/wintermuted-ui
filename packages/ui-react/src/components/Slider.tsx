import { forwardRef, useImperativeHandle, useRef } from "react";
import type { SliderProps } from "../interfaces.js";
import { cx, useClientLayoutEffect } from "../utils.js";

function syncProgress(input: HTMLInputElement) {
  const min = input.min === "" || !Number.isFinite(Number(input.min)) ? 0 : Number(input.min);
  const max = input.max === "" || !Number.isFinite(Number(input.max)) ? 100 : Number(input.max);
  const progress = max > min ? Math.max(0, Math.min(100, (input.valueAsNumber - min) / (max - min) * 100)) : 0;
  input.style.setProperty("--wm-slider-progress", `${progress}%`);
}

export const Slider = forwardRef<HTMLInputElement, SliderProps>(function Slider({ className, onInput, ...props }, ref) {
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current!);
  useClientLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    syncProgress(input);
  });
  useClientLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    const form = input.form;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reset = (event: Event) => {
      // Browsers can drain microtasks before reset's default action; wait for the next task.
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!event.defaultPrevented && input.isConnected) syncProgress(input);
      }, 0);
    };
    form?.addEventListener("reset", reset);
    return () => {
      clearTimeout(timer);
      form?.removeEventListener("reset", reset);
    };
  }, [props.form]);
  return <input {...props} ref={inputRef} type="range" className={cx("wm-slider", className)}
    onInput={event => {
      if (props.value === undefined) syncProgress(event.currentTarget);
      onInput?.(event);
    }} />;
});
