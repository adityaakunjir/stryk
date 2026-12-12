"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, Loader2, X, ChevronDown, KeyRound, Repeat, Lock, Trash2, CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { TabBar } from "@/components/tab-bar";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Surface, Chip, ScreenTitle, fieldClass, labelClass } from "@/components/ui/surface";
import { kickoffLabel } from "@/lib/use-football-week";
import { apiErrorText } from "@/lib/api-error";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "upcoming", label: "Upcoming" },
  { id: "nearby", label: "Nearby" },
] as const;

interface Match {
  id: string;
  title: string;
  location: string;
  matchDate: string;
  maxPlayers: number;
  status: string;
  hostId: string;
  createdAt: string;
  players: number;
  spotsLeft: number;
  participants: any[];
  privacy?: string;
}

export default function MatchesPage() {
  const router = useRouter();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "open" | "upcoming" | "nearby">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Create match modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createTitle, setCreateTitle] = useState("");
  const [createTurf, setCreateTurf] = useState("");
  const [createLocation, setCreateLocation] = useState("");
  const [createDateTime, setCreateDateTime] = useState("");
  const [createFormat, setCreateFormat] = useState("");
  const [createPrivacy, setCreatePrivacy] = useState("Public");
  const [createPassword, setCreatePassword] = useState("");
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");

  // Join loading states
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Match | null>(null);

  // Private join state
  const [showPrivateJoinModal, setShowPrivateJoinModal] = useState(false);
  const [privateJoinMatchId, setPrivateJoinMatchId] = useState<string | null>(null);
  const [privateJoinPassword, setPrivateJoinPassword] = useState("");

  // Join by code modal states
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joinPassword, setJoinPassword] = useState("");
  const [joinCodeLoading, setJoinCodeLoading] = useState(false);
  const [joinCodeError, setJoinCodeError] = useState("");

  // Toast state removed in favor of sonner

  // Sync profile to get current user ID
  useEffect(() => {
    const fetchUserId = async () => {
      try {
        const res = await fetch("/api/profile/me");
        const data = await res.json();
        if (data.success && data.player) {
          setCurrentUserId(data.player.id);
        } else if (data && data.id) {
          setCurrentUserId(data.id);
        }
      } catch {
        // Fallback handled gracefully
      }
    };
    fetchUserId();
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 250);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const fetchMatches = async () => {
    setLoading(true);
    try {
      let url = "/api/matches";
      const params = new URLSearchParams();
      if (filter !== "all") {
        params.append("filter", filter);
      }
      if (debouncedSearchQuery.trim()) {
        params.append("location", debouncedSearchQuery.trim());
      }
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const res = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data)) {
        setMatches(data);
      } else if (data.success && Array.isArray(data.data)) {
        setMatches(data.data);
      } else {
        setMatches([]);
      }
    } catch {
      // Ignored: empty state UI handles no matches
      setMatches([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, debouncedSearchQuery]);

  const handleJoinMatch = async (matchId: string, password?: string) => {
    setJoiningId(matchId);
    try {
      const res = await fetch("/api/matches/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId, password: password || null }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("You're in. See you on the pitch");
        setShowPrivateJoinModal(false);
        setPrivateJoinPassword("");
        setPrivateJoinMatchId(null);
        await fetchMatches();
      } else {
        toast.error(data.message || data.detail || "Couldn't join the game. Try again.");
      }
    } catch {
      toast.error("Something went wrong. Try again.");
    } finally {
      setJoiningId(null);
    }
  };

  const handleLeaveMatch = async (matchId: string) => {
    setJoiningId(matchId);
    try {
      const res = await fetch("/api/matches/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success("You left the game");
        await fetchMatches();
      } else {
        toast.error(apiErrorText(data, "Couldn't leave the game. Try again."));
      }
    } catch {
      toast.error("Something went wrong. Try again.");
    } finally {
      setJoiningId(null);
    }
  };

  const handleDeleteMatch = async (matchId: string) => {
    setJoiningId(matchId); // Reusing this for loading state
    try {
      const res = await fetch(`/api/matches/${matchId}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (data.success) {
        setDeleteTarget(null);
        toast.success("Game deleted");
        await fetchMatches();
      } else {
        toast.error(apiErrorText(data, "Couldn't delete the game. Try again."));
      }
    } catch {
      toast.error("Something went wrong. Try again.");
    } finally {
      setJoiningId(null);
    }
  };
  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinCodeLoading(true);
    setJoinCodeError("");

    try {
      const payload = {
        code: joinCode,
        password: joinPassword || null,
      };

      const res = await fetch(`/api/matches/join-by-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      
      if (res.ok && data.success) {
        setShowJoinModal(false);
        setJoinCode("");
        setJoinPassword("");
        toast.success("You're in. See you on the pitch");
        // Navigate to match details
        router.push(`/matches/${data.matchId}`);
      } else {
        const errMsg = typeof data.detail === "string" ? data.detail : (data.message || JSON.stringify(data));
        setJoinCodeError(errMsg);
      }
    } catch {
      setJoinCodeError("Something went wrong. Try again.");
    } finally {
      setJoinCodeLoading(false);
    }
  };

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    setCreateError("");

    try {
      const formatToPlayers: Record<string, number> = {
        "3v3": 6, "5v5": 10, "6v6": 12, "7v7": 14, "8v8": 16, "9v9": 18, "11v11": 22
      };

      const payload = {
        title: createTitle,
        turf: createTurf,
        location: createLocation,
        date_time: createDateTime,
        format: createFormat || "11v11",
        max_players: formatToPlayers[createFormat] || 22,
        password: createPrivacy === "Private" ? (createPassword || null) : null
      };

      const res = await fetch(`/api/matches`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.ok) {
        setShowCreateModal(false);
        setCreateTitle("");
        setCreateTurf("");
        setCreateLocation("");
        setCreateDateTime("");
        setCreateFormat("");
        setCreatePrivacy("Public");
        setCreatePassword("");
        
        // Re-fetch the full matches list so all fields + participants load correctly
        await fetchMatches();
      } else {
        const errMsg = typeof data.detail === "string" ? data.detail : (data.message || JSON.stringify(data));
        console.error("[STRYK] Create match failed:", errMsg);
        setCreateError(errMsg);
      }
    } catch (err) {
      console.error("[STRYK] Create match exception:", err);
      setCreateError("Something went wrong. Try again.");
    } finally {
      setCreateLoading(false);
    }
  };

  const createDisabled = createLoading || !createTitle.trim() || !createLocation.trim() || !createDateTime;

  return (
    <main className="fixed inset-0 flex items-start justify-center overflow-y-auto overflow-x-hidden overscroll-contain text-ink">
      <div className="relative min-h-[100dvh] w-full max-w-md pb-[calc(96px+env(safe-area-inset-bottom))]">
        <header className="s-topbar sticky top-0 z-30 space-y-3 px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))]">
          <ScreenTitle title="Play">
            <button type="button" onClick={() => setShowJoinModal(true)} aria-label="Join with a code" className="s-press grid size-11 place-items-center rounded-full border border-line bg-white/[0.04] text-ink-2 hover:text-ink">
              <KeyRound size={21} strokeWidth={1.8} />
            </button>
            <Link href="/recurring" aria-label="Weekly games" className="s-press grid size-11 place-items-center rounded-full border border-line bg-white/[0.04] text-ink-2 hover:text-ink">
              <Repeat size={21} strokeWidth={1.8} />
            </Link>
            <Button size="sm" className="ml-1" onClick={() => setShowCreateModal(true)}>
              <Plus /> Host
            </Button>
          </ScreenTitle>

          <label className="relative block">
            <span className="sr-only">Search by turf or city</span>
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              type="search"
              placeholder="Search turf or city"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn(fieldClass, "rounded-full pl-11 pr-11 [&::-webkit-search-cancel-button]:hidden")}
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery("")} aria-label="Clear search" className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-3 hover:text-ink">
                <X size={16} />
              </button>
            )}
          </label>

          <div className="s-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {FILTERS.map((f) => (
              <Chip key={f.id} selected={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</Chip>
            ))}
          </div>
        </header>

        <div className="px-4 pt-1">
          {loading ? (
            <div className="space-y-3" role="status" aria-label="Loading games">
              {[0, 1, 2].map((i) => <div key={i} className="h-[168px] s-skel rounded-3xl" />)}
            </div>
          ) : matches.length === 0 ? (
            <Surface className="s-rise px-6 py-8 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-volt/[0.12] text-volt"><CalendarPlus size={24} /></span>
              <p className="mt-4 text-[17px] font-semibold">No games found</p>
              <p className="mx-auto mt-1 max-w-[260px] text-[14px] leading-snug text-ink-2">
                {debouncedSearchQuery ? `Nothing matches "${debouncedSearchQuery}". Try another turf or city.` : "Be the first to host a game at your local turf."}
              </p>
              <Button className="mt-5" onClick={() => setShowCreateModal(true)}><Plus /> Host a game</Button>
            </Surface>
          ) : (
            <ul className="space-y-3">
              {matches.map((match, index) => {
                const isJoined = Boolean(currentUserId && match.participants?.some((p) => p.userId === currentUserId));
                const isHost = Boolean(currentUserId && match.hostId === currentUserId);
                const currentPlayers = match.players || (match.participants ? match.participants.length : 0);
                const maxPlayers = match.maxPlayers || 22;
                const isFull = currentPlayers >= maxPlayers;
                const spotsLeft = Math.max(0, maxPlayers - currentPlayers);
                const isPrivate = match.privacy === "private";
                const k = match.matchDate ? kickoffLabel(match.matchDate) : null;
                const busy = joiningId === match.id;

                const heading = (
                  <>
                    <span className="flex w-[52px] shrink-0 flex-col items-center overflow-hidden rounded-2xl border border-line-strong bg-black/40">
                      <span className="w-full bg-volt/[0.14] py-0.5 text-center text-[10px] font-bold uppercase tracking-wider text-volt">{k ? k.weekday : "Date"}</span>
                      <span className="py-1 font-display text-[26px] leading-none tabular-nums">{k ? k.dayOfMonth : "–"}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-bold leading-tight tracking-[-0.01em]">{match.title || "Untitled game"}</span>
                      <span className="block truncate text-[13px] text-ink-3">{k ? `${k.days <= 1 && k.days >= 0 ? `${k.day} · ` : ""}${k.time}` : "Time TBD"} · {match.location || "Location TBD"}</span>
                    </span>
                    {isJoined ? (
                      <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-volt/30 bg-volt/[0.12] px-2.5 py-1 text-[12px] font-bold text-volt"><span className="s-live-dot size-1.5" aria-hidden="true" />In</span>
                    ) : isPrivate ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[12px] font-semibold text-ink-2"><Lock size={12} /> Private</span>
                    ) : null}
                  </>
                );

                return (
                  <li key={match.id} className="s-rise" style={{ "--i": Math.min(index, 6) } as React.CSSProperties}>
                    <Surface className="s-stripes relative overflow-hidden p-4">
                      <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 size-36 rounded-full border border-white/[0.06]" />
                      {isJoined ? (
                        <Link href={`/matches/${match.id}`} className="s-press flex items-start gap-3">{heading}</Link>
                      ) : (
                        <div className="flex items-start gap-3">{heading}</div>
                      )}

                      <div className="mt-4">
                        <div className="flex items-center justify-between gap-2 text-[12px]">
                          <span className="flex items-center gap-2">
                            <span className="flex -space-x-2" aria-hidden="true">
                              {(match.participants || []).slice(0, 4).map((p: { userId?: string; username?: string; avatarUrl?: string }, pi: number) => (
                                <span key={p.userId ?? pi} className="grid size-6 place-items-center rounded-full border-2 border-[#121215] bg-[linear-gradient(160deg,#34343C,#1A1A1F)] text-[10px] font-bold text-ink-2">
                                  {(p.username || "?").charAt(0).toUpperCase()}
                                </span>
                              ))}
                            </span>
                            <span className="text-ink-2 tabular-nums">{currentPlayers}/{maxPlayers} players</span>
                          </span>
                          <span className={cn("font-semibold tabular-nums", isFull ? "text-live" : spotsLeft <= 2 ? "text-volt" : "text-ink-3")}>
                            {isFull ? "Full" : `${spotsLeft} spot${spotsLeft === 1 ? "" : "s"} left`}
                          </span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-[5px]" role="img" aria-label={`${currentPlayers} of ${maxPlayers} spots taken`}>
                          {Array.from({ length: Math.min(maxPlayers, 22) }, (_, si) => (
                            <span
                              key={si}
                              className={cn(
                                "size-[10px] rounded-full",
                                si < currentPlayers
                                  ? cn("s-pop", isFull ? "bg-live" : "bg-volt shadow-[0_0_8px_color-mix(in_srgb,var(--s-volt)_55%,transparent)]")
                                  : "border border-dashed border-white/25",
                              )}
                              style={si < currentPlayers ? ({ "--i": si * 0.4 } as React.CSSProperties) : undefined}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 flex gap-2">
                        {isJoined ? (
                          <>
                            <Button asChild size="sm" className="flex-1"><Link href={`/matches/${match.id}`}>Open lobby</Link></Button>
                            <Button size="sm" variant="outline" disabled={joiningId !== null} onClick={() => handleLeaveMatch(match.id)}>
                              {busy ? <Loader2 className="animate-spin" /> : "Leave"}
                            </Button>
                          </>
                        ) : isFull ? (
                          <Button size="sm" variant="outline" disabled className="flex-1">Game full</Button>
                        ) : (
                          <Button
                            size="sm"
                            className="flex-1"
                            disabled={joiningId !== null}
                            onClick={() => {
                              if (isPrivate) {
                                setPrivateJoinMatchId(match.id);
                                setShowPrivateJoinModal(true);
                              } else {
                                handleJoinMatch(match.id);
                              }
                            }}
                          >
                            {busy ? <><Loader2 className="animate-spin" /> Joining…</> : <>{isPrivate && <Lock />} Join game</>}
                          </Button>
                        )}
                        {isHost && (
                          <Button size="sm" variant="ghost" aria-label="Delete game" className="px-3 text-live hover:bg-live/10" disabled={joiningId !== null} onClick={() => setDeleteTarget(match)}>
                            <Trash2 />
                          </Button>
                        )}
                      </div>
                    </Surface>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <TabBar />

      <Sheet open={showCreateModal} onClose={() => { setShowCreateModal(false); setCreateError(""); }} title="Host a game">
        <form onSubmit={handleCreateMatch} className="space-y-4 pt-2">
          <div>
            <label htmlFor="create-title" className={labelClass}>Game name</label>
            <input id="create-title" type="text" placeholder="Sunday turf game" value={createTitle} onChange={(e) => setCreateTitle(e.target.value)} className={fieldClass} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="create-turf" className={labelClass}>Turf</label>
              <input id="create-turf" type="text" placeholder="Phoenix Turf" value={createTurf} onChange={(e) => setCreateTurf(e.target.value)} className={fieldClass} required />
            </div>
            <div>
              <label htmlFor="create-city" className={labelClass}>Area or city</label>
              <input id="create-city" type="text" placeholder="Andheri" value={createLocation} onChange={(e) => setCreateLocation(e.target.value)} className={fieldClass} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="create-format" className={labelClass}>Format</label>
              <div className="relative">
                <select id="create-format" value={createFormat} onChange={(e) => setCreateFormat(e.target.value)} className={cn(fieldClass, "appearance-none pr-10")} required>
                  <option value="" disabled>Choose</option>
                  <option value="3v3">3v3 · 6 players</option>
                  <option value="5v5">5v5 · 10 players</option>
                  <option value="6v6">6v6 · 12 players</option>
                  <option value="7v7">7v7 · 14 players</option>
                  <option value="8v8">8v8 · 16 players</option>
                  <option value="9v9">9v9 · 18 players</option>
                  <option value="11v11">11v11 · 22 players</option>
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-3" />
              </div>
            </div>
            <div>
              <label htmlFor="create-privacy" className={labelClass}>Who can join</label>
              <div className="relative">
                <select id="create-privacy" value={createPrivacy} onChange={(e) => setCreatePrivacy(e.target.value)} className={cn(fieldClass, "appearance-none pr-10")}>
                  <option value="Public">Anyone</option>
                  <option value="Private">With password</option>
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-3" />
              </div>
            </div>
          </div>
          <div>
            <label htmlFor="create-when" className={labelClass}>Date and kickoff time</label>
            <input id="create-when" type="datetime-local" value={createDateTime} onChange={(e) => setCreateDateTime(e.target.value)} className={fieldClass} required />
          </div>
          {createPrivacy === "Private" && (
            <div>
              <label htmlFor="create-password" className={labelClass}>Game password</label>
              <input id="create-password" type="text" placeholder="Share this with your squad" value={createPassword} onChange={(e) => setCreatePassword(e.target.value)} className={fieldClass} required />
            </div>
          )}
          {createError && <p role="alert" className="rounded-2xl bg-live/10 p-3 text-center text-[13px] font-medium text-live">{createError}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={createDisabled}>
            {createLoading ? <><Loader2 className="animate-spin" /> Creating…</> : "Create game"}
          </Button>
        </form>
      </Sheet>

      <Sheet open={showJoinModal} onClose={() => { setShowJoinModal(false); setJoinCodeError(""); }} title="Join with a code">
        <form onSubmit={handleJoinByCode} className="space-y-4 pt-2">
          <div>
            <label htmlFor="join-code" className={labelClass}>Invite code</label>
            <input id="join-code" type="text" inputMode="text" autoCapitalize="characters" placeholder="A9F2K1" value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} className={cn(fieldClass, "font-semibold tracking-[0.2em]")} required maxLength={10} />
          </div>
          <div>
            <label htmlFor="join-password" className={labelClass}>Password <span className="text-ink-3">(only for private games)</span></label>
            <input id="join-password" type="password" value={joinPassword} onChange={(e) => setJoinPassword(e.target.value)} className={fieldClass} />
          </div>
          {joinCodeError && <p role="alert" className="rounded-2xl bg-live/10 p-3 text-center text-[13px] font-medium text-live">{joinCodeError}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={joinCodeLoading || !joinCode.trim()}>
            {joinCodeLoading ? <><Loader2 className="animate-spin" /> Joining…</> : "Join game"}
          </Button>
        </form>
      </Sheet>

      <Sheet open={showPrivateJoinModal} onClose={() => setShowPrivateJoinModal(false)} title="Private game">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (privateJoinMatchId) handleJoinMatch(privateJoinMatchId, privateJoinPassword);
          }}
          className="space-y-4 pt-1"
        >
          <p className="text-[14px] text-ink-2">Ask the host for the password to join.</p>
          <div>
            <label htmlFor="private-password" className={labelClass}>Password</label>
            <input id="private-password" type="password" required value={privateJoinPassword} onChange={(e) => setPrivateJoinPassword(e.target.value)} className={fieldClass} />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={joiningId !== null || !privateJoinPassword.trim()}>
            {joiningId ? <><Loader2 className="animate-spin" /> Joining…</> : "Join game"}
          </Button>
        </form>
      </Sheet>
      <Sheet open={deleteTarget !== null} onClose={() => setDeleteTarget(null)} title="Delete this game?">
        <div className="space-y-4 pt-1">
          <p className="text-[14px] text-ink-2">
            {deleteTarget?.title ? <><span className="text-ink">{deleteTarget.title}</span> will be removed for everyone who joined. </> : null}
            This can&apos;t be undone.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" size="lg" onClick={() => setDeleteTarget(null)} disabled={joiningId !== null}>Keep it</Button>
            <Button size="lg" className="bg-live text-white hover:bg-live/90" disabled={joiningId !== null} onClick={() => deleteTarget && handleDeleteMatch(deleteTarget.id)}>
              {joiningId ? <><Loader2 className="animate-spin" /> Deleting…</> : "Delete game"}
            </Button>
          </div>
        </div>
      </Sheet>
    </main>
  );
}
