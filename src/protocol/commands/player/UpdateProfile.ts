import type { Player, ProfilePayload } from "../../../shared/players";
import type { CommandContext } from "../Command";
import { isProfile } from "../validation";
import { PlayerCommand } from "./PlayerCommand";

export class UpdateProfile extends PlayerCommand<ProfilePayload> {
  readonly type = "UPDATE_PROFILE";
  protected validate = isProfile;

  protected run(
    context: CommandContext,
    player: Player,
    profile: ProfilePayload,
  ) {
    const { room } = context;
    if (room.state.phase !== "lobby") return;
    const error = room.engine.roleChangeError(player.id, profile.spectator);
    if (error) return context.reject(error);
    Object.assign(player, room.cleanProfile(profile));
    context.broadcast();
  }
}
