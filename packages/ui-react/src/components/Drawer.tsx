import { useId } from "react";
import type { DrawerProps } from "../interfaces.js";
import { cx } from "../utils.js";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";

/**
 * Shows a modal panel that slides in from the side of the screen.
 *
 * It is a {@link Dialog} whose body is a scrollable region named by the title, with a close button
 * unless `closeAction` replaces it.
 */
export function Drawer({
  closeLabel,
  closeAction,
  placement = "end",
  className,
  titleId,
  bodyProps,
  ...props
}: DrawerProps) {
  const generatedTitleId = useId();
  const resolvedTitleId = titleId ?? generatedTitleId;
  return (
    <Dialog
      {...props}
      titleId={resolvedTitleId}
      className={cx("wm-drawer", className)}
      data-placement={placement}
      bodyProps={{ ...bodyProps, role: "region", tabIndex: 0, "aria-labelledby": resolvedTitleId }}
      closeAction={
        closeAction ?? (
          <Button variant="ghost" onClick={props.onClose}>
            {closeLabel}
          </Button>
        )
      }
    />
  );
}
