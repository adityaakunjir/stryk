"use client";

import { useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import PusherClient from "pusher-js";

// We keep a single instance at module level to avoid duplicate connections
let pusherClientInstance: PusherClient | null = null;

export function RealtimeProvider() {
  const { user, isLoaded } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded || !user) return;

    // Initialize Pusher Client if not already initialized
    if (!pusherClientInstance) {
      const key = process.env.NEXT_PUBLIC_PUSHER_APP_KEY;
      const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
      
      if (key && cluster) {
        pusherClientInstance = new PusherClient(key, {
          cluster,
        });
      }
    }

    if (!pusherClientInstance) return;

    // Listen on a unique unauthenticated channel for this user
    const channelName = `user-${user.id}`;
    const channel = pusherClientInstance.subscribe(channelName);

    channel.bind("match-invite", (data: any) => {
      toast(`${data.senderName} invited you to a game`, {
        description: data.matchTitle,
        action: {
          label: "Open",
          onClick: () => {
            router.push(`/matches/${data.matchId}`);
          },
        },
        duration: 10000,
      });
    });

    channel.bind("friend-request", (data: any) => {
      toast(`${data.senderName} sent you a friend request`, {
        action: {
          label: "View",
          onClick: () => {
            router.push(`/notifications`);
          },
        },
        duration: 10000,
      });
    });

    return () => {
      channel.unbind("match-invite");
      channel.unbind("friend-request");
      pusherClientInstance?.unsubscribe(channelName);
    };
  }, [user, isLoaded, router]);

  return null;
}
