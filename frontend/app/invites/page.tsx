"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { CircleDot, Loader2, Mail, Users } from "lucide-react";
import { toast } from "sonner";
import { RequestCard, timeAgo } from "@/components/request-card";
import { BackHeader, EmptyState, Screen } from "@/components/ui/surface";
import { useBack } from "@/lib/use-back";

interface Invite {
  id: string;
  type: "team" | "match";
  teamId?: string;
  teamName?: string;
  teamLogo?: string;
  matchId?: string;
  matchTitle?: string;
  senderId?: string;
  senderName?: string;
  status: string;
  createdAt: string;
}

const stagger = (i: number) => ({ "--i": Math.min(i, 8) }) as CSSProperties;

export default function InvitesPage() {
  const back = useBack("/home");
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchInvites = async () => {
    try {
      const [teamRes, matchRes] = await Promise.all([fetch("/api/team/invite"), fetch("/api/matches/invites/me")]);
      let allInvites: Invite[] = [];
      if (teamRes.ok) {
        const teamData = await teamRes.json();
        if (teamData.success && teamData.invites) allInvites = allInvites.concat(teamData.invites.map((i: any) => ({ ...i, type: "team" })));
      }
      if (matchRes.ok) {
        const matchData = await matchRes.json();
        if (matchData.success && matchData.invites) allInvites = allInvites.concat(matchData.invites.map((i: any) => ({ ...i, type: "match" })));
      }
      allInvites.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setInvites(allInvites);
    } catch {
      // Empty state covers a failed load.
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvites();
  }, []);

  const handleRespond = async (invite: Invite, action: "accept" | "decline") => {
    setActionLoadingId(invite.id);
    try {
      let endpoint: string;
      let method: string;
      let body: Record<string, string> = {};
      if (invite.type === "team") {
        endpoint = action === "accept" ? "/api/team/accept" : "/api/team/invite";
        method = action === "accept" ? "POST" : "DELETE";
        body = { inviteId: invite.id };
      } else {
        endpoint = action === "accept" ? `/api/matches/invites/${invite.id}/accept` : `/api/matches/invites/${invite.id}/decline`;
        method = "POST";
      }
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: Object.keys(body).length > 0 ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(action === "accept" ? (invite.type === "team" ? "You joined the squad" : "You're in the game") : "Invite declined");
        await fetchInvites();
      } else {
        toast.error(data.message || data.detail || "Couldn't answer that invite. Try again.");
      }
    } catch {
      toast.error("Something went wrong. Try again.");
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <Screen>
      <BackHeader title="Invites" subtitle={invites.length ? `${invites.length} waiting for you` : undefined} onBack={back} />

      <div className="px-4 pt-1">
        {loading ? (
          <div className="grid place-items-center py-24 text-ink-3">
            <Loader2 className="animate-spin" size={28} aria-label="Loading" />
          </div>
        ) : invites.length === 0 ? (
          <EmptyState icon={<Mail size={24} />} title="No invites right now" body="When someone invites you to a game or a squad, it shows up here." />
        ) : (
          <ul className="space-y-3">
            {invites.map((invite, i) => (
              <li key={invite.id}>
                <RequestCard
                  style={stagger(i)}
                  icon={invite.type === "team" ? <Users size={20} /> : <CircleDot size={20} />}
                  who={(invite.type === "team" ? invite.teamName : invite.senderName) || "Someone"}
                  action={invite.type === "team" ? "invited you to their squad" : "invited you to a game"}
                  meta={`${invite.type === "team" ? "Squad invite" : invite.matchTitle || "Game invite"} · ${timeAgo(invite.createdAt)}`}
                  busy={actionLoadingId === invite.id}
                  disabled={actionLoadingId !== null}
                  acceptLabel={invite.type === "match" ? "Join" : "Accept"}
                  onAccept={() => handleRespond(invite, "accept")}
                  onDecline={() => handleRespond(invite, "decline")}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Screen>
  );
}
