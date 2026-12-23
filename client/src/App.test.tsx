// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { it, expect } from "vitest";
import App from "./App";
import { http } from "./api";

it("guards the dashboard, signs in, and refreshes an expired token once", async () => {
  let refreshes = 0;
  http.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data: { data }, status: 200, statusText: "OK", headers: {}, config });
    if (config.url === "/auth/login") return ok({ accessToken: "old", refreshToken: "r1" });
    if (config.url === "/auth/refresh") { refreshes++; return ok({ accessToken: "new", refreshToken: "r2" }); }
    if (config.headers.Authorization === "Bearer old") throw { config, response: { status: 401 } };
    if (config.url === "/repositories") return ok([]);
    return ok({ name: "Dev", email: "dev@example.com" });
  };
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={["/dashboard"]}><App /></MemoryRouter></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "dev@example.com" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByText("Welcome, Dev")).toBeTruthy();
  expect(refreshes).toBe(1);
});
