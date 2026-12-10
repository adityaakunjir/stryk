"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Bell, Loader2, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { MatchReminders } from "@/components/match-reminders";
import { RequestCard, timeAgo } from "@/components/request-card";
import { BackHeader, EmptyState, Screen, SectionHeader } from "@/components/ui/surface";
import { useBack } from "@/lib/use-back";
import { apiErrorText } from "@/lib/api-error";

interface Notification {
  id: string;
  type: "invite" | "friend_request";
  status: string;
  createdAt: string;
  teamId?: string;
  teamName?: string;
  userId?: string;
  userName?: string;
}

const stagger = (i: number) => ({ "--i": Math.min(i, 8) }) as CSSProperties;

export default function NotificationsPage() {
  const back = useBack("/home");
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchNotifications = async () => {
    try {
      const [teamRes, friendRes] = await Promise.all([fetch("/api/team/invite"), fetch("/api/friends")]);
      const teamData = await teamRes.json();
      const friendData = await friendRes.json();

      let allNotifs: Notification[] = [];
      if (teamData.success) {
        allNotifs = allNotifs.concat((teamData.invites || []).map((inv: any) => ({
          id: inv.id, type: "invite" as const, teamId: inv.teamId, teamName: inv.teamName, status: inv.status, createdAt: inv.createdAt,
        })));
      }
      if (friendData.success) {
        allNotifs = allNotifs.concat((friendData.incomingRequests || []).map((req: any) => ({
          id: req.id, type: "friend_request" as const, userId: req.user.id, userName: req.user.fullName || req.user.username, status: "pending", createdAt: req.createdAt,
        })));
      }
      allNotifs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setNotifications(allNotifs);
    } catch {
      // The empty state covers a failed load; reminders load on their own.
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleRespond = async (notifId: string, type: "invite" | "friend_request", action: "accept" | "decline") => {
    setActionLoadingId(notifId);
    try {
      let endpoint: string;
      let method: string;
      let body: Record<string, string>;
      if (type === "invite") {
        endpoint = action === "accept" ? "/api/team/accept" : "/api/team/invite";
        method = action === "accept" ? "POST" : "DELETE";
        body = { inviteId: notifId };
      } else {
        endpoint = "/api/friends/respond";
        method = "POST";
        body = { requestId: notifId, action: action === "accept" ? "accept" : "reject" };
      }
      const res = await fetch(endpoint, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success) {
        toast.success(
          action === "accept"
            ? type === "invite" ? "You joined the squad" : "You're now friends"
            : type === "invite" ? "Invite declined" : "Request declined",
        );
        await fetchNotifications();
      } else {
        toast.error(apiErrorText(data, "That didn't work. Try again."));
      }
    } catch {
      toast.error("Something went wrong. Try again.");
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <Screen>
      <BackHeader title="Notifications" subtitle={notifications.length ? `${notifications.length} waiting for you` : undefined} onBack={back} />

      <div className="space-y-6 px-4 pt-1">
        <section>
          <SectionHeader title="Requests" count={notifications.length || undefined} />
          {loading ? (
            <div className="grid place-items-center py-12 text-ink-3">
              <Loader2 className="animate-spin" size={24} aria-label="Loading" />
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState icon={<Bell size={24} />} title="You're all caught up" body="Friend requests and squad invites will show up here." />
          ) : (
            <ul className="space-y-3">
              {notifications.map((n, i) => (
                <li key={n.id}>
                  <RequestCard
                    style={stagger(i)}
                    icon={n.type === "invite" ? <Users size={20} /> : <UserPlus size={20} />}
                    who={(n.type === "invite" ? n.teamName : n.userName) || "Someone"}
                    action={n.type === "invite" ? "invited you to their squad" : "sent you a friend request"}
                    meta={`${n.type === "invite" ? "Squad invite" : "Friend request"} · ${timeAgo(n.createdAt)}`}
                    busy={actionLoadingId === n.id}
                    disabled={actionLoadingId !== null}
                    onAccept={() => handleRespond(n.id, n.type, "accept")}
                    onDecline={() => handleRespond(n.id, n.type, "decline")}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <MatchReminders />
      </div>
    </Screen>
  );
}
