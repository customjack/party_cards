import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { partyGame } from "../../src/games/party/definition";
import { SettingsForm } from "../../src/games/party/ui/settings/SettingsForm";
import { StageForm } from "../../src/games/party/ui/settings/StageForm";
import { defaultRuleSections } from "../../src/games/party/ui/settings/sections";

const settings = partyGame.config.defaults;
const stageTemplate = settings.rounds[0];
const props = { settings, stageTemplate, packs: [], onChange: vi.fn() };

it("keeps the built-in preset browsable and reserves room packs for the lobby", () => {
  const preset = renderToStaticMarkup(<SettingsForm {...props} locked />);
  expect(preset).toContain(stageTemplate.name);
  expect(preset).toContain("<fieldset disabled");
  expect(preset).not.toContain("Add stage");
  expect(preset).not.toContain("Room packs");
  const lobby = renderToStaticMarkup(
    <SettingsForm
      {...props}
      roomPacks={{ packs: [], selectedIds: [], onChange: vi.fn() }}
    />,
  );
  expect(lobby).toContain("Room packs");
  expect(lobby).toContain("Add stage");
});

it("hides dependent spectator fields without losing the saved limit", () => {
  const render = (allowSpectators: boolean) =>
    renderToStaticMarkup(
      <SettingsForm
        {...props}
        settings={{ ...settings, allowSpectators, maxSpectators: 17 }}
      />,
    );
  expect(render(false)).not.toContain("Maximum spectators");
  expect(render(true)).toContain('value="17"');
});

it("lets a variant lead with a different room panel", () => {
  const html = renderToStaticMarkup(
    <SettingsForm
      {...props}
      sections={{
        ...defaultRuleSections,
        room: [...defaultRuleSections.room].reverse(),
      }}
    />,
  );
  expect(html).toContain("Win condition");
  expect(html).not.toContain("Maximum players");
});

it("renders a variant stage panel with read-only controls and enabled navigation", () => {
  const html = renderToStaticMarkup(
    <StageForm
      sections={[
        {
          id: "summary",
          label: "Summary",
          Panel: ({ round }) => <p>Deal {round.handSize} cards</p>,
        },
        ...defaultRuleSections.stage,
      ]}
      index={0}
      locked
      round={stageTemplate}
      packs={[]}
      onChange={vi.fn()}
      onDuplicate={vi.fn()}
      onRemove={vi.fn()}
    />,
  );
  expect(html).toContain("Deal " + stageTemplate.handSize + " cards");
  expect(html).toContain('aria-pressed="false">Timing');
  expect(html).toContain("<fieldset disabled");
  expect(html).not.toContain("Duplicate stage");
  expect(html).not.toContain("Remove stage");
});
