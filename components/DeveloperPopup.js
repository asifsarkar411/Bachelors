"use client";
import { useState, useEffect } from "react";

export default function DeveloperPopup() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hasVisited = localStorage.getItem("bf_visited");
    if (!hasVisited) {
      setTimeout(() => setShow(true), 500);
      localStorage.setItem("bf_visited", "true");
    }
  }, []);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-emerald-950/40 backdrop-blur-sm"
        onClick={() => setShow(false)}
      />

      <div className="relative animate-scale-in max-w-md w-full">
        <div className="glass-card !border-emerald-200 p-8 text-center overflow-hidden bg-white">
          <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-emerald-200/40 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-40 h-40 rounded-full bg-green-200/40 blur-3xl" />

          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-4xl mx-auto mb-4 animate-float">
              🍛
            </div>

            <h2 className="text-2xl font-extrabold mb-1 gradient-text">
              Bachelor Flat
            </h2>
            <h3 className="text-base font-medium text-slate-600 mb-6">
              Meal Management System
            </h3>

            <div className="w-16 h-0.5 mx-auto bg-gradient-to-r from-emerald-500 to-green-400 rounded mb-6" />

            <p className="text-xs text-slate-400 uppercase tracking-widest mb-1.5">
              Developed by
            </p>
            <p className="text-lg font-bold text-slate-900 mb-0.5">
              SM FERDOUS AHMMED
            </p>
            <p className="text-sm text-emerald-600 font-semibold mb-6">(ASIF)</p>

            <button
              onClick={() => setShow(false)}
              className="btn bg-emerald-600 hover:bg-emerald-700 text-white border-0 btn-sm px-8 rounded-full shadow-md shadow-emerald-600/20"
            >
              Enter App →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
