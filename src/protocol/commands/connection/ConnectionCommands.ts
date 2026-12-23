import type { Player, ProfilePayload } from "../../../shared/players";
import { Command, type CommandContext } from "../Command";
import { isProfile, isRecord, noPayload } from "../validation";
import { PlayerCommand } from "../player/PlayerCommand";

type JoinPayload = { profile: ProfilePayload; resumeToken: string };

export class Join extends Command<JoinPayload> {
  readonly type = "JOIN";

  protected validate(value: unknown): value is JoinPayload {
    return (
      isRecord(value) &&
      isProfile(value.profile) &&
      typeof value.resumeToken === "string" &&
      /^[a-zA-Z0-9-]{1,80}$/.test(value.resumeToken)
    );
  }

  protected execute(
    { remote }: CommandContext,
    { profile, resumeToken }: JoinPayload,
  ) {
    // Older clients also send a seat ID. Only the token establishes identity.
    remote?.join(profile, resumeToken);
  }
}

export class Ping extends Command {
  readonly type = "PING";
  protected validate = noPayload;
  protected execute({ remote }: CommandContext) {
    remote?.send({ type: "PONG" });
  }
}

export class Leave extends PlayerCommand {
  readonly type = "LEAVE";
  protected validate = noPayload;
  protected run({ remote }: CommandContext) {
    remote?.leave();
  }
}

export class RequestSnapshot extends PlayerCommand {
  readonly type = "REQUEST_SNAPSHOT";
  protected validate = noPayload;
  protected run({ remote, room }: CommandContext, player: Player) {
    remote?.send({ type: "SNAPSHOT", payload: room.engine.viewFor(player.id) });
  }
}

type ImageRequest = { imageId: string };

export class RequestImage extends PlayerCommand<ImageRequest> {
  readonly type = "REQUEST_IMAGE";

  protected validate(value: unknown): value is ImageRequest {
    return isRecord(value) && typeof value.imageId === "string";
  }

  protected run(
    { remote, room }: CommandContext,
    player: Player,
    { imageId }: ImageRequest,
  ) {
    remote?.send({
      type: "IMAGE",
      payload: {
        imageId,
        data: room.engine.imageFor(player.id, imageId) ?? null,
      },
    });
  }
}
