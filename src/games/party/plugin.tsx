import { createCardApplication } from "./application";
import { partyGame } from "./definition";

export const partyPlugin = createCardApplication({
  definition: partyGame,
  title: "Party Cards",
  Heading: () => (
    <h1>
      PARTY
      <br />
      <em>CARDS</em>
    </h1>
  ),
  Artwork: () => (
    <div className="hero-art card-hero" aria-hidden="true">
      <div className="demo-black">My foolproof plan begins with ____.</div>
      <div className="demo-white">three raccoons with a business license</div>
    </div>
  ),
});
