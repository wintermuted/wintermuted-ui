import React, { useState } from "react";
import "@wintermuted/ui-theme/index.css";
import { Button } from "@wintermuted/ui-react";

/** Shows a button that counts its activations, and a disabled button. */
export default function ButtonExample() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <Button onClick={() => setCount(count + 1)}>Count activation</Button>
      <p role="status">Activations: {count}</p>
      <Button disabled>Unavailable action</Button>
    </div>
  );
}
