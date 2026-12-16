import { type GameRule, rulePrompt } from "~/lib/game-logic";

interface GameHeaderProps {
  level: number;
  rule: GameRule;
  ruleValue: number;
}

export default function GameHeader({
  level,
  rule,
  ruleValue,
}: GameHeaderProps) {
  return (
    <div className="mb-4 text-center">
      <div className="mb-2 flex justify-between">
        <div className="font-mono text-xl">Level: {level}</div>
        <div className="invisible">Placeholder</div> {/* For alignment */}
      </div>
      <div className="mb-2 border-t-2 border-b-2 border-white py-1 font-mono text-2xl font-bold">
        {rulePrompt(rule, ruleValue)}
      </div>
    </div>
  );
}
