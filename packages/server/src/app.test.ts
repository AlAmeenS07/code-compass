import { healthResponseSchema } from "@codecompass/shared";
import { Router } from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("GET /api/health", () => {
  it("returns 200 with a valid health body", async () => {
    const res = await request(createApp(Router(), "http://localhost:5173")).get("/api/health");

    expect(res.status).toBe(200);
    expect(healthResponseSchema.parse(res.body)).toEqual({ status: "ok" });
  });
});
