import { Component, type ReactNode } from "react";
import { useGame } from "./game/useGame.ts";
import { CompleteScreen } from "./ui/CompleteScreen.tsx";
import { DoorScreen } from "./ui/DoorScreen.tsx";
import { MapScreen } from "./ui/MapScreen.tsx";
import { PracticeScreen } from "./ui/PracticeScreen.tsx";
import { ProgressScreen } from "./ui/ProgressScreen.tsx";
import { TitleScreen } from "./ui/TitleScreen.tsx";

export default function App() {
  return (
    <ErrorBoundary>
      <Game />
    </ErrorBoundary>
  );
}

function Game() {
  const game = useGame();
  return (
    <div className="app">
      <a className="skip" href="#main">
        Skip to the expedition
      </a>
      <main id="main">
        {game.screen === "title" && (
          <TitleScreen
            progress={game.progress}
            run={game.run}
            packNote={game.packNote}
            verseCount={game.verses.length}
            onStart={game.start}
            onContinue={game.continueRun}
            onProgress={() => game.openProgress("title")}
          />
        )}
        {game.screen === "map" && game.run && (
          <MapScreen
            run={game.run}
            onOpenLink={game.openLink}
            onWalk={game.walkTo}
            onProgress={() => game.openProgress("map")}
            onTitle={game.goTitle}
            onAbandon={game.abandon}
          />
        )}
        {game.screen === "door" && game.run && game.activeLink && (
          <DoorScreen
            run={game.run}
            link={game.activeLink}
            catalog={game.verses}
            onBack={game.closeDoor}
            onAttempt={(verseId, tier, peeked) => game.noteAttempt(game.activeLink!.id, verseId, tier, peeked)}
            onOpen={(tier, peeked) => game.openDoor(game.activeLink!.id, tier, peeked)}
            onAdvance={game.advance}
          />
        )}
        {game.screen === "progress" && (
          <ProgressScreen
            verses={game.verses}
            progress={game.progress}
            onPractice={game.openPractice}
            onBack={game.closeProgress}
          />
        )}
        {game.screen === "practice" && game.practiceVerse && (
          <PracticeScreen
            verse={game.practiceVerse}
            onBack={game.closePractice}
            onGraded={(tier, peeked) => game.notePractice(game.practiceVerse!.id, tier, peeked)}
          />
        )}
        {game.screen === "complete" && game.run && (
          <CompleteScreen
            run={game.run}
            onMap={game.goMap}
            onAgain={() => game.start()}
            onProgress={() => game.openProgress("complete")}
          />
        )}
      </main>
    </div>
  );
}

type BoundaryState = { message: string | null };

class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { message: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { message: error.message };
  }

  render() {
    if (this.state.message) {
      return (
        <div className="app">
          <main className="panel error-panel">
            <h1>The lamp flickered</h1>
            <p>This room failed to render. Your shelf is still saved on this device.</p>
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              Relight the lamp
            </button>
          </main>
        </div>
      );
    }
    return this.props.children;
  }
}
