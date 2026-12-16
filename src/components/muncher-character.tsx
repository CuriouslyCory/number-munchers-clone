export default function MuncherCharacter() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="relative h-4/5 w-4/5 bg-green-500">
        {/* Eyes */}
        <div className="absolute start-1/4 top-1/4 h-1/5 w-1/5 rounded-full bg-white"></div>
        <div className="absolute end-1/4 top-1/4 h-1/5 w-1/5 rounded-full bg-white"></div>

        {/* Mouth */}
        <div className="absolute start-1/4 bottom-1/4 h-1/5 w-1/2 bg-black"></div>

        {/* Legs */}
        <div className="absolute start-1/4 bottom-0 h-1/4 w-1/6 bg-green-500"></div>
        <div className="absolute end-1/4 bottom-0 h-1/4 w-1/6 bg-green-500"></div>
      </div>
    </div>
  );
}
