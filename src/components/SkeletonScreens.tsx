"use client";

import { motion } from "motion/react";

export function AppShellSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading VoiceVent"
      className="min-h-screen flex flex-col bg-[#f6f5f0]"
    >
      <div className="bg-white border-b border-stone-200">
        <div className="h-1 w-full bg-blue-800" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-13 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg skeleton-shimmer" />
            <div className="w-24 h-5 rounded-md skeleton-shimmer" />
          </div>
          <div className="w-24 h-9 rounded-lg skeleton-shimmer" />
        </div>
      </div>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 space-y-4">
              <div className="w-48 h-3.5 rounded skeleton-shimmer" />
              <div className="w-full h-9 rounded-lg skeleton-shimmer" />
              <div className="w-3/4 h-7 rounded-lg skeleton-shimmer" />
              <div className="w-5/6 h-4 rounded skeleton-shimmer" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="h-28 rounded-2xl bg-white border border-stone-200 p-5 flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="w-24 h-6 rounded skeleton-shimmer" />
                  <div className="w-32 h-3.5 rounded skeleton-shimmer" />
                </div>
              </div>
              <div className="h-28 rounded-2xl bg-white border border-stone-200 p-5 flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="w-20 h-6 rounded skeleton-shimmer" />
                  <div className="w-28 h-3.5 rounded skeleton-shimmer" />
                </div>
              </div>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-5 space-y-5">
            <div className="bg-white border border-stone-200 rounded-3xl p-6 space-y-3">
              <div className="w-36 h-4 rounded skeleton-shimmer" />
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-8 rounded-xl skeleton-shimmer" />
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export function DossierSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0.4 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      aria-hidden="true"
      className="bg-white border border-stone-200 rounded-3xl divide-y divide-stone-100 overflow-hidden"
    >
      {[1, 2, 3, 4].map((row) => (
        <div key={row} className="p-4 flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-xl skeleton-shimmer shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="w-20 h-3 rounded skeleton-shimmer" />
            <div
              className={`h-4 rounded skeleton-shimmer ${
                row === 1 ? "w-5/6" : row === 2 ? "w-2/3" : "w-1/2"
              }`}
            />
          </div>
        </div>
      ))}
    </motion.div>
  );
}

export function LetterPaperSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0.4 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      aria-hidden="true"
      className="bg-white border border-stone-200 rounded-2xl overflow-hidden"
    >
      <div className="px-5 py-3 bg-stone-100 border-b border-stone-200 flex justify-between">
        <div className="w-40 h-3.5 rounded skeleton-shimmer" />
        <div className="w-20 h-3.5 rounded skeleton-shimmer" />
      </div>
      <div className="p-5 sm:p-6 space-y-3.5">
        <div className="w-32 h-3.5 rounded skeleton-shimmer" />
        <div className="w-3/4 h-4 rounded skeleton-shimmer" />
        <div className="w-2/3 h-4 rounded skeleton-shimmer" />
        <div className="pt-2 space-y-2">
          <div className="w-full h-3.5 rounded skeleton-shimmer" />
          <div className="w-11/12 h-3.5 rounded skeleton-shimmer" />
          <div className="w-4/5 h-3.5 rounded skeleton-shimmer" />
        </div>
        <div className="pt-2 w-28 h-3.5 rounded skeleton-shimmer" />
      </div>
    </motion.div>
  );
}
