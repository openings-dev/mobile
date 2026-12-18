import { render } from "@testing-library/react-native";
import { usePathname } from "expo-router";
import { Text } from "react-native";
import { DiscoveryPrompts } from "@/components/discovery-prompts";

jest.mock("expo-router", () => ({ usePathname: jest.fn() }));

it("keeps device consent choices on the Jobs root and off the listing action dock", async () => {
  const prompt = (
    <DiscoveryPrompts>
      <Text>Consent</Text>
    </DiscoveryPrompts>
  );
  jest.mocked(usePathname).mockReturnValue("/jobs");
  const screen = await render(prompt);
  expect(screen.getByText("Consent")).toBeTruthy();
  for (const path of ["/jobs/gh_123", "/saved", "/authors", "/communities", "/follow"]) {
    jest.mocked(usePathname).mockReturnValue(path);
    await screen.rerender(
      <DiscoveryPrompts>
        <Text>Consent</Text>
      </DiscoveryPrompts>,
    );
    expect(screen.queryByText("Consent")).toBeNull();
  }
});
