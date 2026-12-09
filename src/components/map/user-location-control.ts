import type { IControl } from "maplibre-gl";

export class UserLocationControl implements IControl {
  private container: HTMLDivElement | null = null;

  constructor(private readonly onLocate: () => void) {}

  onAdd(): HTMLElement {
    this.container = document.createElement("div");
    this.container.className = "maplibregl-ctrl ork-user-location-control";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "ork-map-fab chrome-icon-btn";
    button.setAttribute("aria-label", "현재 위치로 보기");
    button.innerHTML = USER_LOCATION_ICON_SVG;
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.onLocate();
    });

    this.container.appendChild(button);
    return this.container;
  }

  onRemove(): void {
    this.container?.remove();
    this.container = null;
  }

  setVisible(visible: boolean): void {
    if (!this.container) return;
    this.container.style.display = visible ? "" : "none";
  }

  getDefaultPosition(): "bottom-right" {
    return "bottom-right";
  }
}

const USER_LOCATION_ICON_SVG = `<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#1B2430" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="5"/><path d="M11 1V4M11 18V21M1 11H4M18 11H21"/></svg>`;