import { fireEvent, render } from "@testing-library/react-native";
import { useState } from "react";

import { JobsFilterModal } from "@/app/jobs/components/jobs-filter-modal";
import { ThemeProvider } from "@/contexts/theme";
import { createDefaultJobFilters } from "@/domain/openings/discovery";
import type { JobFilters } from "@/domain/openings/types";
import { messages } from "@/i18n/messages";
import { makeOpportunity } from "../fixtures/openings";

function Harness({ onClose }: { onClose: () => void }): React.ReactNode {
  const [filters, setFilters] = useState<JobFilters>(createDefaultJobFilters);

  return (
    <ThemeProvider>
      <JobsFilterModal
        filters={filters}
        items={[makeOpportunity("mobile")]}
        messages={messages.en}
        onChange={setFilters}
        onClose={onClose}
        onShortcut={jest.fn()}
        open
        resultCount={2}
      />
    </ThemeProvider>
  );
}

describe("JobsFilterModal", () => {
  it("keeps discovery shortcuts in the filter sheet and applies them accessibly", async () => {
    const onClose = jest.fn();
    const screen = await render(<Harness onClose={onClose} />);

    expect(screen.getByText("Technologies")).toBeTruthy();
    expect(screen.getByText("Remote")).toBeTruthy();
    expect(screen.getByText("React Native")).toBeTruthy();
    expect(screen.getByText("Senior")).toBeTruthy();
    expect(screen.getByText("All countries")).toBeTruthy();
    await fireEvent.press(screen.getByText("Remote"));
    expect(screen.getByLabelText("Remote")?.props.accessibilityState).toEqual({
      selected: true,
    });

    await fireEvent.press(screen.getByRole("button", { name: "View 2 jobs" }));
    expect(onClose).toHaveBeenCalled();
  });

  it.each([
    [0, "Ver 0 vagas"],
    [1, "Ver 1 vaga"],
    [51, "Ver 51 vagas"],
  ] as const)("shows the compact Portuguese action for %i matches", async (count, label) => {
    const screen = await render(
      <ThemeProvider>
        <JobsFilterModal
          filters={createDefaultJobFilters()}
          items={[makeOpportunity("mobile")]}
          locale="pt-BR"
          messages={messages["pt-BR"]}
          onChange={jest.fn()}
          onClose={jest.fn()}
          onShortcut={jest.fn()}
          open
          resultCount={count}
        />
      </ThemeProvider>,
    );

    expect(screen.getByRole("button", { name: label })).toBeTruthy();
    expect(screen.getByText(label).props.accessibilityLiveRegion).toBe("polite");
  });

  it("clears modal filters without losing the public search query", async () => {
    const onChange = jest.fn();
    const filters = {
      ...createDefaultJobFilters(),
      query: "frontend",
      workModels: ["remote"],
    };
    const screen = await render(
      <ThemeProvider>
        <JobsFilterModal
          filters={filters}
          items={[makeOpportunity("mobile")]}
          messages={messages.en}
          onChange={onChange}
          onClose={jest.fn()}
          onShortcut={jest.fn()}
          open
          resultCount={1}
        />
      </ThemeProvider>,
    );

    await fireEvent.press(screen.getByText("Clear"));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        query: "frontend",
        workModels: [],
      }),
    );
  });
});
