import { Component, type ReactNode } from "react";
import { getActiveLocale } from "./i18n/active.ts";
import { LocaleProvider } from "./i18n/context.tsx";
import { translate } from "./i18n/messages.ts";
import { charterItems } from "./data/packs.ts";
import { isEntitled } from "./game/access.ts";
import { isSelected } from "./game/selection.ts";
import { useGame } from "./game/useGame.ts";
import { CharterScreen } from "./ui/Charter.tsx";
import { CompleteScreen } from "./ui/CompleteScreen.tsx";
import { DoorScreen } from "./ui/DoorScreen.tsx";
import { FindOverlay } from "./ui/FindOverlay.tsx";
import { MapScreen } from "./ui/MapScreen.tsx";
import { PracticeScreen } from "./ui/PracticeScreen.tsx";
import { ProfileScreen } from "./ui/ProfileScreen.tsx";
import { ProgressScreen } from "./ui/ProgressScreen.tsx";
import { OptionsScreen } from "./ui/OptionsScreen.tsx";
import { RelicHall } from "./ui/RelicHall.tsx";
import { AtlasScreen, BookScreen, ModeScreen, SectionScreen, ShrinesScreen } from "./ui/Roads.tsx";
import { TitleScreen } from "./ui/TitleScreen.tsx";
import { UpgradeScreen } from "./ui/UpgradeScreen.tsx";

export default function App() {
  return (
    <LocaleProvider>
      <ErrorBoundary>
        <Game />
      </ErrorBoundary>
    </LocaleProvider>
  );
}

function Game() {
  const game = useGame();
  const fullVersion = game.entitlement.fullVersion;
  const playable = game.verses.filter((verse) => isEntitled(verse, fullVersion) && isSelected(game.selection, verse.id));
  const roadProps = {
    verses: game.verses,
    progress: game.progress,
    selection: game.selection,
    fullVersion,
    showDeuterocanon: game.settings.showDeuterocanon,
    onTitle: game.goTitle,
    onOptions: () => game.openOptions(game.screen),
    onUpgrade: () => game.goUpgrade(game.screen),
  };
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
            selectedCount={playable.length}
            onStart={game.start}
            onContinue={game.continueRun}
            onProgress={() => game.openProgress("title")}
            onModes={game.goModes}
            onOptions={() => game.openOptions("title")}
            onProfile={() => game.goProfile("title")}
            onRelics={() => game.goRelics("title")}
          />
        )}
        {game.screen === "modes" && (
          <ModeScreen
            onRoad={game.goAtlas}
            onShrines={game.goShrines}
            onCharter={game.goCharter}
            onWander={() => game.start()}
            onTitle={game.goTitle}
            onOptions={() => game.openOptions("modes")}
            selectedCount={playable.length}
            total={game.verses.length}
            fullVersion={fullVersion}
          />
        )}
        {game.screen === "atlas" && (
          <AtlasScreen {...roadProps} onSection={game.openSection} onModes={game.goModes} />
        )}
        {game.screen === "section" && game.sectionId && (
          <SectionScreen
            {...roadProps}
            sectionId={game.sectionId}
            onAtlas={game.goAtlas}
            onBook={game.openBook}
          />
        )}
        {game.screen === "book" && game.bookId && (
          <BookScreen
            {...roadProps}
            bookId={game.bookId}
            onSection={() => (game.sectionId ? game.openSection(game.sectionId) : game.goAtlas())}
            onStart={game.startPath}
          />
        )}
        {game.screen === "shrines" && <ShrinesScreen {...roadProps} onModes={game.goModes} onStart={game.startPath} />}
        {game.screen === "charter" && (
          <CharterScreen
            items={game.charter}
            progress={game.progress}
            selection={game.selection}
            fullVersion={fullVersion}
            onBack={game.goModes}
            onUpgrade={() => game.goUpgrade("charter")}
            onStart={game.startPath}
          />
        )}
        {game.screen === "options" && (
          <OptionsScreen
            verses={game.verses}
            charter={game.charter}
            selection={game.selection}
            fullVersion={fullVersion}
            showDeuterocanon={game.settings.showDeuterocanon}
            hardMode={game.settings.hardMode}
            onBack={game.closeOptions}
            onToggle={game.toggleVerse}
            onToggleMany={game.toggleMany}
            onSelectAll={game.selectAll}
            onShowDeuterocanon={game.setShowDeuterocanon}
            onHardMode={game.setHardMode}
            onUpgrade={() => game.goUpgrade("options")}
          />
        )}
        {game.screen === "upgrade" && (
          <UpgradeScreen
            fullVersion={fullVersion}
            onBack={game.closeUpgrade}
            onPurchase={() => void game.purchase()}
            onRestore={() => void game.restore()}
          />
        )}
        {game.screen === "profile" && (
          <ProfileScreen
            progress={game.progress}
            awards={game.awards}
            treasures={game.treasures}
            scrolls={game.scrollLibrary}
            onBack={game.closeShelf}
            onRelics={() => game.goRelics("profile")}
          />
        )}
        {game.screen === "relics" && (
          <RelicHall items={[...game.verses, ...charterItems]} awards={game.awards} onBack={game.closeRelics} />
        )}
        {game.screen === "map" && game.run && (
          <MapScreen
            run={game.run}
            onOpenLink={game.openLink}
            onWalk={game.walkTo}
            onProgress={() => game.openProgress("map")}
            onTitle={game.goTitle}
            onAbandon={game.abandon}
            onOptions={() => game.openOptions("map")}
          />
        )}
        {game.screen === "door" && game.run && game.activeLink && (
          <DoorScreen
            run={game.run}
            link={game.activeLink}
            catalog={[...game.verses, ...game.charter]}
            onBack={game.closeDoor}
            onAttempt={(verseId, tier, peeked) => game.noteAttempt(game.activeLink!.id, verseId, tier, peeked)}
            onOpen={(tier, peeked) => game.openDoor(game.activeLink!.id, tier, peeked)}
            onAdvance={game.advance}
          />
        )}
        {game.screen === "progress" && (
          <ProgressScreen
            verses={[...game.verses, ...game.charter]}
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
        {game.notice && <FindOverlay notice={game.notice} onClose={game.dismissNotice} />}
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
            <h1>{translate(getActiveLocale(), "error.title")}</h1>
            <p>{translate(getActiveLocale(), "error.body")}</p>
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              {translate(getActiveLocale(), "error.relight")}
            </button>
          </main>
        </div>
      );
    }
    return this.props.children;
  }
}
