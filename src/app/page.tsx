import Link from "next/link";
import { Button } from "~/components/ui/button";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-blue-950 p-4 text-white">
      <h1 className="mb-8 font-mono text-4xl font-bold">NUMBER MUNCHERS</h1>
      <div className="w-full max-w-md space-y-6 text-center">
        <Link href="/game">
          <Button className="h-16 w-full bg-blue-600 text-2xl hover:bg-blue-700">
            Start Game
          </Button>
        </Link>
        <Link href="/instructions">
          <Button
            variant="outline"
            className="h-12 w-full border-white text-xl text-white hover:bg-blue-800"
          >
            Instructions
          </Button>
        </Link>
        <Link href="/high-scores">
          <Button
            variant="outline"
            className="h-12 w-full border-white text-xl text-white hover:bg-blue-800"
          >
            High Scores
          </Button>
        </Link>
      </div>
    </div>
  );
}
