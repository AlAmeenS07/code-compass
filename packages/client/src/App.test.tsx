import { render, screen } from "@testing-library/react";
import { describe, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("opens on the repositories page", () => {
    render(<App />);

    screen.getByRole("heading", { name: "Repositories" });
  });
});
