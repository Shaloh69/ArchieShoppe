// Reference: design/references/motion/attract-loop/
// The welcome loop's three messages, each on a gated sprite (sprites/attract-art, sprites/instruction-art).

import { AttractArt } from "@/components/attract-art/attract-art";
import { InstructionArt } from "@/components/instruction-art/instruction-art";

import type { AttractSlide } from "./attract-loop";

export const KIOSK_SLIDES: AttractSlide[] = [
  {
    id: "pickup",
    title: "Pick up what you bought",
    line: "Type your 6-character pickup code and your locker opens.",
    art: <AttractArt />,
  },
  {
    id: "sell",
    title: "Sell what you no longer use",
    line: "List it on the UniThrift website, then drop it in a locker here.",
    art: <InstructionArt name="place" />,
  },
  {
    id: "return",
    title: "Not what you expected?",
    line: "Ask for a refund, then put it back in a locker here.",
    art: <InstructionArt name="close" />,
  },
];
