"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QuickActions from "../admin/QuickActions";
import {
  ClipboardList,
  CheckCircle,
  Clock3,
  TrendingUp,
} from "lucide-react";

const Stats = () => {
  const router = useRouter();

  const [stats, setStats] = useState({
    total: 0,
    solved: 0,
    viewed: 0,
    activityRate: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch("/api/stats");

        if (!res.ok) {
          throw new Error("Failed to fetch stats");
        }

        const data = await res.json();

    setStats({
         total: data.total ?? 0,
         solved: data.solved ?? 0,
         viewed: data.viewed ?? 0,
         activityRate: data.activityRate ?? 0,
});
      } catch (error) {
        console.error("Stats error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="h-40 flex items-center justify-center text-slate-400 text-sm animate-pulse">
        Loading stats...
      </div>
    );
  }


  const cards = [
    {
      title: "Assigned",
      value: stats.total,
      icon: ClipboardList,
      route: "/profile/tasks",
    },
    {
      title: "Completed",
      value: stats.solved,
      icon: CheckCircle,
      route: "/profile/tasks/completed",
    },
];

  return (
    <div className="space-y-6 mt-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {cards.map((card, index) => {
          const Icon = card.icon;

          return (
            <div
              key={index}
              onClick={() => router.push(card.route)}
              className="group cursor-pointer bg-gradient-to-br from-white/5 to-white/10 border border-white/10 rounded-2xl p-5 hover:scale-105 hover:border-white/20 transition-all duration-300 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{card.title}</p>

                <Icon className="w-5 h-5 text-white/60 group-hover:text-white transition" />
              </div>

              <p className="text-3xl font-bold text-white mt-4">
                {card.value}
              </p>

              <p className="text-xs text-slate-500 mt-2">
                Click to view details
              </p>
            </div>
          );
        })}

        <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-white/10 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Performance</p>

            <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-300">
              {}
            </span>
          </div>

          <div className="flex items-center gap-2 mt-4">
            <TrendingUp className="w-5 h-5 text-blue-400" />

            <p className="text-3xl font-bold text-blue-400">
              {stats.activityRate}%
            </p>
          </div>

          <div className="w-full h-2 bg-white/10 rounded-full mt-4 overflow-hidden rounded-full">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-700"
              style={{ width: `${stats.activityRate}%` }}
            />
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-white/10">
        <QuickActions />
      </div>
    </div>
  );
};

export default Stats;