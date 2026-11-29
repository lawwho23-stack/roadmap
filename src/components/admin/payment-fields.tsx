"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Field, selectClass } from "@/components/admin/action-form";

export function PaymentFields({ requestId, currency, monthlyPrice, annualPrice, initialPlan = "monthly" }: { requestId: string; currency: string; monthlyPrice: number | null; annualPrice: number | null; initialPlan?: string }) {
  const [plan, setPlan] = useState(initialPlan);
  const initialPrice = initialPlan === "annual" ? annualPrice : monthlyPrice;
  const [amount, setAmount] = useState(initialPrice === null ? "" : (initialPrice / 100).toFixed(2));
  return <>
    <input type="hidden" name="requestId" value={requestId} />
    <div className="grid gap-5 sm:grid-cols-2">
      <Field htmlFor={`plan-${requestId}`} label="Plan"><select className={selectClass} id={`plan-${requestId}`} name="plan" value={plan} onChange={e => { setPlan(e.target.value); const price = e.target.value === "annual" ? annualPrice : monthlyPrice; setAmount(price === null ? "" : (price / 100).toFixed(2)); }}><option value="monthly">Monthly</option><option value="annual">Annual</option></select></Field>
      <Field htmlFor={`paid-${requestId}`} label="Payment date (UTC)"><Input id={`paid-${requestId}`} type="date" name="paidAt" defaultValue={new Date().toISOString().slice(0, 10)} required /></Field>
      <Field htmlFor={`amount-${requestId}`} label="Actual amount received"><Input id={`amount-${requestId}`} type="number" name="amount" min="0" step="0.01" max="21474836.47" value={amount} onChange={e => setAmount(e.target.value)} required /></Field>
      <Field htmlFor={`currency-${requestId}`} label="Currency"><Input id={`currency-${requestId}`} name="currency" defaultValue={currency} required minLength={3} maxLength={3} pattern="[A-Za-z]{3}" /></Field>
    </div>
    <Field htmlFor={`reference-${requestId}`} label="Payment reference (optional)"><Input id={`reference-${requestId}`} name="reference" maxLength={240} placeholder="Reference from your external payment confirmation" /></Field>
    <Field htmlFor={`expiry-${requestId}`} label="Override expiry (optional, UTC)" hint="Leave blank for a calendar month or year, extending from the later of payment date or current expiry."><Input id={`expiry-${requestId}`} name="expiresAt" type="datetime-local" /></Field>
  </>;
}
