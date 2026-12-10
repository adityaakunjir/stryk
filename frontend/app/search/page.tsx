"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Loader2, Search, UserSearch, X } from "lucide-react";
import { usePlayer } from "@/components/player-context";
import { Avatar, BackHeader, Chip, EmptyState, Screen, Surface, fieldClass } from "@/components/ui/surface";
import { useBack } from "@/lib/use-back";
import { cn } from "@/lib/utils";

const positionsList = ["ST", "LW", "RW", "CAM", "CM", "CDM", "LM", "RM", "CB", "LB", "RB", "GK"];
const stylesList = ["Speedster", "Playmaker", "Poacher", "Box-to-Box", "Finisher", "Destroyer", "Target Man"];

type SearchResult = {
  id: string;
  fullName: string | null;
  username: string;
  avatarUrl: string | null;
  position: string | null;
  playStyle: string | null;
  overall: number;
};

export default function SearchPage() {
  const back = useBack("/home");
  const { playerData } = usePlayer();
  const currentUsername = playerData.username;
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [position, setPosition] = useState("");
  const [playStyle, setPlayStyle] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState(false);

  const handleSearch = useCallback(async () => {
    if (!query && !position && !playStyle) {
      setResults([]);
      setHasSearched(false);
      return;
    }
    setIsSearching(true);
    setHasSearched(true);
    setSearchError(false);
    try {
      const params = new URLSearchParams();
      if (query) params.append("q", query);
      if (position) params.append("pos", position);
      if (playStyle) params.append("style", playStyle);
      const res = await fetch(`/api/search?${params.toString()}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setResults(currentUsername ? data.filter((p: SearchResult) => p.username?.toLowerCase() !== currentUsername.toLowerCase()) : data);
      } else {
        setResults([]);
      }
    } catch {
      setSearchError(true);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [query, position, playStyle, currentUsername]);

  // Debounce: one request 400 ms after the last change.
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (query || position || playStyle) {
        handleSearch();
      } else {
        setResults([]);
        setHasSearched(false);
      }
    }, 400);
    return () => clearTimeout(timeoutId);
  }, [query, position, playStyle, handleSearch]);

  const filtersOn = Boolean(position || playStyle);

  return (
    <Screen>
      <BackHeader title="Find players" onBack={back} />

      <div className="space-y-4 px-4 pt-1">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            inputMode="search"
            autoComplete="off"
            enterKeyHint="search"
            aria-label="Search by name or username"
            placeholder="Name or @username"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(fieldClass, "pl-11 pr-11")}
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); inputRef.current?.focus(); }}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink-3 hover:text-ink"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="space-y-2">
          <div className="s-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Position">
            <Chip selected={!position} onClick={() => setPosition("")}>Any position</Chip>
            {positionsList.map((p) => (
              <Chip key={p} selected={position === p} onClick={() => setPosition(position === p ? "" : p)}>{p}</Chip>
            ))}
          </div>
          <div className="s-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Play style">
            <Chip selected={!playStyle} onClick={() => setPlayStyle("")}>Any style</Chip>
            {stylesList.map((s) => (
              <Chip key={s} selected={playStyle === s} onClick={() => setPlayStyle(playStyle === s ? "" : s)}>{s}</Chip>
            ))}
          </div>
          {filtersOn && (
            <button type="button" onClick={() => { setPosition(""); setPlayStyle(""); }} className="min-h-11 text-[14px] font-semibold text-volt">
              Clear filters
            </button>
          )}
        </div>

        {isSearching && results.length === 0 ? (
          <div className="grid place-items-center py-16 text-ink-3">
            <Loader2 className="animate-spin" size={24} aria-label="Searching" />
          </div>
        ) : searchError ? (
          <EmptyState icon={<Search size={24} />} title="Search didn't go through" body="Check your connection and try again." />
        ) : !hasSearched ? (
          <EmptyState icon={<UserSearch size={24} />} title="Find your next teammate" body="Search by name, or pick a position or play style." />
        ) : results.length === 0 ? (
          <EmptyState icon={<UserSearch size={24} />} title="No players found" body="Try a different name or fewer filters." />
        ) : (
          <section aria-live="polite">
            <p className="mb-2 px-1 text-[13px] text-ink-3">
              {results.length} {results.length === 1 ? "player" : "players"}
              {isSearching && <Loader2 size={12} className="ml-2 inline animate-spin" aria-hidden="true" />}
            </p>
            <Surface className="divide-y divide-line overflow-hidden">
              {results.map((player) => (
                <Link key={player.id} href={`/player/${player.username}`} className="s-press flex min-h-[72px] items-center gap-3 px-4 py-3 hover:bg-white/[0.03]">
                  <Avatar src={player.avatarUrl} name={player.fullName || player.username} size={48} ovr={player.overall ?? 60} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{player.fullName || "Player"}</span>
                    <span className="block truncate text-[13px] text-ink-3">
                      @{player.username}
                      {player.position ? ` · ${player.position}` : ""}
                      {player.playStyle ? ` · ${player.playStyle}` : ""}
                    </span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-ink-3" />
                </Link>
              ))}
            </Surface>
          </section>
        )}
      </div>
    </Screen>
  );
}
