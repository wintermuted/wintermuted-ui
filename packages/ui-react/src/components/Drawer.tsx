import type { DrawerProps } from "../interfaces.js";
import { cx } from "../utils.js";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";

export function Drawer({ closeLabel, closeAction, placement = "end", className, ...props }: DrawerProps) {
  return <Dialog {...props} className={cx("wm-drawer", className)} data-placement={placement}
    closeAction={closeAction ?? <Button variant="ghost" onClick={props.onClose}>{closeLabel}</Button>} />;
}
