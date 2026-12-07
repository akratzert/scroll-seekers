import { useEffect, useRef, useState } from "react";
import { shrineById } from "../data/atlas.ts";
import { bibleShelf, builtinContentPack, builtinVerses, charterItems, loadOptionalPacks, mergeContent, mergeVerses } from "../data/packs.ts";
import type { Tier, Verse } from "../scoring/types.ts";
import type { Notice } from "../ui/FindOverlay.tsx";
import { isEntitled } from "./access.ts";
import { recordRecall, type AwardGroup } from "./awards.ts";
import { createWebPreviewEntitlement } from "./entitlement.ts";
import { generateRun } from "./generateRun.ts";
import { applyMastery, awardFor, betterTier, type Progress } from "./mastery.ts";
import { normalizeSeed, randomSeed } from "./rng.ts";
import { grantScroll, planScrollDrop, scrollById } from "./scrolls.ts";
import { setMany, setVerse, type Selection } from "./selection.ts";
import {
  loadAwards,
  loadEntitlement,
  loadProgress,
  loadRun,
  loadScrollLibrary,
  loadSelection,
  loadSettings,
  loadTreasures,
  saveAwards,
  saveEntitlement,
  saveProgress,
  saveRun,
  saveScrollLibrary,
  saveSelection,
  saveSettings,
  saveTreasures,
} from "./storage.ts";
import { addTreasure, rollTreasure } from "./treasures.ts";
import type { DoorLink, ExpeditionScope, Run } from "./types.ts";

export type Screen =
  | "title"
  | "modes"
  | "atlas"
  | "section"
  | "book"
  | "shrines"
  | "charter"
  | "options"
  | "upgrade"
  | "relics"
  | "profile"
  | "map"
  | "door"
  | "progress"
  | "complete"
  | "practice";

function localDay(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const date = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${date}`;
}

function groupsFor(items: Verse[], verse: Verse): AwardGroup[] {
  const lines = items.filter((item) => !item.portion);
  const groups: AwardGroup[] = [
    {
      id: `book:${verse.bookId}`,
      name: verse.book,
      itemIds: lines.filter((item) => item.bookId === verse.bookId).map((item) => item.id),
    },
    {
      id: `section:${verse.section}`,
      name: verse.section,
      itemIds: lines.filter((item) => item.section === verse.section).map((item) => item.id),
    },
  ];
  for (const topic of verse.topics) {
    const shrine = shrineById(topic);
    if (!shrine) continue;
    groups.push({
      id: `shrine:${topic}`,
      name: shrine.name,
      itemIds: lines.filter((item) => item.topics.includes(topic)).map((item) => item.id),
    });
  }
  return groups;
}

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
  const [relicReturn, setRelicReturn] = useState<Screen>("title");
  const [selection, setSelection] = useState<Selection>(() => loadSelection());
  const [settings, setSettings] = useState(() => loadSettings());
  const [entitlement, setEntitlement] = useState(() => loadEntitlement());
  const [awards, setAwards] = useState(() => loadAwards());
  const [treasures, setTreasures] = useState(() => loadTreasures());
  const [scrollLibrary, setScrollLibrary] = useState(() => loadScrollLibrary());
  const [notice, setNotice] = useState<Notice | null>(null);
  const [, setNoticeQueue] = useState<Notice[]>([]);
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [bookId, setBookId] = useState<string | null>(null);
  const [optionsReturn, setOptionsReturn] = useState<Screen>("modes");
  const progressRef = useRef(progress);
  const runRef = useRef(run);
  const versesRef = useRef(verses);
  const contentRef = useRef(content);
  const selectionRef = useRef(selection);
  const settingsRef = useRef(settings);
  const entitlementRef = useRef(entitlement);
  const awardsRef = useRef(awards);
  const treasuresRef = useRef(treasures);
  const scrollsRef = useRef(scrollLibrary);

  useEffect(() => {
    progressRef.current = progress;
    runRef.current = run;
    versesRef.current = verses;
    contentRef.current = content;
    selectionRef.current = selection;
    settingsRef.current = settings;
    entitlementRef.current = entitlement;
    awardsRef.current = awards;
    treasuresRef.current = treasures;
    scrollsRef.current = scrollLibrary;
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

  function pushNotices(items: Notice[]) {
    if (items.length === 0) return;
    setNotice((current) => {
      if (current) {
        setNoticeQueue((queue) => [...queue, ...items]);
        return current;
      }
      const [first, ...rest] = items;
      if (rest.length) setNoticeQueue((queue) => [...queue, ...rest]);
      return first ?? null;
    });
  }

  function dismissNotice() {
    setNoticeQueue((queue) => {
      const [next, ...rest] = queue;
      setNotice(next ?? null);
      return rest;
    });
  }

  function shelf() {
    return bibleShelf(versesRef.current, settingsRef.current.showDeuterocanon);
  }

  function library() {
    return [...shelf(), ...charterItems];
  }

  function rememberAwards(verse: Verse, tier: Tier, peeked: boolean, kind: string, cracked: boolean, seed: string) {
    const previousStreak = awardsRef.current.streak;
    const record = applyMastery(progressRef.current.verses[verse.id], tier, kind);
    const result = recordRecall({
      awards: awardsRef.current,
      itemId: verse.id,
      reference: verse.reference,
      collection: verse.collection,
      tier,
      peeked,
      kind,
      cracked,
      day: localDay(),
      seed,
      mastery: record.mastery,
      groups: groupsFor(library(), verse),
    });
    awardsRef.current = result.awards;
    setAwards(result.awards);
    saveAwards(result.awards);
    writeProgress({ ...progressRef.current, verses: { ...progressRef.current.verses, [verse.id]: record } });
    pushNotices(result.events.map((event) => ({ type: "award", event })));
    return { record, streakGrew: result.awards.streak > previousStreak && result.awards.streak >= 3 };
  }

  function giveTreasure(seed: string, salt: string, channel: "chest" | "door" | "boss" | "streak") {
    const found = rollTreasure({
      seed,
      salt,
      channel,
      fullVersion: entitlementRef.current.fullVersion,
      owned: treasuresRef.current,
    });
    if (!found) return;
    const next = addTreasure(treasuresRef.current, found.id);
    treasuresRef.current = next;
    setTreasures(next);
    saveTreasures(next);
    pushNotices([{ type: "treasure", treasure: found }]);
  }

  function giveScroll(run: Run, placeId: string, becauseFinished: boolean): Run {
    const offer = run.scrollOffer;
    if (!offer || run.scrollClaimed) return run;
    if (offer.placeId !== placeId && !becauseFinished) return run;
    const scroll = scrollById(offer.scrollId);
    if (!scroll) return { ...run, scrollClaimed: true };
    const found = grantScroll(scrollsRef.current.found, scroll.id);
    const nextLibrary = { found };
    scrollsRef.current = nextLibrary;
    setScrollLibrary(nextLibrary);
    saveScrollLibrary(nextLibrary);
    pushNotices([{ type: "scroll", scroll, where: becauseFinished ? "The sanctum chest held a field note." : "Tucked beside the door." }]);
    return { ...run, scrollClaimed: true };
  }

  function begin(pool: Verse[], scope: ExpeditionScope, seedInput?: string) {
    const entitled = pool.filter((verse) => isEntitled(verse, entitlementRef.current.fullVersion));
    if (entitled.length === 0) return;
    const seed = normalizeSeed(seedInput) ?? randomSeed();
    const next = generateRun({
      seed,
      verses: entitled,
      content: contentRef.current,
      progress: progressRef.current,
      scope,
    });
    const places = [
      ...next.rooms.filter((room) => room.kind === "alcove").map((room) => `room:${room.id}`),
      ...next.links.map((link) => `door:${link.id}`),
    ];
    next.scrollOffer = planScrollDrop({
      seed,
      places,
      ownedIds: scrollsRef.current.found,
      fullVersion: entitlementRef.current.fullVersion,
    });
    next.scrollClaimed = false;
    next.lootedRooms = [];
    writeRun(next);
    writeProgress({ ...progressRef.current, runsStarted: progressRef.current.runsStarted + 1 });
    setActiveLinkId(null);
    setScreen("map");
  }

  function start(seedInput?: string) {
    const off = new Set(selectionRef.current.deselected);
    begin(
      shelf().filter((verse) => !off.has(verse.id)),
      { mode: "wander", title: "A wander", detail: "Verses from every wing you have left switched on." },
      seedInput,
    );
  }

  function noteAttempt(linkId: string, verseId: string, tier: Tier, peeked: boolean) {
    const current = runRef.current;
    if (!current) return;
    const link = current.links.find((item) => item.id === linkId);
    if (!link || link.awarded) return;
    const puzzle = link.puzzle.kind === "boss" ? "boss" : link.puzzle.kind;
    const verse = library().find((item) => item.id === verseId) ?? link.verse;
    const remembered = rememberAwards(verse, tier, peeked, puzzle, link.cracked, current.seed);
    if (remembered.streakGrew) giveTreasure(current.seed, `streak:${localDay()}`, "streak");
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
    let solvedRun: Run = {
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
    };
    const clean = (tier === "perfect" || tier === "meaning") && !peeked;
    if (clean) {
      giveTreasure(current.seed, `door:${link.id}`, link.role === "boss" ? "boss" : "door");
      solvedRun = giveScroll(solvedRun, `door:${link.id}`, link.role === "boss");
    }
    writeRun(solvedRun);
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
      let next: Run = { ...current, position: link.to, visited };
      const room = next.rooms.find((item) => item.id === link.to);
      if (room?.kind === "alcove" && !next.lootedRooms?.includes(room.id)) {
        giveTreasure(next.seed, `chest:${room.id}`, "chest");
        next = giveScroll(next, `room:${room.id}`, false);
        next = { ...next, lootedRooms: [...(next.lootedRooms ?? []), room.id] };
      }
      writeRun(next);
    }
    setScreen(link?.role === "boss" && link.solved ? "complete" : "map");
  }

  function notePractice(verseId: string, tier: Tier, peeked: boolean) {
    const verse = library().find((item) => item.id === verseId);
    if (!verse) return;
    const remembered = rememberAwards(verse, tier, peeked, "practice", false, "practice");
    const success = tier === "perfect" || tier === "meaning";
    writeProgress({
      ...progressRef.current,
      lampOil: progressRef.current.lampOil + (success && !peeked ? 2 : success ? 1 : 0),
      pureSeals: progressRef.current.pureSeals + (tier === "perfect" && !peeked ? 1 : 0),
    });
    if (remembered.streakGrew) giveTreasure("practice", `streak:${localDay()}`, "streak");
  }

  const visibleVerses = bibleShelf(verses, settings.showDeuterocanon);
  const activeLink: DoorLink | null = run?.links.find((link) => link.id === activeLinkId) ?? null;
  const practiceVerse = [...visibleVerses, ...charterItems].find((verse) => verse.id === practiceId) ?? null;

  return {
    screen,
    verses: visibleVerses,
    charter: charterItems,
    progress,
    run,
    settings,
    entitlement,
    awards,
    treasures,
    scrollLibrary,
    notice,
    dismissNotice,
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
    goCharter() {
      setScreen("charter");
    },
    goUpgrade(from: Screen) {
      setOptionsReturn(from);
      setScreen("upgrade");
    },
    closeUpgrade() {
      setScreen(optionsReturn);
    },
    goProfile(from: Screen) {
      setShelfReturn(from);
      setScreen("profile");
    },
    goRelics(from: Screen) {
      setRelicReturn(from);
      setScreen("relics");
    },
    closeRelics() {
      setScreen(relicReturn);
    },
    closeShelf() {
      setScreen(shelfReturn === "door" ? "map" : shelfReturn);
    },
    setShowDeuterocanon(on: boolean) {
      const next = { ...settingsRef.current, showDeuterocanon: on };
      settingsRef.current = next;
      setSettings(next);
      saveSettings(next);
    },
    async purchase() {
      const service = createWebPreviewEntitlement({
        load: () => entitlementRef.current,
        save: (value) => {
          entitlementRef.current = value;
          setEntitlement(value);
          saveEntitlement(value);
        },
      });
      await service.purchaseFullVersion();
    },
    async restore() {
      const service = createWebPreviewEntitlement({
        load: () => entitlementRef.current,
        save: (value) => {
          entitlementRef.current = value;
          setEntitlement(value);
          saveEntitlement(value);
        },
      });
      const next = await service.restorePurchases();
      entitlementRef.current = next;
      setEntitlement(next);
      saveEntitlement(next);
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
