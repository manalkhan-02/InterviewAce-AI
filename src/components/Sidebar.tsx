import { useState } from "react";
import {
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  History,
  LayoutDashboard,
  Menu,
  MessageSquare,
  PlayCircle,
  Settings,
  Target,
  X,
} from "lucide-react";
import type { NavPageId, UserPreferences } from "../types/interview";

export interface NavItem {
  id: NavPageId;
  label: string;
  icon: typeof LayoutDashboard;
  group: "Overview" | "Practice Studio" | "Insights" | "Account";
}

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Overview" },
  { id: "start-interview", label: "Start Interview", icon: PlayCircle, group: "Practice Studio" },
  { id: "mock-interview", label: "Mock Interview", icon: MessageSquare, group: "Practice Studio" },
  { id: "answer-evaluator", label: "Answer Evaluator", icon: ClipboardCheck, group: "Practice Studio" },
  { id: "star-coach", label: "STAR Answer Coach", icon: Award, group: "Practice Studio" },
  { id: "performance-reports", label: "Performance Reports", icon: BarChart3, group: "Insights" },
  { id: "improvement-plan", label: "Improvement Plan", icon: Target, group: "Insights" },
  { id: "interview-history", label: "Interview History", icon: History, group: "Insights" },
  { id: "settings", label: "Settings", icon: Settings, group: "Account" },
];

const NAV_GROUPS: Array<NavItem["group"]> = [
  "Overview",
  "Practice Studio",
  "Insights",
  "Account",
];

const AVATAR_SRC = "/src/assets/images/student_avatar_1798372877718.jpg";

interface SidebarProps {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  preferences: UserPreferences;
  hasActiveSession: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activePage,
  onNavigate,
  preferences,
  hasActiveSession,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const initials =
    preferences.displayName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "IA";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1221] text-slate-200 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-white/[0.07]">
        <button
          type="button"
          onClick={() => {
            onNavigate("dashboard");
            onCloseMobile();
          }}
          className="flex items-center gap-3 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={2.4} />
          </div>
          <span className="font-display text-[15px] font-bold tracking-tight text-white whitespace-nowrap">
            InterviewAce AI
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Grouped navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group} className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-medium tracking-wide text-slate-500">
                {group}
              </div>
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onCloseMobile();
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={`group w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13.5px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          isActive
                            ? "text-white"
                            : "text-slate-400 group-hover:text-slate-200"
                        }`}
                        strokeWidth={2}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === "mock-interview" && hasActiveSession && (
                      <span
                        className={`text-[11px] font-medium shrink-0 ${
                          isActive ? "text-indigo-100" : "text-indigo-400"
                        }`}
                      >
                        Resume
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* User profile footer */}
      <div className="border-t border-white/[0.07] p-3.5">
        <button
          type="button"
          onClick={() => {
            onNavigate("settings");
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 rounded-xl p-2 text-left hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          {avatarFailed ? (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-900 text-xs font-semibold text-indigo-100">
              {initials}
            </div>
          ) : (
            <img
              src={AVATAR_SRC}
              alt={preferences.displayName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/15"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-white truncate">
              {preferences.displayName}
            </div>
            <div className="text-[11.5px] text-slate-400 truncate">
              {preferences.targetRole}
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[260px] shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

export function TopHeader({
  pageTitle,
  pageGroup,
  onOpenMobileMenu,
  onStartNew,
  showStartButton,
}: {
  pageTitle: string;
  pageGroup?: string;
  onOpenMobileMenu: () => void;
  onStartNew: () => void;
  showStartButton: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          {pageGroup ? (
            <>
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap">
                {pageGroup}
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
            </>
          ) : null}
          <span className="font-display font-semibold text-slate-900 truncate">
            {pageTitle}
          </span>
        </div>
      </div>

      {showStartButton && (
        <button
          type="button"
          onClick={onStartNew}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          <PlayCircle className="h-4 w-4 shrink-0" />
          <span>New Interview</span>
        </button>
      )}
    </header>
  );
}
