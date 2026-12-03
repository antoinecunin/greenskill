import { createRoot } from "react-dom/client";
import { Clock } from "./Clock";
import { MapView } from "./MapView";
import { Preview } from "./Preview";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <>
      <MapView />
      <Preview />
      <Clock />
    </>,
  );
}
