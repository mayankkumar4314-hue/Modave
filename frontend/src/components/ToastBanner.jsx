import React from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function ToastBanner() {
  const { toast, dismissToast } = useCart();
  if (!toast) return null;

  const isError = toast.type === "error";

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm">
      <div
        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-atelier backdrop-blur-md ${
          isError
            ? "border-red-200 bg-red-50/95 text-red-900"
            : "border-modave-pink/60 bg-[#252124]/95 text-[#FFF9F5]"
        }`}
      >
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-modave-pink" />
        )}
        <p className="text-xs font-medium leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="ml-1 rounded-full p-0.5 opacity-70 hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
