import { partyActions } from "../../games/party/commands/PlayerActions";
import { cardGames, gameFor } from "../../games/party/definition";
import { TopBar } from "../layout/TopBar";
import { createWinRule } from "../../engines/cards/party/rules/win/winCondition";
import { CinematicViewport } from "../game/viewport/CinematicViewport";
import { usePersonalSettings } from "../personal/PersonalSettings";
import { AvatarGlyph } from "../profile/AvatarGlyph";
import { CardImageSource } from "../cards/CardImage";
import { roleChangeError } from "../../engines/cards/party/rules/seating";
import { PackSelector } from "../settings/PackSelector";
import { useEffect, useState } from "react";
import { Check, Copy, Crown, Eye, Settings2, Users, X } from "lucide-react";
import { type Player } from "../../shared/players";
import {
  type CardPack,
  type GameSettings,
  type LobbySnapshot,
} from "../../engines/cards/party/types";
import { type GameSession, type ConnectionState } from "../../network/session";
import type { SettingsRepository } from "../../services/storage";
import { Avatar as PlayerAvatar } from "../profile/Avatar";
import { GameView } from "../game/GameView";
import {
  cardPresentations,
  presentationFor,
} from "../engines/cardPresentations";
import { LobbyProfileEditor } from "./LobbyProfileEditor";

export function Lobby({
  session,
  packs,
  settingsRepo,
  onLeave,
}: {
  session: GameSession<LobbySnapshot>;
  packs: CardPack[];
  settingsRepo: SettingsRepository<GameSettings>;
  onLeave: () => void;
}) {
  const { admin } = session;
  const { preferences } = usePersonalSettings();
  const [snapshot, setSnapshot] = useState<LobbySnapshot | null>(
    () => session.snapshot ?? null,
  );
  const [error, setError] = useState("");
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("connecting");
  const [showSettings, setShowSettings] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const offSnapshot = session.onSnapshot(setSnapshot);
    const offError = session.onError(setError);
    const offStatus = session.onStatus(setConnectionState);
    return () => {
      offSnapshot();
      offError();
      offStatus();
    };
  }, [session]);

  const gameId = snapshot?.settings.gameId;
  const unsupported =
    gameId !== undefined &&
    (!cardGames.has(gameId) || !cardPresentations.has(gameId));
  if (error || unsupported)
    return (
      <main className="center-page">
        <TopBar />
        <div className="center-content">
          <section className="join-card panel">
            <h1>Connection problem</h1>
            <p>
              {error ||
                "This version of the app does not support the room’s game mode."}
            </p>
            <button className="button primary" onClick={onLeave}>
              Back home
            </button>
          </section>
        </div>
      </main>
    );
  if (!snapshot)
    return (
      <main className="center-page">
        <TopBar />
        <div className="center-content">
          <div className="spinner" />
          <h1>Connecting…</h1>
          <p>
            {connectionState === "reconnecting"
              ? "Trying the room again."
              : "Finding the host."}
          </p>
        </div>
      </main>
    );
  if (snapshot.phase !== "lobby")
    return (
      <CardImageSource.Provider value={session}>
        <GameView
          snapshot={snapshot}
          session={session}
          connectionState={connectionState}
          onLeave={onLeave}
        />
      </CardImageSource.Provider>
    );

  const me = snapshot.players.find(
    (player) => player.id === session.localPlayerId,
  );
  const players = snapshot.players.filter((player) => !player.spectator);
  const spectators = snapshot.players.filter((player) => player.spectator);
  const selectedPacks = packs.filter((pack) =>
    snapshot.selectedPackIds.includes(pack.id),
  );
  const { SettingsForm, minimumLobbyPlayers } = presentationFor(
    snapshot.settings,
  );
  const issues = gameFor(snapshot.settings).config.validate(
    snapshot.settings,
    players.length,
    selectedPacks,
  );
  const canStart =
    players.length >= minimumLobbyPlayers &&
    !issues.some((issue) => issue.level === "error");
  const updateSettings = (
    settings: GameSettings,
    selected = snapshot.selectedPackIds,
  ) => {
    if (admin) admin.updateSettings(settings, selected);
  };
  const updateProfile = (changes: Partial<NonNullable<typeof me>>) => {
    if (!me) return;
    const profile = {
      name: me.name,
      avatar: me.avatar,
      avatarColor: me.avatarColor,
      spectator: me.spectator,
      ...changes,
    };
    partyActions(session).updateProfile(profile);
  };
  const kickPlayer = (player: Player) => {
    if (!admin || player.isHost) return;
    if (confirm(`Remove “${player.name}” from the game?`))
      admin.kickPlayer(player.id);
  };

  return (
    <main
      className={`page shell lobby-page ${preferences.cinematic ? "cinematic-mode" : ""}`}
    >
      <TopBar onBack={onLeave}>
        <span className={`connection ${connectionState}`}>
          <i />
          {connectionState.toUpperCase()}
        </span>
      </TopBar>
      <CinematicViewport enabled={preferences.cinematic}>
        <section className="room-hero">
          <div>
            <span className="eyebrow">ROOM CODE</span>
            <button
              className="room-code"
              title="Copy room code"
              onClick={() => {
                void navigator.clipboard.writeText(snapshot.roomCode);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              }}
            >
              {snapshot.roomCode}
              {copied ? <Check /> : <Copy />}
            </button>
          </div>
          <div className="room-stats">
            <div>
              <Users />
              <span>
                <b>
                  {players.length}/{snapshot.settings.maxPlayers}
                </b>{" "}
                players
              </span>
            </div>
            <div>
              <Eye />
              <span>
                <b>
                  {spectators.length}/{snapshot.settings.maxSpectators}
                </b>{" "}
                spectators
              </span>
            </div>
          </div>
        </section>
        <div className="lobby-grid">
          <section>
            <div className="section-heading">
              <div>
                <span className="eyebrow">LOBBY</span>
                <h2>Players</h2>
              </div>
            </div>
            <div className="player-grid">
              {players.map((player) => (
                <article
                  className={`player-card ${player.connected ? "" : "offline"}`}
                  key={player.id}
                >
                  <PlayerAvatar
                    name={player.avatar}
                    color={player.avatarColor}
                  />
                  <div>
                    <b>{player.name}</b>
                    <span>
                      {!player.connected ? (
                        "Reconnecting…"
                      ) : player.isHost ? (
                        <>
                          <Crown /> Host
                        </>
                      ) : player.waitingForNextHand ? (
                        "Joining next hand"
                      ) : (
                        "Player"
                      )}
                    </span>
                  </div>
                  {admin && !player.isHost && (
                    <button
                      type="button"
                      className="kick-player-button"
                      title={`Remove ${player.name}`}
                      aria-label={`Remove ${player.name}`}
                      onClick={() => kickPlayer(player)}
                    >
                      <X />
                    </button>
                  )}
                </article>
              ))}
              {Array.from(
                {
                  length: Math.min(
                    4,
                    Math.max(0, snapshot.settings.maxPlayers - players.length),
                  ),
                },
                (_, index) => (
                  <article className="player-card empty" key={index}>
                    <div className="avatar">+</div>
                    <div>
                      <b>Open seat</b>
                    </div>
                  </article>
                ),
              )}
            </div>
            {spectators.length > 0 && (
              <>
                <div className="section-heading small-heading">
                  <div>
                    <span className="eyebrow">SPECTATORS</span>
                  </div>
                </div>
                <div className="spectator-list">
                  {spectators.map((player) => (
                    <span key={player.id}>
                      <AvatarGlyph name={player.avatar} /> {player.name}
                      {admin && (
                        <button
                          type="button"
                          className="kick-player-button"
                          title={`Remove ${player.name}`}
                          aria-label={`Remove ${player.name}`}
                          onClick={() => kickPlayer(player)}
                        >
                          <X />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </>
            )}
          </section>
          <aside className="lobby-sidebar">
            <section className="panel game-summary">
              <div className="panel-title">
                <div>
                  <span className="eyebrow">GAME SETTINGS</span>
                  <h2>{snapshot.settings.name}</h2>
                </div>
                {admin && (
                  <button
                    className="icon-button small"
                    onClick={() => setShowSettings(true)}
                  >
                    <Settings2 />
                  </button>
                )}
              </div>
              <dl>
                <div>
                  <dt>Stages</dt>
                  <dd>{snapshot.settings.rounds.length}</dd>
                </div>
                <div>
                  <dt>Hands</dt>
                  <dd>
                    {snapshot.settings.rounds.reduce(
                      (sum, round) => sum + round.hands,
                      0,
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Win</dt>
                  <dd>{createWinRule(snapshot.settings).summary}</dd>
                </div>
                <div>
                  <dt>Packs</dt>
                  <dd>{selectedPacks.length}</dd>
                </div>
              </dl>
            </section>
            {issues.length > 0 && (
              <section className="panel lobby-issues">
                {issues.map((issue) => (
                  <p key={issue.message}>{issue.message}</p>
                ))}
              </section>
            )}
            {me && (
              <LobbyProfileEditor
                player={me}
                canChangeRole={true}
                roleError={roleChangeError(snapshot, me.id, !me.spectator)}
                onChange={updateProfile}
              />
            )}
            {admin ? (
              <button
                className="button primary start-button"
                disabled={!canStart}
                onClick={() => admin.start()}
              >
                {players.length < minimumLobbyPlayers
                  ? "Waiting for players…"
                  : "Start game"}{" "}
                →
              </button>
            ) : (
              <div className="ready-card">
                <span className="pulse-dot" /> Waiting for the host…
              </div>
            )}
          </aside>
        </div>
      </CinematicViewport>
      {showSettings && admin && (
        <div className="modal-backdrop rules-modal">
          <section className="panel lobby-settings shared-rules-modal">
            <button
              className="modal-close icon-button"
              onClick={() => setShowSettings(false)}
            >
              <X />
            </button>
            <section className="editor-heading">
              <div>
                <span className="eyebrow">HOST CONTROLS</span>
                <h1>Game rules</h1>
                <p>Changes apply to this lobby until the game starts.</p>
              </div>
            </section>
            <div className="setup-grid">
              <aside className="setup-sidebar rules-sidebar">
                <section className="panel">
                  <div className="panel-title">
                    <h2>Saved settings</h2>
                  </div>
                  {settingsRepo.all().map((item) => (
                    <button
                      className={`pack-list-item ${item.id === snapshot.settings.id ? "active" : ""}`}
                      key={item.id}
                      onClick={() => updateSettings(structuredClone(item))}
                    >
                      <b>{item.name}</b>
                      <span>{item.rounds.length} stages</span>
                    </button>
                  ))}
                </section>
                <section className="panel">
                  <h2>Card packs</h2>
                  <p className="sidebar-hint">
                    Choose the decks available to every stage.
                  </p>
                  <PackSelector
                    packs={packs}
                    selectedIds={snapshot.selectedPackIds}
                    onChange={(ids) => updateSettings(snapshot.settings, ids)}
                  />
                </section>
              </aside>
              <section className="settings-column">
                <SettingsForm
                  settings={snapshot.settings}
                  packs={selectedPacks}
                  onChange={updateSettings}
                />
              </section>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export { JoinCard } from "./JoinCard";
