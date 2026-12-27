import { useState } from "react";
import type { PreviewImageProps } from "../interfaces.js";
import { cx } from "../utils.js";

/**
 * Shows an image, or a fallback with an accessible label when there is no source or the image fails
 * to load.
 *
 * A new `src` retries loading even after an earlier source failed.
 */
export function PreviewImage(props: PreviewImageProps) {
  return <ImageSource key={props.src} {...props} />;
}

/** Shows the image for one `src` and switches to the fallback when it fails to load. */
function ImageSource({
  src,
  alt,
  fallbackLabel,
  fallback,
  className,
  fallbackClassName,
  loading = "lazy",
}: PreviewImageProps) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={fallbackLabel}
        className={cx("wm-preview-image", "wm-preview-image-fallback", fallbackClassName)}
      >
        {fallback}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      className={cx("wm-preview-image", className)}
      onError={() => setFailed(true)}
    />
  );
}
