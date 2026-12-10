"use client";

import { useState } from "react";
import { UserPlus, UserCheck, Clock, Loader2, UserMinus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

type FriendStatus = "none" | "pending_sent" | "pending_received" | "accepted";

interface FriendActionButtonProps {
  targetUserId: string;
  initialStatus: FriendStatus;
  requestId?: string; // Needed if pending_received
}

export function FriendActionButton({ targetUserId, initialStatus, requestId }: FriendActionButtonProps) {
  const [status, setStatus] = useState<FriendStatus>(initialStatus);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSendRequest = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/friends/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId })});
      const data = await res.json();
      if (data.success) {
        setStatus("pending_sent");
        toast.success("Friend request sent");
      } else {
        toast.error("Couldn't send the request. Try again.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Couldn't reach STRYK. Check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRespond = async (action: "accept" | "reject") => {
    if (!requestId) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/friends/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, action })});
      const data = await res.json();
      if (data.success) {
        setStatus(action === "accept" ? "accepted" : "none");
        if (action === "accept") {
          router.refresh();
        }
      }
    } catch (error) {
      console.error(error);
      toast.error("Couldn't reach STRYK. Check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  const base = "s-press flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold disabled:opacity-60";

  if (status === "accepted") {
    return (
      <div className={`${base} border border-line-strong text-ink-2`} role="status">
        <UserCheck size={18} /> Friends
      </div>
    );
  }

  if (status === "pending_sent") {
    return (
      <div className={`${base} border border-line text-ink-3`} role="status">
        <Clock size={18} /> Request sent
      </div>
    );
  }

  if (status === "pending_received") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => handleRespond("reject")} disabled={isLoading} className={`${base} border border-line-strong text-ink hover:bg-white/[0.06]`}>
          {isLoading ? <Loader2 className="size-4 animate-spin" /> : <UserMinus size={18} />} Decline
        </button>
        <button onClick={() => handleRespond("accept")} disabled={isLoading} className={`${base} bg-volt text-volt-ink`}>
          {isLoading ? <Loader2 className="size-4 animate-spin" /> : <UserCheck size={18} />} Accept
        </button>
      </div>
    );
  }

  return (
    <button onClick={handleSendRequest} disabled={isLoading} className={`${base} bg-volt text-volt-ink`}>
      {isLoading ? <Loader2 className="size-4 animate-spin" /> : <UserPlus size={18} />} Add friend
    </button>
  );
}
