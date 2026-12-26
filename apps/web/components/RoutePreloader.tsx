"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { preloadJson } from "@/lib/api";

type LoadPlan = {
  path: string;
  label: string;
  detail: string;
  apis: string[];
};

function planFor(pathname: string): LoadPlan | null {
  if (pathname === "/demo") {
    return {
      path: pathname,
      label: "Preparing the demo",
      detail: "Reading testnet health, recent runs and the live device…",
      apis: ["/api/demo/state"],
    };
  }
  if (pathname === "/operator") {
    return {
      path: pathname,
      label: "Opening the operator console",
      detail: "Loading the lease ledger and testnet health…",
      apis: ["/api/leases"],
    };
  }
  const payMatch = pathname.match(/^\/pay\/(\d+)$/);
  if (payMatch) {
    return {
      path: pathname,
      label: `Preparing lease #${payMatch[1]}`,
      detail: "Reading paid days and tokens from testnet…",
      apis: [`/api/leases/${payMatch[1]}`],
    };
  }
  const simMatch = pathname.match(/^\/simulator\/(\d+)$/);
  if (simMatch) {
    return {
      path: pathname,
      label: `Preparing the simulator for lease #${simMatch[1]}`,
      detail: "Rebuilding the simulated device…",
      apis: [`/api/leases/${simMatch[1]}/sim`],
    };
  }
  return null;
}

function SunLoader() {
  return (
    <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
      <circle cx="32" cy="32" r="9" fill="var(--sun-strong)" />
      <g stroke="var(--sun)" strokeWidth="3" strokeLinecap="round">
        <path d="M32 5v9M32 50v9M5 32h9M50 32h9M13 13l6.4 6.4M44.6 44.6l6.4 6.4M51 13l-6.4 6.4M19.4 44.6 13 51" />
      </g>
    </svg>
  );
}

export function RoutePreloader() {
  const router = useRouter();
  const pathname = usePathname();
  const [load, setLoad] = useState<LoadPlan | null>(null);
  const [leaving, setLeaving] = useState(false);
  const busyRef = useRef(false);
  const pendingPathRef = useRef<string | null>(null);
  const previousOverflowRef = useRef("");
  const finishTimerRef = useRef<number | null>(null);

  const finish = useCallback(() => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    setLeaving(true);
    finishTimerRef.current = window.setTimeout(() => {
      setLoad(null);
      setLeaving(false);
      busyRef.current = false;
      pendingPathRef.current = null;
      document.documentElement.style.overflow = previousOverflowRef.current;
      finishTimerRef.current = null;
    }, 260);
  }, []);

  useEffect(() => {
    if (!load || !pendingPathRef.current) return;
    if (pathname !== pendingPathRef.current) return;
    pendingPathRef.current = null;
    finish();
  }, [pathname, load, finish]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      const anchor = target?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;

      const path = url.pathname.replace(/\/+$/, "") || "/";
      if (path === window.location.pathname.replace(/\/+$/, "") || path === window.location.pathname) {
        return;
      }

      const plan = planFor(path);
      if (!plan || busyRef.current) return;

      event.preventDefault();
      event.stopPropagation();

      busyRef.current = true;
      pendingPathRef.current = path;
      previousOverflowRef.current = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
      setLeaving(false);
      setLoad(plan);

      const href = `${url.pathname}${url.search}`;
      const started = Date.now();
      router.prefetch(href);

      const dataReady = Promise.all(plan.apis.map((api) => preloadJson(api)));
      const dataTimeout = new Promise((resolve) => window.setTimeout(resolve, 5000));
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const minVisible = reduce ? 120 : 550;

      void (async () => {
        await Promise.race([dataReady, dataTimeout]);
        const remaining = minVisible - (Date.now() - started);
        if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, remaining));
        router.push(href);
        finishTimerRef.current = window.setTimeout(() => {
          if (busyRef.current) finish();
        }, 8000);
      })();
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router, finish]);

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
      document.documentElement.style.overflow = previousOverflowRef.current;
    };
  }, []);

  if (!load) return null;

  return (
    <div
      className={`route-overlay${leaving ? " is-leaving" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="route-loader">
        <span className="route-loader-sun">
          <SunLoader />
        </span>
        <div>
          <p className="route-loader-title">{load.label}</p>
          <p className="route-loader-detail">{load.detail}</p>
        </div>
        <span className="route-loader-bar" aria-hidden="true">
          <span />
        </span>
      </div>
    </div>
  );
}
