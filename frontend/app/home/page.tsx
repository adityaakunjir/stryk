"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { AnimatePresence } from "framer-motion";
import { Loader2 } from "lucide-react";
import { usePlayer } from "@/components/player-context";
import { useUser, useAuth } from "@clerk/nextjs";
import { useStrykAuth } from "@/components/auth-provider";
import { HomeView, type SquadFriend } from "@/components/home-view";
import { useFootballWeek } from "@/lib/use-football-week";
import { BallLoader } from "@/components/ball";

function ModalLoading() {
  return <div role="status" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 text-volt"><Loader2 className="size-8 animate-spin" /><span className="sr-only">Loading panel…</span></div>;
}
const CardDetail = dynamic(() => import("@/components/card-detail").then(m => m.CardDetail), { loading: ModalLoading });
const ProgressionSpend = dynamic(() => import("@/components/progression-spend").then(m => m.ProgressionSpend), { loading: ModalLoading });

export default function HomePage() {
  const router = useRouter();
  const { user } = useUser();
  const { getToken } = useAuth();
  const { isLoaded: isAuthLoaded, isSignedIn } = useStrykAuth();
  const { playerData, isLoaded, getStats } = usePlayer();
  const week = useFootballWeek();

  const [showCardDossier, setShowCardDossier] = useState(false);
  const [showSquadModal, setShowSquadModal] = useState(false);
  const [showProgressionModal, setShowProgressionModal] = useState(false);
  const [progressionPoints, setProgressionPoints] = useState(0);
  const [friends, setFriends] = useState<SquadFriend[]>([]);
  const [friendRequests, setFriendRequests] = useState(0);
  useEffect(() => {
    if (!isAuthLoaded) return;
    if (!isSignedIn) {
      router.replace("/");
      return;
    }
    if (isLoaded && !playerData.username) {
      router.replace("/sync");
    }
  }, [isAuthLoaded, isSignedIn, isLoaded, playerData.username, router]);

  // The Squad tab on other screens links to /home#squad.
  useEffect(() => {
    if (window.location.hash !== "#squad") return;
    window.history.replaceState(null, "", window.location.pathname);
    queueMicrotask(() => setShowSquadModal(true));
  }, []);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    async function fetchProgression() {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await fetch("/api/player/progression-status", { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          setProgressionPoints(data.currentPoints || 0);
        }
      } catch {
        // Upgrade points are optional on Home.
      }
    }
    fetchProgression();
  }, [isLoaded, isSignedIn, getToken]);

  useEffect(() => {
    if (!isLoaded) return;
    async function fetchFriends() {
      try {
        const res = await fetch("/api/friends");
        const data = await res.json();
        if (data.success) {
          setFriends(data.friends.map((f: any) => ({
            name: f.user.fullName || f.user.username,
            handle: f.user.username,
            ovr: f.user.overall || 60,
            pos: f.user.position || "CAM",
            avatar: f.user.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(f.user.username)}&backgroundColor=26262b&textColor=e8e8ed`,
          })));
          setFriendRequests((data.incomingRequests || []).length);
        }
      } catch {
        // Friend data is nice-to-have on the home screen.
      }
    }
    fetchFriends();
  }, [isLoaded]);

  if (!isLoaded || !isAuthLoaded || !isSignedIn || !playerData.username) {
    return (
      <main className="fixed inset-0 flex items-center justify-center">
        <BallLoader label="Loading your home" />
      </main>
    );
  }

  return (
    <>
      <HomeView
        name={playerData.fullName || user?.fullName || user?.firstName || "Player"}
        position={playerData.position || "CAM"}
        playStyle={playerData.playStyle || "Playmaker"}
        rating={playerData.rating || 60}
        avatar={playerData.avatar}
        stats={getStats()}
        matchesPlayed={playerData.matchesPlayed}
        week={week}
        friends={friends}
        friendRequests={friendRequests}
        progressionPoints={progressionPoints}
        onOpenCard={() => setShowCardDossier(true)}
        onOpenProgression={() => setShowProgressionModal(true)}
        squadOpen={showSquadModal}
        onSquadOpenChange={setShowSquadModal}
      />
      <AnimatePresence>
        {showCardDossier && <CardDetail key="card" player={playerData} onClose={() => setShowCardDossier(false)} />}
      </AnimatePresence>
      {showProgressionModal && <ProgressionSpend isOpen onClose={() => setShowProgressionModal(false)} />}
    </>
  );
}
