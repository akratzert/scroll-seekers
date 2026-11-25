import { useEffect, useRef, useState } from "react";
import { builtinContentPack, builtinVerses, loadOptionalPacks, mergeContent, mergeVerses } from "../data/packs.ts";
import type { Tier, Verse } from "../scoring/types.ts";
import { generateRun } from "./generateRun.ts";
import { applyMastery, awardFor, betterTier, type Progress } from "./mastery.ts";
import { normalizeSeed, randomSeed } from "./rng.ts";
import { loadProgress, loadRun, loadSelection, saveProgress, saveRun, saveSelection } from "./storage.ts";
import type { Selection } from "./selection.ts";
import { setMany, setVerse } from "./selection.ts";
import type { DoorLink, ExpeditionScope, Run } from "./types.ts";

export type Screen =
  | "title"
  | "modes"
  | "atlas"
  | "section"
  | "book"
  | "shrines"
  | "options"
  | "map"
  | "door"
  | "progress"
  | "complete"
  | "practice";

export function useGame() {
  const [verses, setVerses] = useState<Verse[]>(builtinVerses);
  const [content, setContent] = useState(builtinContentPack);
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [run, setRun] = useState<Run | null>(() => loadRun());
  const [screen, setScreen] = useState<Screen>("title");
  const [activeLinkId, setActiveLinkId] = useState<string | null>(null);
  const [practiceId, setPracticeId] = useState<string | null>(null);
  const [packNote, setPackNote] = useState<string | null>(null);
  const [shelfReturn, setShelfReturn] = useState<Screen>("title");
  const [selection, setSelection] = useState<Selection>(() => loadSelection());
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [bookId, setBookId] = useState<string | null>(null);
  const [optionsReturn, setOptionsReturn] = useState<Screen>("modes");
  const progressRef = useRef(progress);
  const runRef = useRef(run);
  const versesRef = useRef(verses);
  const contentRef = useRef(content);
  const selectionRef = useRef(selection);

  useEffect(() => {
    progressRef.current = progress;
    runRef.current = run;
    versesRef.current = verses;
    contentRef.current = content;
    selectionRef.current = selection;
  });

  useEffect(() => {
    let cancel = false;
    void loadOptionalPacks().then((extra) => {
      if (cancel) return;
      if (extra.note) setPackNote(extra.note);
      if (extra.verses.length > 0) setVerses((current) => mergeVerses(current, extra.verses));
      if (extra.content) setContent((current) => mergeContent(current, extra.content!));
    });
    return () => {
      cancel = true;
    };
  }, []);

  function writeProgress(next: Progress) {
    progressRef.current = next;
    setProgress(next);
    saveProgress(next);
  }

  function writeRun(next: Run | null) {
    runRef.current = next;
    setRun(next);
    saveRun(next);
  }

  function writeSelection(next: Selection) {
    selectionRef.current = next;
    setSelection(next);
    saveSelection(next);
  }

  function begin(pool: Verse[], scope: ExpeditionScope, seedInput?: string) {
    if (pool.length === 0) return;
    const seed = normalizeSeed(seedInput) ?? randomSeed();
    const next = generateRun({
      seed,
      verses: pool,
      content: contentRef.current,
      progress: progressRef.current,
      scope,
    });
    writeRun(next);
    writeProgress({ ...progressRef.current, runsStarted: progressRef.current.runsStarted + 1 });
    setActiveLinkId(null);
    setScreen("map");
  }

  function start(seedInput?: string) {
    const off = new Set(selectionRef.current.deselected);
    begin(
      versesRef.current.filter((verse) => !off.has(verse.id)),
      { mode: "wander", title: "A wander", detail: "Verses from every wing you have left switched on." },
      seedInput,
    );
  }

  function noteAttempt(linkId: string, verseId: string, tier: Tier, peeked: boolean) {
    const current = runRef.current;
    if (!current) return;
    const link = current.links.find((item) => item.id === linkId);
    if (!link || link.awarded) return;
    const puzzle = link.puzzle.kind;
    const record = applyMastery(progressRef.current.verses[verseId], tier, puzzle);
    writeProgress({
      ...progressRef.current,
      verses: { ...progressRef.current.verses, [verseId]: record },
    });
    writeRun({
      ...current,
      links: current.links.map((item) =>
        item.id === linkId
          ? {
              ...item,
              attempts: item.attempts + 1,
              peeked: item.peeked || peeked,
              bestTier: betterTier(item.bestTier, tier),
            }
          : item,
      ),
    });
  }

  function openDoor(linkId: string, tier: Tier, peeked: boolean) {
    const current = runRef.current;
    if (!current) return;
    const link = current.links.find((item) => item.id === linkId);
    if (!link || link.awarded) return;
    const prize = awardFor(tier, link.role === "boss");
    const visited = current.visited.includes(link.to) ? current.visited : [...current.visited, link.to];
    const firstBoss = link.role === "boss" && !current.completed;
    writeRun({
      ...current,
      visited,
      lampOil: current.lampOil + prize.oil,
      pureSeals: current.pureSeals + (prize.seal ? 1 : 0),
      completed: current.completed || link.role === "boss",
      links: current.links.map((item) =>
        item.id === linkId
          ? {
              ...item,
              solved: true,
              awarded: true,
              peeked: item.peeked || peeked,
              bestTier: betterTier(item.bestTier, tier),
            }
          : item,
      ),
    });
    writeProgress({
      ...progressRef.current,
      doorsOpened: progressRef.current.doorsOpened + 1,
      lampOil: progressRef.current.lampOil + prize.oil,
      pureSeals: progressRef.current.pureSeals + (prize.seal ? 1 : 0),
      runsCompleted: progressRef.current.runsCompleted + (firstBoss ? 1 : 0),
    });
  }

  function advance() {
    const current = runRef.current;
    const link = current?.links.find((item) => item.id === activeLinkId);
    if (current && link?.solved) {
      const visited = current.visited.includes(link.to) ? current.visited : [...current.visited, link.to];
      writeRun({ ...current, position: link.to, visited });
    }
    setScreen(link?.role === "boss" && link.solved ? "complete" : "map");
  }

  function notePractice(verseId: string, tier: Tier, peeked: boolean) {
    const record = applyMastery(progressRef.current.verses[verseId], tier, "practice");
    const success = tier === "perfect" || tier === "meaning";
    writeProgress({
      ...progressRef.current,
      verses: { ...progressRef.current.verses, [verseId]: record },
      lampOil: progressRef.current.lampOil + (success && !peeked ? 2 : success ? 1 : 0),
      pureSeals: progressRef.current.pureSeals + (tier === "perfect" && !peeked ? 1 : 0),
    });
  }

  const activeLink: DoorLink | null = run?.links.find((link) => link.id === activeLinkId) ?? null;
  const practiceVerse = verses.find((verse) => verse.id === practiceId) ?? null;

  return {
    screen,
    verses,
    progress,
    run,
    packNote,
    activeLink,
    practiceVerse,
    start,
    continueRun() {
      const current = runRef.current;
      if (!current) return;
      setScreen(current.completed ? "complete" : "map");
    },
    abandon() {
      writeRun(null);
      setActiveLinkId(null);
      setScreen("title");
    },
    openProgress(from: Screen) {
      setShelfReturn(from);
      setScreen("progress");
    },
    closeProgress() {
      setScreen(shelfReturn === "door" ? "map" : shelfReturn);
    },
    openLink(id: string) {
      setActiveLinkId(id);
      setScreen("door");
    },
    walkTo(roomId: string) {
      const current = runRef.current;
      if (!current || !current.visited.includes(roomId)) return;
      writeRun({ ...current, position: roomId });
    },
    closeDoor() {
      setScreen("map");
    },
    noteAttempt,
    openDoor,
    advance,
    openPractice(verseId: string) {
      setPracticeId(verseId);
      setScreen("practice");
    },
    closePractice() {
      setScreen("progress");
    },
    notePractice,
    goTitle() {
      setScreen("title");
    },
    goMap() {
      setScreen("map");
    },
    goModes() {
      setScreen("modes");
    },
    goAtlas() {
      setScreen("atlas");
    },
    goShrines() {
      setScreen("shrines");
    },
    openSection(id: string) {
      setSectionId(id);
      setScreen("section");
    },
    openBook(id: string) {
      setBookId(id);
      setScreen("book");
    },
    openOptions(from: Screen) {
      setOptionsReturn(from);
      setScreen("options");
    },
    closeOptions() {
      setScreen(optionsReturn);
    },
    sectionId,
    bookId,
    selection,
    toggleVerse(verseId: string, on: boolean) {
      writeSelection(setVerse(selectionRef.current, verseId, on));
    },
    toggleMany(verseIds: string[], on: boolean) {
      writeSelection(setMany(selectionRef.current, verseIds, on));
    },
    selectAll() {
      writeSelection({ deselected: [] });
    },
    startPath(pool: Verse[], scope: ExpeditionScope, seedInput?: string) {
      begin(pool, scope, seedInput);
    },
  };
}
