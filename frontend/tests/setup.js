import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

// no real Firebase project in tests
vi.mock("../src/lib/firebase.js", () => ({ auth: { currentUser: null }, logout: vi.fn() }));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});
