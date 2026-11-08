"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const SAVE_EVERY_MS = 15_000;

/**
 * Sauvegarde automatique de la lecture : position dans la page et temps passé.
 * À l'ouverture, ramène l'étudiant à l'endroit où il s'était arrêté.
 */
export function LessonTracker({
  userId, lessonId, initialRatio, initialSeconds, restore,
}: { userId: string; lessonId: string; initialRatio: number; initialSeconds: number; restore: boolean }) {
  useEffect(() => {
    const supabase = createClient();
    let seconds = initialSeconds;
    let lastTick = Date.now();
    let ratio = initialRatio;
    let dirty = true;

    const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

    if (restore && initialRatio > 0.02 && initialRatio < 0.98) {
      requestAnimationFrame(() => window.scrollTo({ top: initialRatio * maxScroll(), behavior: "instant" }));
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    const tick = () => {
      const now = Date.now();
      if (document.visibilityState === "visible") seconds += Math.min(60, (now - lastTick) / 1000);
      lastTick = now;
    };

    const save = () => {
      tick();
      if (!dirty) return;
      dirty = false;
      void supabase
        .from("lesson_progress")
        .upsert(
          {
            user_id: userId,
            lesson_id: lessonId,
            scroll_ratio: ratio,
            time_spent_seconds: Math.min(86400, Math.round(seconds)),
            last_viewed_at: new Date().toISOString(),
          },
          { onConflict: "user_id,lesson_id" },
        )
        .then(({ error }) => {
          if (error) dirty = true;
        });
    };

    const onScroll = () => {
      const max = maxScroll();
      if (max > 0) ratio = Math.max(0, Math.min(1, window.scrollY / max));
      dirty = true;
    };
    const onVisibility = () => {
      dirty = true;
      save();
    };

    save();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") dirty = true;
      save();
    }, SAVE_EVERY_MS);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(timer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      dirty = true;
      save();
    };
  }, [userId, lessonId, initialRatio, initialSeconds, restore]);

  return null;
}
