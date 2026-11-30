import { conventionalLineRoutes } from "./conventional-lines";
import { phase4Routes } from "./phase4-routes";
import { phase5Routes } from "./phase5-routes";
import { highSpeedRoutes } from "./high-speed";

export const allRoutes = [
  ...highSpeedRoutes,
  ...conventionalLineRoutes,
  ...phase4Routes,
  ...phase5Routes,
];

export { highSpeedRoutes, conventionalLineRoutes, phase4Routes, phase5Routes };