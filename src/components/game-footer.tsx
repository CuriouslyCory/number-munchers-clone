import MuncherCharacter from "./muncher-character";

interface GameFooterProps {
  score: number;
  lives: number;
}

export default function GameFooter({ score, lives }: GameFooterProps) {
  return (
    <div className="mt-4 flex items-center">
      <div className="font-mono text-xl">Score: </div>
      <div className="ml-2 min-w-[150px] border-2 border-white px-4 py-1 font-mono text-xl">
        {score}
      </div>
      <div className="ml-auto flex">
        {Array.from({ length: lives }).map((_, i) => (
          <div key={i} className="ml-2 h-12 w-12">
            <MuncherCharacter />
          </div>
        ))}
      </div>
    </div>
  );
}
