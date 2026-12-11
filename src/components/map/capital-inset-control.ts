import type { IControl } from "maplibre-gl";

/** 코레일 노선도 수도권 inset에 대응하는 지도 프리셋 */
export class CapitalInsetControl implements IControl {
  private container: HTMLDivElement | null = null;

  constructor(private readonly onCapitalInset: () => void) {}

  onAdd(): HTMLElement {
    this.container = document.createElement("div");
    this.container.className = "maplibregl-ctrl ork-capital-inset-control";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "ork-map-fab ork-map-fab--label";
    button.setAttribute("aria-label", "수도권 노선도 영역으로 이동");
    button.textContent = "수도권";
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.onCapitalInset();
    });

    this.container.appendChild(button);
    return this.container;
  }

  onRemove(): void {
    this.container?.remove();
    this.container = null;
  }

  getDefaultPosition(): "bottom-right" {
    return "bottom-right";
  }
}