"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RedeemFlow } from "@/components/passport/RedeemFlow";
import { useApp } from "@/components/providers/AppProvider";
import { StateScreen } from "@/components/ui/StateScreen";
import { Merchant, Place, Voucher } from "@/types/quest";

function VoucherInner({ code }: { code: string }) {
  const searchParams = useSearchParams();
  const { apiFetch, syncTick } = useApp();
  const [detail, setDetail] = useState<{
    voucher: Voucher;
    place: Place;
    merchant: Merchant;
    remaining_today: number;
  } | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    apiFetch(`/api/passport?code=${encodeURIComponent(code)}`, {
      cache: "no-store",
    })
      .then(async (r) => {
        if (!r.ok) {
          setNotFound(true);
          return;
        }
        setDetail(await r.json());
      })
      .catch(() => setNotFound(true));
  }, [apiFetch, code, syncTick]);

  if (notFound) {
    return (
      <div className="p-5">
        <StateScreen
          variant="error"
          title="Voucher Not Found"
          description="This voucher code does not belong to your current account or does not exist."
          action={
            <Link
              href="/passport"
              className="inline-flex rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-slate-950"
            >
              Back to Passport
            </Link>
          }
        />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="p-8 text-center text-xs text-slate-400">
        Loading voucher...
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-4 pb-10">
      <Link
        href="/passport"
        className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-amber-300"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Wallet
      </Link>

      <RedeemFlow
        voucher={detail.voucher}
        place={detail.place}
        merchant={detail.merchant}
        remainingToday={detail.remaining_today}
        initialCounterToken={searchParams.get("token")}
        onRedeemed={(updated) =>
          setDetail((prev) => (prev ? { ...prev, voucher: updated } : prev))
        }
      />
    </div>
  );
}

export default function VoucherDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-slate-400">Loading...</div>
      }
    >
      <VoucherInner code={code} />
    </Suspense>
  );
}
