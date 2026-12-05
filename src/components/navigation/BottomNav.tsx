"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, MapPin, MessageCircle, Crown, User } from "lucide-react";

export const BottomNav: React.FC = () => {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = React.useState(0);

  React.useEffect(() => {
    async function checkUnread() {
      try {
        const res = await fetch("/api/chat/unread-count");
        if (res.ok) {
          const data = await res.json();
          setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
        }
      } catch (e) {}
    }
    checkUnread();
    const interval = setInterval(checkUnread, 8000);
    return () => clearInterval(interval);
  }, [pathname]);

  const navItems = [
    { label: "Home", href: "/", icon: Flame },
    { label: "Map", href: "/map", icon: MapPin },
    { label: "Chat", href: "/chat", icon: MessageCircle },
    { label: "Plan", href: "/plan", icon: Crown },
    { label: "Profile", href: "/settings", icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#161513]/95 backdrop-blur-md border-t border-[#2e2c28] max-w-md mx-auto">
      <div className="flex items-center justify-around h-16 px-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`relative flex flex-col items-center justify-center flex-1 h-full py-1 transition-colors select-none ${
                isActive ? "text-[#FFC629]" : "text-[#959088] hover:text-[#F5F4F2]"
              }`}
            >
              {isActive && (
                <span className="absolute top-0 inset-x-4 h-[2px] bg-[#FFC629] rounded-b-sm" />
              )}
              <div className="relative">
                <Icon
                  className="w-5 h-5 mb-1 transition-transform"
                  strokeWidth={isActive ? 2.25 : 1.75}
                />
                {item.label === "Chat" && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#FFC629] ring-2 ring-[#161513]" />
                )}
              </div>
              <span className={`text-[11px] tracking-normal ${isActive ? "font-bold text-[#F5F4F2]" : "font-medium"}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
