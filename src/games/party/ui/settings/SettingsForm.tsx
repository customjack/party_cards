import { useState } from "react";
import { createRound } from "../../config/defaults";
import type { CardPack, GameSettings, RoundSettings } from "../../engine/types";
import { RuleMenu } from "./RuleMenu";
import { StageForm } from "./StageForm";
import {
  defaultRuleSections,
  type RuleSections,
  type PackAccess,
  type Setter,
} from "./sections";

export function SettingsForm({
  sections: { room: roomSections, stage: stageSections } = defaultRuleSections,
  stageTemplate,
  settings,
  packs,
  roomPacks,
  onChange,
  locked = false,
}: {
  sections?: RuleSections;
  stageTemplate: RoundSettings;
  settings: GameSettings;
  packs: CardPack[];
  roomPacks?: PackAccess;
  onChange: (settings: GameSettings) => void;
  locked?: boolean;
}) {
  const [selection, select] = useState<string>();
  const { rounds } = settings;
  const sections = roomSections.filter(
    (section) => !section.requiresRoomPacks || roomPacks,
  );
  if (!sections.length || !stageSections.length)
    throw new Error(
      "Rules need at least one available room and stage section.",
    );
  const room =
    sections.find((section) => section.id === selection) ?? sections[0];
  const index = rounds.findIndex((round) => "stage/" + round.id === selection);
  const stage = rounds[index];
  const selected = stage ? "stage/" + stage.id : room.id;
  const set: Setter<GameSettings> = (key, value) =>
    onChange({ ...settings, [key]: value });
  const insert = (at: number, round: RoundSettings) => {
    set("rounds", [...rounds.slice(0, at), round, ...rounds.slice(at)]);
    select("stage/" + round.id);
  };
  const remove = () => {
    if (!confirm(`Remove stage “${stage.name}”?`)) return;
    const next = rounds.filter((_, i) => i !== index);
    set("rounds", next);
    const adjacent = next[index] ?? next[index - 1];
    select(adjacent ? "stage/" + adjacent.id : sections[0].id);
  };
  return (
    <div className="rule-browser">
      <RuleMenu
        sections={sections}
        rounds={rounds}
        selected={selected}
        select={select}
        locked={locked}
        add={() =>
          insert(
            rounds.length,
            createRound(stageTemplate, `Stage ${rounds.length + 1}`),
          )
        }
      />
      <div key={selected} className="rule-pane">
        {stage ? (
          <StageForm
            sections={stageSections}
            round={stage}
            index={index}
            packs={packs}
            locked={locked}
            onChange={(updated) =>
              set(
                "rounds",
                rounds.map((item, i) => (i === index ? updated : item)),
              )
            }
            onDuplicate={() =>
              insert(index + 1, {
                ...structuredClone(stage),
                id: crypto.randomUUID(),
                name: stage.name + " copy",
              })
            }
            onRemove={remove}
          />
        ) : (
          <>
            <div className="rule-title room-title">
              <h2>{room.label}</h2>
            </div>
            {!rounds.length && (
              <p role="status" className="validation warning">
                Add a stage to play a game.
              </p>
            )}
            <fieldset disabled={locked} aria-label={room.label}>
              <room.Panel settings={settings} set={set} roomPacks={roomPacks} />
            </fieldset>
          </>
        )}
      </div>
    </div>
  );
}
