import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ExamRunner } from "@/components/course/exam-runner";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { AttemptPayload } from "@/lib/types";

export const metadata: Metadata = { title: "Évaluation en cours" };

export default async function AttemptPage(props: { params: Promise<{ attemptId: string }> }) {
  const params = await props.params;
  if (!/^[0-9a-f-]{36}$/i.test(params.attemptId)) notFound();
  await requireUser();
  const { data, error } = await (await createClient()).rpc("get_attempt", { p_attempt: params.attemptId });
  if (error || !data) notFound();
  const attempt = data as AttemptPayload;
  if (attempt.status === "submitted") redirect(`/evaluation/resultat/${attempt.id}`);
  return <ExamRunner attempt={attempt} />;
}
