import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RoadmapList from "../src/components/RoadmapList.jsx";
import StudyPlan from "../src/components/StudyPlan.jsx";
import Visibility from "../src/components/Visibility.jsx";
import Auth from "../src/pages/Auth.jsx";
import Dashboard from "../src/pages/Dashboard.jsx";
import Generate from "../src/pages/Generate.jsx";
import { api } from "../src/lib/api.js";

const firebase = vi.hoisted(() => ({ signInWithEmailAndPassword: vi.fn(), createUserWithEmailAndPassword: vi.fn(), signInWithPopup: vi.fn(), sendPasswordResetEmail: vi.fn(), GoogleAuthProvider: class {} }));
vi.mock("firebase/auth", () => firebase);
vi.mock("../src/lib/api.js", () => ({ api: vi.fn() }));
vi.mock("../src/context/AuthContext.jsx", () => ({ useAuth: () => ({ user: null }) }));

const show = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);
const user = userEvent.setup();
const fill = async () => {
  await user.type(screen.getByLabelText("Email"), "a@test.local");
  await user.type(screen.getByLabelText("Password"), "secret123");
};

beforeEach(() => vi.resetAllMocks());

describe("sign in and registration", () => {
  it("TC-050 signs in with email and password", async () => {
    show(<Auth />);
    await fill();
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(firebase.signInWithEmailAndPassword).toHaveBeenCalledWith(expect.anything(), "a@test.local", "secret123");
  });
  it("TC-051 registers a new account", async () => {
    show(<Auth />);
    await user.click(screen.getByRole("button", { name: "Create a new account" }));
    await fill();
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(firebase.createUserWithEmailAndPassword).toHaveBeenCalled();
  });
  it("TC-052 explains wrong credentials", async () => {
    firebase.signInWithEmailAndPassword.mockRejectedValue({ code: "auth/invalid-credential" });
    show(<Auth />);
    await fill();
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");
  });
  it("TC-053 asks for an email before a password reset", async () => {
    show(<Auth />);
    await user.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter your email first.");
    expect(firebase.sendPasswordResetEmail).not.toHaveBeenCalled();
  });
});

describe("pages and components", () => {
  it("TC-054 submits the roadmap form and shows the server's error", async () => {
    api.mockRejectedValue(new Error("Daily limit reached"));
    show(<Generate />);
    await user.type(screen.getByLabelText("Your goal"), "Learn Node");
    await user.click(screen.getByRole("button", { name: /Create my roadmap/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Daily limit reached");
    expect(api).toHaveBeenCalledWith("/ai/generate-roadmap", "POST", expect.objectContaining({ goal: "Learn Node" }));
  });
  it("TC-055 still opens the form when the saved draft is corrupted", () => {
    sessionStorage.setItem("pathly:draft", "{broken");
    show(<Generate />);
    expect(screen.getByLabelText("Your goal")).toHaveValue("");
  });
  it("TC-056 lists the user's roadmaps on the dashboard", async () => {
    api.mockImplementation(async (path) => (path === "/me/roadmaps" ? [{ id: "1", slug: "s", title: "My Map" }] : []));
    show(<Dashboard />);
    expect(await screen.findByText("My Map")).toBeInTheDocument();
  });
  it("TC-057 shows an empty message", () => {
    show(<RoadmapList items={[]} empty="Nothing yet" />);
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });
  it("TC-058 shows the weekly plan and opens a topic", async () => {
    const pick = vi.fn();
    render(<StudyPlan onPick={pick} progress={{}} map={{ weeklyHours: 5, topics: [{ id: "a", kind: "SUBTOPIC", title: "HTTP", startWeek: 1, endWeek: 1, estimatedHours: 5 }] }} />);
    expect(screen.getByRole("heading", { name: "Week 1" })).toBeInTheDocument();
    await user.click(screen.getByText("HTTP"));
    expect(pick).toHaveBeenCalledWith("a");
  });
  it("TC-059 rolls visibility back when saving fails", async () => {
    api.mockRejectedValue(new Error("Only the owner can do this"));
    render(<Visibility roadmap={{ id: "1", visibility: "PRIVATE" }} />);
    await user.click(screen.getByRole("button", { name: "Public" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Private" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByText("Only the owner can do this")).toBeInTheDocument();
  });
});
