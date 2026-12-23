import { PartyCardRules } from "../../engines/cards/party/PartyCardRules";
import { roleChangeError } from "./seating";
import { NAME_MAX_LENGTH, type ProfilePayload } from "../../shared/players";
import {
  type CardPack,
  type GameSettings,
  type LobbySnapshot,
} from "../../engines/cards/party/types";
import { GameFlow } from "../GameFlow";
import { projectSnapshot } from "./projectSnapshot";

export class GameRoom {
  readonly state: LobbySnapshot;
  readonly flow: GameFlow;
  private readonly images = new Map<string, string>();
  private readonly broadcast: () => void;
  private readonly fail: (reason: string) => void;

  constructor(
    code: string,
    host: ProfilePayload,
    settings: GameSettings,
    packs: CardPack[],
    broadcast: () => void,
    fail: (reason: string) => void,
  ) {
    this.broadcast = broadcast;
    this.fail = fail;
    this.state = {
      roomCode: code,
      settings: structuredClone(settings),
      selectedPackIds: packs.map((pack) => pack.id),
      phase: "lobby",
      serverTime: Date.now(),
      players: [
        {
          ...host,
          id: "host",
          spectator:
            host.spectator &&
            settings.allowSpectators &&
            settings.maxSpectators > 0,
          connected: true,
          isHost: true,
        },
      ],
    };
    this.flow = new GameFlow(this.state, structuredClone(packs), broadcast);
    for (const pack of packs)
      for (const [id, data] of Object.entries(pack.images ?? {}))
        this.images.set(`${pack.id}:${id}`, data);
  }

  viewFor(id: string) {
    return projectSnapshot(this.state, id);
  }

  imageFor(id: string, imageId: string) {
    if (id === "host") return this.images.get(imageId);
    const game = this.state.game;
    if (!game) return;
    const visible = [
      game.blackCard,
      ...(game.hands[id] ?? []),
      ...(this.state.phase === "answering"
        ? (game.submissions[id] ?? [])
        : Object.values(game.submissions).flat()),
    ];
    if (visible.some((card) => card.imageId === imageId))
      return this.images.get(imageId);
  }

  // Return a rejection reason before binding the connection to this seat.
  admit(id: string, profile: ProfilePayload): string | undefined {
    const { players, settings, phase } = this.state;
    const existing = players.find((player) => player.id === id);
    if (existing) {
      existing.connected = true;
      return;
    }
    const occupied = players.filter(
      (p) => !p.spectator || p.waitingForNextHand,
    ).length;
    const openSeat = occupied < settings.maxPlayers;
    const active = phase !== "lobby";
    const waitingForNextHand =
      active && !profile.spectator && openSeat && settings.lateJoin;
    const spectator = profile.spectator || active || !openSeat;
    if (spectator) {
      if (players.filter((p) => p.spectator).length >= settings.maxSpectators)
        return `The spectator limit (${settings.maxSpectators}) has been reached.`;
      if (!waitingForNextHand && !settings.allowSpectators)
        return "This room is not accepting spectators.";
      if (
        !profile.spectator &&
        !waitingForNextHand &&
        settings.fullRoomFallback === "reject"
      )
        return "This game is not accepting another player right now.";
    }
    players.push({
      ...this.cleanProfile(profile),
      id,
      spectator,
      waitingForNextHand,
      connected: true,
      isHost: false,
    });
  }

  depart(id: string, voluntary: boolean) {
    if (voluntary && this.state.phase === "lobby") {
      this.state.players = this.state.players.filter(
        (player) => player.id !== id,
      );
    } else {
      const player = this.state.players.find((player) => player.id === id);
      if (player) player.connected = false;
    }
    this.broadcast();
  }

  updateSettings(settings: GameSettings, selectedPackIds: string[]) {
    if (this.state.phase !== "lobby") return;
    if (
      settings.maxPlayers <
        this.state.players.filter((p) => !p.spectator || p.waitingForNextHand)
          .length ||
      settings.maxSpectators <
        this.state.players.filter((p) => p.spectator).length
    ) {
      this.fail(
        "Seat limits cannot be lower than the number of occupied seats.",
      );
      return;
    }
    this.state.settings = structuredClone(settings);
    this.state.selectedPackIds = [...selectedPackIds];
    this.broadcast();
  }
  setPlayerSpectator(playerId: string, spectator: boolean) {
    const player = this.state.players.find((item) => item.id === playerId);
    if (!player?.connected || this.state.phase === "finished") return false;
    const error = roleChangeError(this.state, playerId, spectator);
    if (error) {
      this.fail(error);
      return false;
    }
    if (!spectator && player.spectator && this.state.phase !== "lobby") {
      player.waitingForNextHand = true;
    } else {
      player.spectator = spectator;
      player.waitingForNextHand = false;
      const game = this.state.game;
      if (spectator && game) {
        if (["answering", "reveal", "judging"].includes(this.state.phase)) {
          delete game.submissions[playerId];
          game.lockedPlayerIds = game.lockedPlayerIds.filter(
            (id) => id !== playerId,
          );
          game.revealOrder = game.revealOrder.filter((id) => id !== playerId);
        }
        if (game.judgeId === playerId) {
          const replacement = this.state.players.find(
            (p) => !p.spectator && p.connected,
          );
          if (replacement) {
            game.judgeId = replacement.id;
            if (
              this.state.phase === "answering" &&
              !this.flow.currentRound().allowJudgeToSubmit
            )
              PartyCardRules.unlock(game, replacement.id);
          }
        }
      }
    }
    this.broadcast();
    return true;
  }
  kickPlayer(playerId: string) {
    const player = this.state.players.find((item) => item.id === playerId);
    if (!player || player.isHost) return;
    this.state.players = this.state.players.filter(
      (item) => item.id !== playerId,
    );
    this.removePlayerFromGame(playerId);
  }
  reassignPlayer(sourceId: string, targetId: string) {
    const source = this.state.players.find((player) => player.id === sourceId);
    const target = this.state.players.find((player) => player.id === targetId);
    if (
      !this.state.game ||
      !source?.connected ||
      source.isHost ||
      !target ||
      target.isHost ||
      target.spectator ||
      sourceId === targetId
    )
      return false;
    source.connected = false;
    source.waitingForNextHand = false;
    if (source.spectator)
      this.state.players = this.state.players.filter(
        (player) => player.id !== sourceId,
      );
    target.connected = true;
    target.waitingForNextHand = false;
    return true;
  }
  private removePlayerFromGame(playerId: string) {
    const game = this.state.game;
    if (!game) return;
    delete game.hands[playerId];
    delete game.discardsThisTurn[playerId];
    delete game.discardsThisStage[playerId];
    delete game.submissions[playerId];
    delete game.scores[playerId];
    delete game.reactions[playerId];
    delete game.reactionTotals[playerId];
    game.lockedPlayerIds = game.lockedPlayerIds.filter((id) => id !== playerId);
    game.revealOrder = game.revealOrder.filter((id) => id !== playerId);
    Object.values(game.reactions).forEach((reactions) => {
      const remaining = reactions.filter(
        (reaction) => reaction.targetPlayerId !== playerId,
      );
      reactions.splice(0, reactions.length, ...remaining);
    });
    if (game.winnerId === playerId) game.winnerId = undefined;
    if (game.judgeId !== playerId) return;
    const replacement = this.state.players.find(
      (player) => !player.spectator && player.connected,
    );
    game.judgeId = replacement?.id ?? "host";
    if (
      this.state.phase === "answering" &&
      !this.flow.currentRound().allowJudgeToSubmit
    ) {
      delete game.submissions[game.judgeId];
      game.lockedPlayerIds = game.lockedPlayerIds.filter(
        (id) => id !== game.judgeId,
      );
    }
  }
  cleanProfile(profile: ProfilePayload): ProfilePayload {
    return {
      name:
        String(profile.name || "Player")
          .trim()
          .slice(0, NAME_MAX_LENGTH) || "Player",
      avatar: String(profile.avatar || "✦"),
      avatarColor: /^#[0-9a-f]{6}$/i.test(profile.avatarColor)
        ? profile.avatarColor
        : "#ffc83d",
      spectator: Boolean(profile.spectator),
    };
  }
}
