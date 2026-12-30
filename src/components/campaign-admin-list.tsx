"use client";

import { GroupCopyLink } from "@/components/group-copy-link";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { collectKindLabel, type GroupCampaign } from "@/lib/group-collect";
import { cn } from "@/lib/utils";
import Link from "next/link";

export function CampaignAdminList({
  campaigns,
  deletingId,
  busy,
  onDelete,
  copyLabel = "자료 링크 복사",
  officeCopy = false,
  deleteTone = "ghost",
  showKind = false,
  deleteKeyPrefix = "group",
}: {
  campaigns: GroupCampaign[];
  deletingId: string;
  busy: boolean;
  onDelete: (campaign: GroupCampaign) => void;
  copyLabel?: string;
  officeCopy?: boolean;
  deleteTone?: "ghost" | "destructive";
  showKind?: boolean;
  deleteKeyPrefix?: string;
}) {
  return (
    <>
      <ul className="space-y-2.5 lg:hidden">
        {campaigns.map((c) => {
          const key = `${deleteKeyPrefix}:${c.id}`;
          return (
            <li
              key={c.id}
              className="rounded-2xl border border-[color:var(--border)] bg-card shadow-[0_1px_0_rgba(15,44,68,0.04)]"
            >
              <Link
                href={`/collect/open/?id=${encodeURIComponent(c.id)}`}
                className="block px-4 py-3.5 transition-colors hover:bg-[color:var(--muted)]/40"
              >
                {showKind ? (
                  <p className="text-[11px] font-semibold text-[color:var(--gold-ink)]">여행자 자료</p>
                ) : null}
                <p className="font-semibold text-[color:var(--navy)]">{c.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {collectKindLabel(c.kind)}
                  {c.expectedCount ? ` · 예상 ${c.expectedCount}명` : ""}
                </p>
              </Link>
              <div className="flex flex-wrap justify-end gap-2 border-t border-[color:var(--border)] px-3 py-2">
                <GroupCopyLink campaignId={c.id} ogSlot={c.ogSlot} label={copyLabel} />
                {officeCopy ? (
                  <GroupCopyLink
                    campaignId={c.id}
                    ogSlot={c.ogSlot}
                    kind="office"
                    label="내부 직원 링크 복사"
                  />
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant={deleteTone}
                  className={
                    deleteTone === "ghost" ? "text-muted-foreground hover:text-destructive" : undefined
                  }
                  disabled={busy}
                  onClick={() => onDelete(c)}
                >
                  {deletingId === key || deletingId === c.id ? "지우는 중…" : "삭제"}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="hidden overflow-hidden rounded-xl border border-[color:var(--border)] bg-card lg:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-3 text-xs text-muted-foreground">행사명</TableHead>
              <TableHead className="px-3 text-xs text-muted-foreground">구분</TableHead>
              <TableHead className="px-3 text-right text-xs text-muted-foreground">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((c) => {
              const key = `${deleteKeyPrefix}:${c.id}`;
              return (
                <TableRow key={c.id}>
                  <TableCell className="max-w-[420px] px-3 py-2">
                    <Link
                      href={`/collect/open/?id=${encodeURIComponent(c.id)}`}
                      className="block truncate font-semibold text-[color:var(--navy)] hover:underline"
                    >
                      {c.title}
                    </Link>
                    {showKind ? (
                      <p className="text-[11px] text-[color:var(--gold-ink)]">여행자 자료</p>
                    ) : null}
                    {c.expectedCount ? (
                      <p className="text-[11px] text-muted-foreground">예상 {c.expectedCount}명</p>
                    ) : null}
                  </TableCell>
                  <TableCell className="px-3 py-2 text-sm text-muted-foreground">
                    {collectKindLabel(c.kind)}
                  </TableCell>
                  <TableCell className="px-3 py-2">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <GroupCopyLink campaignId={c.id} ogSlot={c.ogSlot} label={copyLabel} />
                      {officeCopy ? (
                        <GroupCopyLink
                          campaignId={c.id}
                          ogSlot={c.ogSlot}
                          kind="office"
                          label="내부 직원 링크 복사"
                        />
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant={deleteTone}
                        className={cn(
                          deleteTone === "ghost" && "text-muted-foreground hover:text-destructive"
                        )}
                        disabled={busy}
                        onClick={() => onDelete(c)}
                      >
                        {deletingId === key || deletingId === c.id ? "지우는 중…" : "삭제"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
