import { render, screen } from "@testing-library/react";
import { describe, it, vi } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("shows the server status from the health check", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "ok" }))),
    );

    render(<App />);

    await screen.findByText("Server: ok");
  });
});
