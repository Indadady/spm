"use client";

import { ArchiveBoard } from "@/components/archive-board";
import { CampaignAdminList } from "@/components/campaign-admin-list";
import { PageHeader } from "@/components/page-header";
import { PayoutAdminList } from "@/components/payout-admin-list";
import { buttonVariants } from "@/components/ui/button";
import { wipePayoutRemote } from "@/lib/delete-payout";
import { formatWon, payDateIso, todaySeoulIso } from "@/lib/format";
import { deleteCampaign } from "@/lib/group-collect";
import { useGroupStore } from "@/lib/group-store";
import { campaignWhen, payoutWhen, recentSlice } from "@/lib/recent";
import { payeeReady } from "@/lib/payout-types";
import { useStore } from "@/lib/store";
import { calcPayoutTax } from "@/lib/tax";
import { usePayeeMap } from "@/lib/use-payee-inbox";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useMemo, useState } from "react";

type HomeTab = "payouts" | "collect" | "archive";

export default function HomePage() {
  const { payouts, ready, removePayout } = useStore();
  const { campaigns, ready: groupReady, removeCampaign } = useGroupStore();
  const outgoing = payouts.filter((p) => p.side === "out");
  const payoutsShown = useMemo(() => recentSlice(outgoing, payoutWhen), [outgoing]);
  const campsShown = useMemo(() => recentSlice(campaigns, campaignWhen), [campaigns]);
  const outgoingIds = useMemo(() => outgoing.map((p) => p.id), [outgoing]);
  const payeeLive = usePayeeMap(outgoingIds);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<HomeTab>("payouts");
  const busy = Boolean(deletingId);
  const monthKey = todaySeoulIso().slice(0, 7);

  const summary = useMemo(() => {
    let wait = 0;
    let received = 0;
    let monthNet = 0;
    for (const p of outgoing) {
      const got = payeeReady(payeeLive(p.id));
      if (p.status !== "paid") {
        if (got) received += 1;
        else wait += 1;
      }
      if (p.status !== "paid" && payDateIso(p).slice(0, 7) === monthKey) {
        monthNet += calcPayoutTax(p).net;
      }
    }
    return { wait, received, monthNet };
  }, [outgoing, payeeLive, monthKey]);

  function selectTab(next: HomeTab) {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "payouts") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    if (next !== "archive") url.hash = "";
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }

  async function deletePayoutRow(p: { id: string; partnerName: string }) {
    if (!window.confirm(`${p.partnerName} 자료와 링크를 삭제할까요? 되돌릴 수 없습니다.`)) return;
    const key = `payout:${p.id}`;
    setDeletingId(key);
    setError("");
    try {
      await wipePayoutRemote(p.id);
      removePayout(p.id);
    } catch {
      setError("지우지 못했습니다. 연결을 확인하고 다시 시도해 주세요.");
    } finally {
      setDeletingId("");
    }
  }

  async function deleteCampaignRow(c: { id: string; title: string }) {
    if (!window.confirm(`${c.title} 링크와 받은 자료를 삭제할까요? 되돌릴 수 없습니다.`)) return;
    const key = `group:${c.id}`;
    setDeletingId(key);
    setError("");
    try {
      await deleteCampaign(c.id);
      removeCampaign(c.id);
    } catch {
      setError("지우지 못했습니다. 연결을 확인하고 다시 시도해 주세요.");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="TOURMAKER"
        title="자료모우기"
        description="링크를 보내 스마트파트너 지급 자료와 여행자 보험·여권을 받습니다. 홈에는 최근 5건만 두고, 지난 자료는 보관함에서 봅니다."
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[color:var(--border)] bg-card px-3 py-2.5">
        <Link href="/payouts/new" className={cn(buttonVariants({ size: "sm" }))}>
          새 지급
        </Link>
        <Link href="/collect/new" className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
          새 링크
        </Link>
        <button
          type="button"
          className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
          onClick={() => selectTab("archive")}
        >
          보관함
        </button>
        <button
          type="button"
          className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
          onClick={() => {
            selectTab("archive");
            window.setTimeout(() => {
              document.getElementById("restore")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }, 50);
          }}
        >
          예전 링크 복원
        </button>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <section className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
          <p className="text-[11px] font-semibold text-amber-900">자료 대기</p>
          <p className="mt-0.5 text-xl font-bold tabular-nums text-amber-950">
            {ready ? summary.wait : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
          <p className="text-[11px] font-semibold text-emerald-900">자료 받음</p>
          <p className="mt-0.5 text-xl font-bold tabular-nums text-emerald-950">
            {ready ? summary.received : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-[color:var(--border)] bg-card px-3 py-2.5">
          <p className="text-[11px] font-semibold text-[color:var(--navy)]">이달 지급 예정 합계</p>
          <p className="mt-0.5 truncate text-lg font-bold tabular-nums text-[color:var(--navy)] sm:text-xl">
            {ready ? formatWon(summary.monthNet) : "—"}
          </p>
        </div>
      </section>

      <div className="flex gap-1 rounded-xl border border-[color:var(--border)] bg-card p-1">
        {(
          [
            ["payouts", "인솔·지급 정산"],
            ["collect", "여행자 자료"],
            ["archive", "보관함"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => selectTab(id)}
            className={cn(
              "flex-1 rounded-lg px-2 py-2 text-sm font-semibold",
              tab === id
                ? "bg-[color:var(--navy)] text-white"
                : "text-muted-foreground hover:bg-[color:var(--muted)]"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "payouts" ? (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-bold text-[color:var(--navy)]">인솔·지급 정산</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              개인계좌로 받아야 하는 스마트파트너. 계좌·신분증·주민번호.
            </p>
          </div>

          {!ready ? (
            <p className="text-sm text-muted-foreground">불러오는 중…</p>
          ) : payoutsShown.total === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card/70 px-4 py-8 text-center text-sm text-muted-foreground">
              아직 지급 건이 없습니다. 새 지급에서 링크를 만들면 됩니다.
            </p>
          ) : (
            <PayoutAdminList
              payouts={payoutsShown.recent}
              payeeLive={payeeLive}
              deletingId={deletingId}
              busy={busy}
              onDelete={(p) => void deletePayoutRow(p)}
            />
          )}
          {payoutsShown.rest.length > 0 ? (
            <p className="text-right text-xs">
              <button
                type="button"
                className="text-muted-foreground underline underline-offset-2"
                onClick={() => selectTab("archive")}
              >
                지난 지급 {payoutsShown.rest.length}건 보관함
              </button>
            </p>
          ) : null}
        </section>
      ) : null}

      {tab === "collect" ? (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-bold text-[color:var(--navy)]">여행자 자료</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              여행자보험 주민번호, 여행자명단용 여권사본. 지급과 같이 링크만 보냅니다.
            </p>
          </div>

          {!groupReady ? (
            <p className="text-sm text-muted-foreground">불러오는 중…</p>
          ) : campsShown.total === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card/70 px-4 py-8 text-center text-sm leading-relaxed text-muted-foreground">
              아직 여행자 링크가 없습니다. 담당자에게 보낼 링크를 만들면 됩니다. 예전 링크는{" "}
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={() => {
                  selectTab("archive");
                  window.setTimeout(() => {
                    document.getElementById("restore")?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }, 50);
                }}
              >
                복원
              </button>
              에서 가져올 수 있습니다.
            </p>
          ) : (
            <CampaignAdminList
              campaigns={campsShown.recent}
              deletingId={deletingId}
              busy={busy}
              onDelete={(c) => void deleteCampaignRow(c)}
            />
          )}
          {campsShown.rest.length > 0 ? (
            <p className="text-right text-xs">
              <button
                type="button"
                className="text-muted-foreground underline underline-offset-2"
                onClick={() => selectTab("archive")}
              >
                지난 여행자 자료 {campsShown.rest.length}건 보관함
              </button>
            </p>
          ) : null}
        </section>
      ) : null}

      {tab === "archive" ? <ArchiveBoard /> : null}
    </div>
  );
}
