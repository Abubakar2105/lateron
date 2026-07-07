"use client";
import Logo from "@/components/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { LoginLink, LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { LogOutIcon, MoonIcon, SunIcon, Settings, CreditCard, Bell } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import React from "react";

const Header = () => {
    const { theme, setTheme } = useTheme()
    const { user } = useKindeBrowserClient();
    const isDark = theme === 'dark';

    const navItems = [
        { href: "/", label: "Home", active: true },
        { href: "/templates", label: "Templates", active: false },
        { href: "/gallery", label: "Gallery", active: false },
        { href: "/pricing", label: "Pricing", active: false },
    ]

    return (
        <div className="sticky top-0 right-0 left-0 z-50">
            <header className="h-14 border-b border-[#161616] bg-[#0a0a0a]/90 backdrop-blur-md">
                <div className="w-full max-w-5xl mx-auto px-6 flex items-center justify-between h-full">
                    <Logo />

                    <div className="hidden flex-1 items-center justify-center gap-0.5 md:flex">
                        {navItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    "px-3 py-1.5 text-sm font-medium rounded-md transition-all",
                                    item.active
                                        ? "text-white bg-[#161616]"
                                        : "text-[#555555] hover:text-[#888888] hover:bg-[#111111]"
                                )}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </div>

                    <div className="flex items-center justify-end gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="relative rounded-md h-8 w-8 text-[#444444] hover:text-[#888888] hover:bg-[#111111] transition-colors"
                            onClick={() => setTheme(isDark ? "light" : "dark")}
                        >
                            <SunIcon className={cn("absolute h-4 w-4 transition-all", isDark ? "scale-100 opacity-100" : "scale-0 opacity-0")} />
                            <MoonIcon className={cn("absolute h-4 w-4 transition-all", !isDark ? "scale-100 opacity-100" : "scale-0 opacity-0")} />
                        </Button>

                        {user ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <button className="relative ml-1 group">
                                        <Avatar className="h-8 w-8 shrink-0 rounded-md border border-[#222222] group-hover:border-[#444444] transition-colors">
                                            <AvatarImage src={user?.picture || ""} alt={user?.given_name || ""} />
                                            <AvatarFallback className="rounded-md bg-[#161616] text-[#777777] text-xs font-medium">
                                                {user?.given_name?.charAt(0)}{user?.family_name?.charAt(0)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-emerald-500 border-2 border-[#0a0a0a] rounded-full" />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-56 bg-[#111111] border-[#222222] text-white" align="end">
                                    <DropdownMenuLabel className="text-[#555555] font-normal pb-3">
                                        <div className="flex flex-col gap-1">
                                            <span className="text-white font-medium text-sm">{user?.given_name} {user?.family_name}</span>
                                            <span className="text-xs">{user?.email}</span>
                                        </div>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator className="bg-[#1a1a1a]" />
                                    <DropdownMenuItem className="text-[#777777] hover:text-white hover:bg-[#1a1a1a] focus:bg-[#1a1a1a] cursor-pointer gap-2">
                                        <Settings className="w-3.5 h-3.5" />
                                        <span className="text-sm">Settings</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="text-[#777777] hover:text-white hover:bg-[#1a1a1a] focus:bg-[#1a1a1a] cursor-pointer gap-2">
                                        <CreditCard className="w-3.5 h-3.5" />
                                        <span className="text-sm">Billing</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="text-[#777777] hover:text-white hover:bg-[#1a1a1a] focus:bg-[#1a1a1a] cursor-pointer gap-2">
                                        <Bell className="w-3.5 h-3.5" />
                                        <span className="text-sm">Notifications</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator className="bg-[#1a1a1a]" />
                                    <DropdownMenuItem className="text-[#777777] hover:text-white hover:bg-[#1a1a1a] focus:bg-[#1a1a1a] cursor-pointer gap-2">
                                        <LogoutLink className="w-full flex items-center gap-2">
                                            <LogOutIcon className="w-3.5 h-3.5" />
                                            <span className="text-sm">Sign out</span>
                                        </LogoutLink>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <LoginLink>
                                <Button className="rounded-md px-4 h-8 bg-white text-black hover:bg-[#e8e8e8] font-medium text-sm transition-colors ml-1">
                                    Sign in
                                </Button>
                            </LoginLink>
                        )}
                    </div>
                </div>
            </header>
        </div>
    )
}

export default Header;
