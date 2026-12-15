"use client";

import { BASICSYSTEMDATA } from "@/lib/constants/helper-constants";
import { useId } from "react";

type PageLoaderProps = {
    /** Text shown under the ring. */
    label?: string;
    /** Optional smaller line under the label. */
    description?: string;
    className?: string;
};

export default function PageLoader({
    label = `Loading ${BASICSYSTEMDATA.appNameCapitalize}`,
    description,
    className = "",
}: PageLoaderProps) {
    const gradientId = `pl-grad-${useId().replace(/:/g, "")}`;

    return (
        <div
            role="status"
            aria-live="polite"
            className={`inline-flex flex-col items-center gap-5 ${className}`}
        >
            <div className="relative size-24">
                {/* wide ambient glow */}
                <span
                    aria-hidden="true"
                    className="absolute -inset-4 rounded-full bg-emerald-500/10 blur-2xl"
                />

                {/* soft glow */}
                <span
                    aria-hidden="true"
                    className="absolute inset-5 rounded-full bg-emerald-500/20 blur-lg"
                />

                {/* outer dashed ring (slow, reverse) */}
                <svg
                    viewBox="0 0 96 96"
                    fill="none"
                    aria-hidden="true"
                    className="pl-spin-slow absolute inset-0 size-full"
                >
                    <circle
                        cx="48"
                        cy="48"
                        r="46"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeDasharray="1 7"
                        className="text-emerald-500/40"
                    />
                </svg>

                {/* orbiting dot */}
                <span
                    aria-hidden="true"
                    className="pl-orbit absolute inset-0"
                >
                    <span className="absolute left-1/2 top-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.7)]" />
                </span>

                {/* main ring */}
                <div className="absolute inset-0 m-auto size-14">
                    <svg
                        viewBox="0 0 48 48"
                        fill="none"
                        aria-hidden="true"
                        className="pl-spin absolute inset-0 size-full"
                    >
                        <defs>
                            <linearGradient
                                id={gradientId}
                                x1="0"
                                y1="0"
                                x2="48"
                                y2="48"
                                gradientUnits="userSpaceOnUse"
                            >
                                <stop offset="0" stopColor="#10b981" />
                                <stop offset="1" stopColor="#86efac" />
                            </linearGradient>
                        </defs>

                        <circle
                            cx="24"
                            cy="24"
                            r="20"
                            stroke="currentColor"
                            strokeWidth="3"
                            className="text-muted-foreground/20"
                        />
                        <circle
                            cx="24"
                            cy="24"
                            r="20"
                            stroke={`url(#${gradientId})`}
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeDasharray="56 126"
                        />
                    </svg>

                    {/* center dot */}
                    <span
                        aria-hidden="true"
                        className="absolute left-1/2 top-1/2 flex size-3 -translate-x-1/2 -translate-y-1/2"
                    >
                        <span className="pl-ping absolute inline-flex size-full rounded-full bg-emerald-400" />
                        <span className="relative inline-flex size-3 rounded-full bg-emerald-500" />
                    </span>
                </div>
            </div>

            <div className="flex flex-col items-center gap-1.5">
                <span className="pl-fade text-sm font-medium tracking-wide text-foreground">
                    {label}
                </span>

                {/* small accent line */}
                <span
                    aria-hidden="true"
                    className="h-px w-10 rounded-full bg-gradient-to-r from-transparent via-emerald-500/70 to-transparent"
                />

                {description && (
                    <span className="mt-0.5 max-w-[240px] text-center text-xs text-muted-foreground">
                        {description}
                    </span>
                )}
            </div>

            <style>{`
                @keyframes pl-spin {
                    to { transform: rotate(360deg); }
                }
                @keyframes pl-spin-reverse {
                    to { transform: rotate(-360deg); }
                }
                @keyframes pl-ping {
                    0%        { transform: scale(1);   opacity: 0.6; }
                    75%, 100% { transform: scale(2.6); opacity: 0; }
                }
                @keyframes pl-fade {
                    0%, 100% { opacity: 1; }
                    50%      { opacity: 0.45; }
                }
                .pl-spin      { animation: pl-spin 1.1s cubic-bezier(0.5, 0.1, 0.5, 0.9) infinite; }
                .pl-spin-slow { animation: pl-spin-reverse 16s linear infinite; }
                .pl-orbit     { animation: pl-spin 3.6s linear infinite; }
                .pl-ping      { animation: pl-ping 1.6s cubic-bezier(0, 0, 0.2, 1) infinite; }
                .pl-fade      { animation: pl-fade 1.8s ease-in-out infinite; }
                @media (prefers-reduced-motion: reduce) {
                    .pl-spin, .pl-spin-slow, .pl-orbit, .pl-ping, .pl-fade {
                        animation: none !important;
                    }
                    .pl-ping { opacity: 0; }
                }
            `}</style>
        </div>
    );
}