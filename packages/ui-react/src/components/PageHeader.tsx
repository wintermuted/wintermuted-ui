import type { PageHeaderProps } from "../interfaces.js";
import { cx } from "../utils.js";

const headings = { 1: "h1", 2: "h2", 3: "h3", 4: "h4", 5: "h5", 6: "h6" } as const;

/** Shows the page title as a heading, `h1` by default, with an optional eyebrow, icon, description and action. */
export function PageHeader({
  title,
  headingLevel = 1,
  eyebrow,
  description,
  icon,
  action,
  classNames = {},
}: PageHeaderProps) {
  const Heading = headings[headingLevel];
  return (
    <header className={cx("wm-view-header", "wm-page-header", classNames.root)}>
      <div>
        {eyebrow ? (
          <p className={cx("wm-page-header-eyebrow", classNames.eyebrow)}>{eyebrow}</p>
        ) : null}
        <div className={cx("wm-page-header-title", classNames.title)}>
          {icon}
          <Heading>{title}</Heading>
        </div>
        {description != null ? <p>{description}</p> : null}
      </div>
      {action != null ? (
        <div className={cx("wm-page-header-action", classNames.action)}>{action}</div>
      ) : null}
    </header>
  );
}
