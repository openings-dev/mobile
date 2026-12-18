import { fireEvent, render } from "@testing-library/react-native";
import { Linking } from "react-native";
import { JobReport } from "@/components/job-report";
import { ThemeProvider } from "@/contexts/theme";
import { LocaleProvider } from "@/contexts/locale";

it("keeps selectable contact and job reference available when email cannot open", async () => {
  const open = jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("no mail client"));
  const screen = await render(
    <LocaleProvider>
      <ThemeProvider>
        <JobReport
          onClose={jest.fn()}
          jobId="123"
          canonicalUrl="https://openings.dev/jobs/123"
          sourceUrl="https://github.com/a/b/issues/123"
        />
      </ThemeProvider>
    </LocaleProvider>,
  );
  expect(screen.getByText("What happened with this listing?")).toBeTruthy();
  await fireEvent.press(screen.getByText("Incorrect information"));
  expect(screen.getByText("Review your report")).toBeTruthy();
  expect(screen.getByText("support@openings.dev").props.selectable).toBe(true);
  expect(screen.getByText("https://openings.dev/jobs/123").props.selectable).toBe(true);
  await fireEvent.press(screen.getByText("Open email draft"));
  expect(
    await screen.findByText(
      "Could not open email. Copy the address and listing reference below into your email app or webmail.",
    ),
  ).toBeTruthy();
  const url = new URL(open.mock.calls[0]![0]);
  expect(url.protocol).toBe("mailto:");
  expect(url.pathname).toBe("support@openings.dev");
  expect(url.searchParams.get("subject")).toBe("Listing 123");
  expect(url.searchParams.get("body")).toContain("request removal");
  expect(url.searchParams.get("body")).toContain("Incorrect information");
  expect(url.searchParams.get("body")).toContain("https://openings.dev/jobs/123");
  open.mockRestore();
});
