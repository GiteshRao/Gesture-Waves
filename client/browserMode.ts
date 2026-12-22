export const hosted = import.meta.env.MODE === "hosted";

export function openControls() {
  document.getElementById("controls")?.scrollIntoView({ block: "start" });
}
