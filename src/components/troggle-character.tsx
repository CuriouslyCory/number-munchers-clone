interface TroggleCharacterProps {
  type: string;
}

export default function TroggleCharacter({ type }: TroggleCharacterProps) {
  // Different troggle types could have different colors
  const color = type === "random" ? "bg-purple-600" : "bg-red-600";

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className={`h-4/5 w-4/5 ${color} relative`}>
        {/* Eyes */}
        <div className="absolute start-1/4 top-1/4 h-1/5 w-1/5 rounded-full bg-white">
          <div className="absolute inset-1/4 rounded-full bg-black"></div>
        </div>
        <div className="absolute end-1/4 top-1/4 h-1/5 w-1/5 rounded-full bg-white">
          <div className="absolute inset-1/4 rounded-full bg-black"></div>
        </div>

        {/* Mouth */}
        <div className="absolute start-1/4 bottom-1/3 flex h-1/6 w-1/2 items-center justify-around bg-white">
          <div className="h-4/5 w-1/5 bg-black"></div>
          <div className="h-4/5 w-1/5 bg-black"></div>
        </div>

        {/* Legs */}
        <div className="absolute start-1/5 bottom-0 h-1/4 w-1/6 bg-purple-600"></div>
        <div className="absolute end-1/5 bottom-0 h-1/4 w-1/6 bg-purple-600"></div>
      </div>
    </div>
  );
}
