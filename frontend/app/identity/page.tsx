"use client";

import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { useUser, useAuth } from "@clerk/nextjs";
import { AtSign, Camera, Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import * as Sentry from "@sentry/nextjs";

import { Button } from "@/components/ui/button";
import { fieldClass, labelClass } from "@/components/ui/surface";
import { usePlayer } from "@/components/player-context";
import { PlayerCardArt } from "@/components/player-card-art";
import { ImageCropper } from "@/components/image-cropper";
import { OnboardingShell } from "@/components/onboarding-shell";
import { cn } from "@/lib/utils";

// 500ms debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function IdentityPage() {
  const router = useRouter();
  const { user, isLoaded: clerkLoaded } = useUser();
  const { getToken } = useAuth();
  const { playerData, updatePlayerData, getStats } = usePlayer();

  const [fullName, setFullName] = useState(playerData?.fullName || "");
  const [username, setUsername] = useState(playerData?.username || "");
  const [avatar, setAvatar] = useState(playerData?.avatar || "");
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">("idle");
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Debounced username
  const debouncedUsername = useDebounce(username, 500);

  const autofillAttempted = useRef(false);
  const contextSynced = useRef(false);

  // Autofill from Clerk
  useEffect(() => {
    if (clerkLoaded && user && !autofillAttempted.current) {
      autofillAttempted.current = true;
      if (!fullName && !playerData?.fullName && user.fullName) {
        setFullName(user.fullName);
      }
      if (!avatar && !playerData?.avatar && user.imageUrl) {
        setAvatar(user.imageUrl);
      }
    }
  }, [clerkLoaded, user, fullName, avatar, playerData]);

  // Sync with context on load
  useEffect(() => {
    if (playerData && !contextSynced.current) {
      // Only sync if there is actually data, so we don't prematurely lock it out
      if (playerData.fullName || playerData.username || playerData.avatar) {
        contextSynced.current = true;
        queueMicrotask(() => {
          if (playerData.fullName && !fullName) setFullName(playerData.fullName);
          if (playerData.username && !username) setUsername(playerData.username);
          if (playerData.avatar && !avatar) setAvatar(playerData.avatar);
        });
      }
    }
  }, [playerData, fullName, username, avatar]);

  // Real-time username validation
  useEffect(() => {
    const checkUser = async () => {
      const cleanUsername = debouncedUsername.trim();
      if (!cleanUsername) {
        setUsernameStatus("idle");
        return;
      }
      if (cleanUsername.length < 3) {
        setUsernameStatus("invalid");
        return;
      }
      if (playerData?.username && cleanUsername === playerData.username) {
        setUsernameStatus("available");
        return;
      }
      
      setUsernameStatus("checking");
      try {
        const token = await getToken();
        const response = await fetch(`/api/check-username?username=${encodeURIComponent(cleanUsername)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (!response.ok) throw new Error("Failed to check");
        const data = await response.json();
        setUsernameStatus(data.available ? "available" : "taken");
      } catch {
        setUsernameStatus("idle");
      }
    };
    checkUser();
  }, [debouncedUsername]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setCropSrc(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = (croppedBase64: string) => {
    setAvatar(croppedBase64);
    updatePlayerData({ avatar: croppedBase64 });
    setCropSrc(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCropCancel = () => {
    setCropSrc(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const triggerFileUpload = () => fileInputRef.current?.click();
  const handleRemovePhoto = () => {
    setAvatar("");
    updatePlayerData({ avatar: "" });
  };

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim() || !username.trim()) {
      toast.error("Please fill out all fields.");
      return;
    }
    if (usernameStatus !== "available") {
      toast.error("Please choose an available username.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          avatarUrl: avatar,
        }),
      });

      if (!response.ok) throw new Error("Couldn't save your profile. Try again.");

      updatePlayerData({
        fullName: fullName.trim(),
        username: username.trim(),
        avatar: avatar,
      });

      setIsSuccess(true);
      // Success Moment (800ms delay)
      setTimeout(() => {
        router.push("/position");
      }, 800);
    } catch (err: any) {
      Sentry.captureException(err, {
        tags: { action: "identity_creation" }
      });
      toast.error(err.message || "Couldn't reach STRYK. Check your connection and try again.");
      setIsSubmitting(false);
    }
  };

  const editing = Boolean(playerData?.username);
  const goBack = () => (editing ? router.push("/settings") : router.push("/"));
  const cleanUsername = username.trim();
  const canContinue = !isSubmitting && !isSuccess && usernameStatus === "available" && Boolean(fullName.trim());

  const usernameHint =
    usernameStatus === "checking" ? "Checking…" :
    usernameStatus === "available" ? "That one's yours" :
    usernameStatus === "taken" ? "Already taken. Try one of these:" :
    usernameStatus === "invalid" ? "At least 3 characters" :
    "Letters, numbers, dots and underscores";

  return (
    <OnboardingShell
      step={1}
      title={editing ? "Edit your profile" : "Make your player card"}
      subtitle="Your name, @username and photo go on your card. Friends use them to find you."
      onBack={goBack}
      footer={
        <Button type="submit" form="identity-form" disabled={!canContinue} size="lg" className="w-full">
          {isSuccess ? <><Check /> Saved</> : isSubmitting ? <><Loader2 className="animate-spin" /> Saving</> : "Continue"}
        </Button>
      }
    >
      <form id="identity-form" onSubmit={handleNext} className="space-y-6">
        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />

        <div className="s-rise flex items-center gap-4" style={{ "--i": 1 } as React.CSSProperties}>
          <button
            type="button"
            onClick={triggerFileUpload}
            aria-label={avatar ? "Change photo" : "Add a photo"}
            className="s-press relative size-24 shrink-0 rounded-full"
          >
            {avatar ? (
              <img src={avatar} alt="" className="size-full rounded-full border border-line-strong object-cover" />
            ) : (
              <span className="grid size-full place-items-center rounded-full border border-dashed border-line-strong bg-white/[0.04] text-ink-3">
                <Camera size={26} />
              </span>
            )}
            <span className="absolute bottom-0 right-0 grid size-8 place-items-center rounded-full border-2 border-ground bg-volt text-volt-ink">
              <Camera size={15} />
            </span>
          </button>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold">{avatar ? "Looking good" : "Add a photo"}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-ink-3">A clear, front-facing photo works best. PNG or JPG, up to 5 MB.</p>
            {avatar && (
              <div className="mt-1 flex gap-4">
                <button type="button" onClick={triggerFileUpload} className="min-h-11 text-[14px] font-semibold text-volt">Replace</button>
                <button type="button" onClick={handleRemovePhoto} className="min-h-11 text-[14px] font-semibold text-ink-3">Remove</button>
              </div>
            )}
          </div>
        </div>

        <div className="s-rise" style={{ "--i": 2 } as React.CSSProperties}>
          <label htmlFor="fullName" className={labelClass}>Full name</label>
          <input
            id="fullName"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value.replace(/[^a-zA-Z\s]/g, ""))}
            placeholder="e.g. Aditya Kunjir"
            className={fieldClass}
          />
        </div>

        <div className="s-rise" style={{ "--i": 3 } as React.CSSProperties}>
          <label htmlFor="username" className={labelClass}>Username</label>
          <div className="relative">
            <AtSign size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input
              id="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, "").slice(0, 20))}
              placeholder="yourname"
              aria-describedby="username-hint"
              aria-invalid={usernameStatus === "taken" || usernameStatus === "invalid"}
              className={cn(fieldClass, "pl-10 pr-11", usernameStatus === "taken" && "border-live/60")}
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2">
              {usernameStatus === "checking" && <Loader2 size={17} className="animate-spin text-ink-3" />}
              {usernameStatus === "available" && <Check size={18} strokeWidth={2.5} className="text-volt" />}
              {usernameStatus === "taken" && <X size={18} strokeWidth={2.5} className="text-live" />}
            </span>
          </div>
          <p
            id="username-hint"
            aria-live="polite"
            className={cn("mt-1.5 text-[13px]", usernameStatus === "available" ? "text-volt" : usernameStatus === "taken" ? "text-live" : "text-ink-3")}
          >
            {usernameHint}
          </p>
          {usernameStatus === "taken" && cleanUsername && (
            <div className="s-no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4">
              {[`${cleanUsername}82`, `${cleanUsername}_fc`, `the.${cleanUsername}`].map((sug) => (
                <button key={sug} type="button" onClick={() => setUsername(sug.slice(0, 20))} className="s-press h-9 shrink-0 rounded-full bg-white/[0.06] px-4 text-[13px] font-semibold text-ink-2 hover:bg-white/[0.1]">
                  @{sug.slice(0, 20)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="s-rise pt-2" style={{ "--i": 4 } as React.CSSProperties}>
          <p className={labelClass}>Card preview</p>
          <button type="button" onClick={triggerFileUpload} aria-label="Card preview. Tap to change photo" className="s-press mx-auto block w-[180px]">
            <PlayerCardArt
              name={fullName.trim() || "Your name"}
              rating={playerData?.rating || 60}
              position={playerData?.position || "CAM"}
              playStyle={playerData?.playStyle || "Playmaker"}
              avatar={avatar || undefined}
              stats={getStats()}
            />
          </button>
        </div>
      </form>

      {cropSrc && <ImageCropper src={cropSrc} onCropComplete={handleCropComplete} onCancel={handleCropCancel} />}
    </OnboardingShell>
  );
}
