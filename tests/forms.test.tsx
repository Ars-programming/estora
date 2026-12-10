import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContactForm } from "@/components/forms/contact-form";
import { InquiryForm } from "@/components/forms/inquiry-form";
import { sendContact, sendInquiry } from "@/server/public-forms";

vi.mock("@/server/public-forms", () => ({ sendContact: vi.fn(async () => ({ ok: true })), sendInquiry: vi.fn(async () => ({ ok: true })) }));
const submit = vi.mocked(sendContact);

afterEach(() => vi.clearAllMocks());

async function fillContact() {
  const user = userEvent.setup();
  render(<ContactForm />);
  await user.type(screen.getByLabelText("Full name"), "Ada Example");
  await user.type(screen.getByLabelText("Email"), "ada@estora.example");
  await user.type(screen.getByLabelText("Subject"), "A viewing");
  await user.type(screen.getByLabelText("Message"), "I would like to learn more, please.");
  return user;
}

describe("ContactForm", () => {
  it("shows linked errors, focuses the first one and does not submit", async () => {
    const user = userEvent.setup();
    render(<ContactForm />);
    await user.click(screen.getByRole("button", { name: /send message/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("4 highlighted fields");
    const name = screen.getByLabelText("Full name");
    expect(name).toHaveFocus();
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription("Please enter your full name.");
    expect(submit).not.toHaveBeenCalled();
  });

  it("sends the message and confirms it was saved", async () => {
    const user = await fillContact();
    await user.click(screen.getByRole("button", { name: /send message/i }));
    expect(await screen.findByText(/nothing has been reserved/i)).toBeInTheDocument();
    expect(submit).toHaveBeenCalledExactlyOnceWith(
      { name: "Ada Example", email: "ada@estora.example", subject: "A viewing", message: "I would like to learn more, please." },
      { submissionId: expect.stringMatching(/^[0-9a-f-]{36}$/), website: "" },
    );
    const heading = screen.getByRole("heading", { name: "Your message was received" });
    expect(heading).toHaveFocus();
    expect(screen.queryByLabelText("Message")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Write another message" }));
    expect(screen.getByLabelText("Message")).toHaveValue("");
  });

  it("disables the button while submitting", async () => {
    let finish: (result: { ok: boolean }) => void = () => {};
    submit.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    const user = await fillContact();
    await user.click(screen.getByRole("button", { name: /send message/i }));
    expect(await screen.findByRole("button", { name: "Sending…" })).toBeDisabled();
    finish({ ok: true });
    expect(await screen.findByRole("heading", { name: "Your message was received" })).toBeInTheDocument();
  });

  it("keeps the message after a failure, and retries it under the same id", async () => {
    submit.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce({ ok: false, message: "Please try again in an hour." });
    const user = await fillContact();
    const send = () => user.click(screen.getByRole("button", { name: /send message/i }));
    await send();
    expect(await screen.findByText(/could not reach the server/)).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toHaveValue("Ada Example");
    await send();
    expect(await screen.findByText("Please try again in an hour.")).toBeInTheDocument();
    await send();
    expect(await screen.findByRole("heading", { name: "Your message was received" })).toBeInTheDocument();
    expect(new Set(submit.mock.calls.map(([, { submissionId }]) => submissionId)).size).toBe(1);
  });
});

describe("InquiryForm", () => {
  const options = [{ slug: "villa-a", name: "Villa A", city: "Como" }];

  it("preselects the listing and validates", async () => {
    const user = userEvent.setup();
    render(<InquiryForm options={options} defaultProperty="villa-a" />);
    expect(screen.getByLabelText("Property")).toHaveValue("villa-a");
    expect(screen.getByLabelText("Message")).toHaveValue("I would like to learn more about Villa A in Como.");
    await user.selectOptions(screen.getByLabelText("Property"), "");
    await user.click(screen.getByRole("button", { name: /send inquiry/i }));
    expect(await screen.findByText("Please select a property from the list.")).toBeInTheDocument();
    expect(sendInquiry).not.toHaveBeenCalled();
  });
});
