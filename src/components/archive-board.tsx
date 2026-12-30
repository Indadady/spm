"use client";

import { CampaignAdminList } from "@/components/campaign-admin-list";
import { PayoutAdminList } from "@/components/payout-admin-list";
import { RestorePanel } from "@/components/restore-panel";
import { wipePayoutRemote } from "@/lib/delete-payout";
import { deleteCampaign } from "@/lib/group-collect";
import { useGroupStore } from "@/lib/group-store";
import {
  campaignWhen,
  groupByYearMonth,
  monthLabel,
  payoutWhen,
} from "@/lib/recent";
import { useStore } from "@/lib/store";
import { usePayeeMap } from "@/lib/use-payee-inbox";
import { cn } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";

export function ArchiveBoard({ showRestore = true }: { showRestore?: boolean }) {
  const { payouts, ready, removePayout } = useStore();
  const { campaigns, ready: groupReady, removeCampaign } = useGroupStore();
  const outgoing = payouts.filter((p) => p.side === "out");
  const outgoingIds = useMemo(() => outgoing.map((p) => p.id), [outgoing]);
  const payeeLive = usePayeeMap(outgoingIds);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const busy = Boolean(deletingId);

  const payoutMonths = useMemo(
    () => groupByYearMonth(outgoing, payoutWhen),
    [outgoing]
  );
  const campaignMonths = useMemo(
    () => groupByYearMonth(campaigns, campaignWhen),
    [campaigns]
  );
  const years = useMemo(() => {
    const set = new Set<string>();
    for (const row of payoutMonths) set.add(row.year);
    for (const row of campaignMonths) set.add(row.year);
    return [...set].filter((y) => y !== "0000").sort((a, b) => b.localeCompare(a));
  }, [payoutMonths, campaignMonths]);
  const [year, setYear] = useState("");
  useEffect(() => {
    if (window.location.hash !== "#restore") return;
    document.getElementById("restore")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  const activeYear = year && years.includes(year) ? year : years[0] ?? "";
  const months = useMemo(() => {
    const keys = new Set<string>();
    const payoutMap = new Map(payoutMonths.map((m) => [m.key, m.items]));
    const campMap = new Map(campaignMonths.map((m) => [m.key, m.items]));
    for (const row of payoutMonths) if (row.year === activeYear) keys.add(row.key);
    for (const row of campaignMonths) if (row.year === activeYear) keys.add(row.key);
    return [...keys]
      .sort((a, b) => b.localeCompare(a))
      .map((key) => ({
        key,
        month: key.slice(5, 7),
        payouts: payoutMap.get(key) ?? [],
        campaigns: campMap.get(key) ?? [],
      }));
  }, [activeYear, payoutMonths, campaignMonths]);

  const empty = ready && groupReady && years.length === 0;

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
      {showRestore ? <RestorePanel /> : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {!ready || !groupReady ? (
        <p className="text-sm text-muted-foreground">불러오는 중…</p>
      ) : empty ? (
        <p className="text-sm text-muted-foreground">아직 보관할 자료가 없습니다.</p>
      ) : (
        <>
          {years.length > 1 ? (
            <div className="flex flex-wrap gap-2">
              {years.map((y) => (
                <button
                  key={y}
                  type="button"
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm",
                    y === activeYear
                      ? "border-[color:var(--navy)] bg-accent/70 font-semibold"
                      : "bg-card"
                  )}
                  onClick={() => setYear(y)}
                >
                  {y}년
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm font-semibold">{activeYear}년</p>
          )}

          {months.map((block) => (
            <section key={block.key} className="space-y-2">
              <h2 className="text-sm font-bold text-[color:var(--navy)]">
                {activeYear}년 {monthLabel(block.month)}
              </h2>
              {block.payouts.length > 0 ? (
                <PayoutAdminList
                  payouts={block.payouts}
                  payeeLive={payeeLive}
                  deletingId={deletingId}
                  busy={busy}
                  onDelete={(p) => void deletePayoutRow(p)}
                  deleteTone="destructive"
                  showKind
                />
              ) : null}
              {block.campaigns.length > 0 ? (
                <CampaignAdminList
                  campaigns={block.campaigns}
                  deletingId={deletingId}
                  busy={busy}
                  onDelete={(c) => void deleteCampaignRow(c)}
                  deleteTone="destructive"
                  showKind
                />
              ) : null}
            </section>
          ))}
        </>
      )}
    </div>
  );
}
